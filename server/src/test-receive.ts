/** TEST DE RÉCEPTION : l'application envoie quelques Test-Pi (A2U) à 5 pionniers au maximum.
 *  Testnet uniquement : le réseau est fixé ici en dur. Ne jamais porter ce fichier sur la version Mainnet.
 *  Règle d'or : un envoi dont le résultat est incertain n'est JAMAIS renvoyé. */
import { Account, Asset, Keypair, Memo, Operation, TransactionBuilder } from '@stellar/stellar-sdk';
import type { FastifyInstance } from 'fastify';
import type { Config } from './config.ts';
import type { Db } from './db.ts';
import { fail, guards, type Ctx } from './http.ts';
import type { Pi, PiPayment } from './pi.ts';

const NETWORK = 'Pi Testnet';
const HORIZON = 'https://api.testnet.minepi.com';

/** Construit et signe sans rien envoyer ; `submit` est la seule étape qui diffuse. */
export interface Chain {
  address: string;
  prepare(p: { to: string; amount: string; memo: string }): Promise<{ txid: string; submit: () => Promise<void> }>;
}
export interface Deps { db: Db; pi: Pick<Pi, 'create' | 'get' | 'cancel' | 'complete' | 'incomplete'>; chain: Chain; appName: string }

export function testnetChain(seed: string): Chain {
  const key = Keypair.fromSecret(seed);
  const call = async (path: string, init?: RequestInit) => {
    const res = await fetch(`${HORIZON}${path}`, { ...init, signal: AbortSignal.timeout(20_000) });
    if (!res.ok) throw new Error(`Horizon ${res.status}`);
    return res.json() as Promise<any>;
  };
  return {
    address: key.publicKey(),
    async prepare({ to, amount, memo }) {
      const [account, fees] = await Promise.all([call(`/accounts/${key.publicKey()}`), call('/fee_stats')]);
      const tx = new TransactionBuilder(new Account(key.publicKey(), account.sequence), { fee: String(fees.last_ledger_base_fee), networkPassphrase: NETWORK })
        .addOperation(Operation.payment({ destination: to, asset: Asset.native(), amount }))
        .addMemo(Memo.text(memo)).setTimeout(180).build();
      tx.sign(key);
      return {
        txid: Buffer.from(tx.hash()).toString('hex'),
        submit: async () => { await call('/transactions', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ tx: tx.toXDR() }).toString() }); },
      };
    },
  };
}

/** Éteint tant que les trois variables ne sont pas présentes et valides. */
export function testSettings(config: Config) {
  const asked = Number(config.TEST_RECEIVE_AMOUNT);
  const amount = Math.round(Math.min(asked > 0 ? asked : 0.1, 1) * 1e7) / 1e7;
  let chain: Chain | null = null;
  if (config.TEST_RECEIVE_ENABLED === '1' && config.PI_API_KEY) {
    // À défaut, la clé Testnet déjà configurée pour les reversements (même portefeuille).
    try { chain = testnetChain(config.WALLET_PRIVATE_SEED || config.APP_WALLET_SEED); } catch { /* clé absente ou invalide : jamais journalisée */ }
  }
  return { amount, chain };
}

/** Journal : une étape et un code court, jamais de message d'erreur ni de secret. */
const log = (d: Deps, claim: string, step: string, code: string | null = null) =>
  d.db.q('insert into test_receive_events(claim_id,step,error_code) values($1,$2,$3)', [claim, step, code]);

/** Change le statut seulement depuis les statuts attendus. */
async function move(d: Deps, claim: string, from: string[], to: string, code: string | null = null, txid: string | null = null) {
  const rows = await d.db.q(`update test_receive_claims set status=$3, error_code=$4, txid=coalesce($5,txid), updated_at=now()
    where id=$1 and status = any($2) returning id`, [claim, from, to, code, txid]);
  if (rows.length) await log(d, claim, to, code);
  return rows.length > 0;
}

const findAtPi = async (d: Deps, claim: string) => (await d.pi.incomplete()).find(p => (p.metadata as any)?.claimId === claim);

/** Échec sûr : rien n'est parti. On annule chez Pi puis on libère la place. */
async function release(d: Deps, claim: string, paymentId: string | null, code: string) {
  try {
    const open = paymentId ?? (await findAtPi(d, claim))?.identifier;
    if (open) await d.pi.cancel(open);
  } catch { return log(d, claim, 'annulation', 'cancel_failed'); } // la reprise réessaiera
  await move(d, claim, ['reserve'], 'echoue', code);
}

/** Déclare la transaction à Pi. Sans risque : aucun nouvel envoi. */
async function finalize(d: Deps, claim: string, paymentId: string, txid: string) {
  for (let i = 0; i < 2; i++) {
    try { await d.pi.complete(paymentId, txid); }
    catch (e: any) { if (e?.code !== 'already_completed') { await log(d, claim, 'finalisation', 'complete_failed'); continue; } }
    await move(d, claim, ['envoye'], 'complete');
    return;
  }
}

export async function sendTest(d: Deps, user: { id: number; pi_uid: string }, amount: number) {
  let claim: string;
  try { [{ claim }] = await d.db.q('select reserve_test_receive($1,$2,$3) claim', [user.id, user.pi_uid, amount]); }
  catch (e: any) {
    const reason = e?.code === '23505' ? 'busy' : String(e?.message);
    const messages: Record<string, string> = { closed: 'Le test de réception est fermé.', already: 'Vous avez déjà reçu vos Test-Pi.', full: 'Les 5 places sont prises.', busy: 'Un autre envoi est en cours. Réessayez dans un instant.' };
    if (!messages[reason]) throw e;
    return fail(409, messages[reason]);
  }
  await log(d, claim, 'reserve');

  let payment: PiPayment;
  try { payment = await d.pi.create({ amount, memo: `Test de reception ${d.appName}`, metadata: { type: 'test_receive', claimId: claim }, uid: user.pi_uid }); }
  catch (e: any) {
    // Seul le code court renvoyé par Pi est conservé (ex. missing_scope), jamais le message.
    const code = /^[a-z_]{1,40}$/.test(e?.code) ? `create_failed:${e.code}` : 'create_failed';
    await release(d, claim, null, code); return claim;
  }
  await d.db.q('update test_receive_claims set payment_id=$2, updated_at=now() where id=$1', [claim, payment.identifier]);

  const refuse = payment.network !== NETWORK ? 'wrong_network' : !payment.to_address ? 'no_destination'
    : payment.from_address !== d.chain.address ? 'wrong_wallet' : null;
  if (refuse) { await release(d, claim, payment.identifier, refuse); return claim; }

  let tx: Awaited<ReturnType<Chain['prepare']>>;
  try { tx = await d.chain.prepare({ to: payment.to_address, amount: amount.toFixed(7), memo: payment.identifier }); }
  catch { await release(d, claim, payment.identifier, 'prepare_failed'); return claim; }
  // Si la reprise a libéré la place entre-temps, on n'envoie rien.
  if (!await move(d, claim, ['reserve'], 'envoi', null, tx.txid)) return claim;

  try { await tx.submit(); }
  catch { await move(d, claim, ['envoi'], 'a_verifier', 'submit_uncertain'); return claim; }
  await move(d, claim, ['envoi', 'a_verifier'], 'envoye');
  await finalize(d, claim, payment.identifier, tx.txid);
  return claim;
}

/** Reprise des demandes restées bloquées plus d'une minute. Aucun envoi n'est jamais relancé. */
export async function recover(d: Deps) {
  const stuck = await d.db.q(`select * from test_receive_claims where status in ('reserve','envoi','envoye') and updated_at < now() - interval '1 minute'`);
  for (const c of stuck) {
    try {
      if (c.status === 'reserve') await release(d, c.id, c.payment_id, 'abandoned');
      else if (c.status === 'envoye') await finalize(d, c.id, c.payment_id, c.txid);
      else {
        const txid = (await d.pi.get(c.payment_id)).transaction?.txid;
        if (!txid) await move(d, c.id, ['envoi'], 'a_verifier', 'no_txid');
        else if (await move(d, c.id, ['envoi'], 'envoye', null, txid)) await finalize(d, c.id, c.payment_id, txid);
      }
    } catch { await log(d, c.id, 'reprise', 'recover_failed'); }
  }
}

export async function testStatus(d: Pick<Deps, 'db'>, userId: number, enabled: boolean, amount: number) {
  const [s] = await d.db.q(`select open, greatest(max_slots - (select count(*) from test_receive_claims where status <> 'echoue'), 0)::int remaining from test_receive_settings where id=1`);
  const [mine] = await d.db.q(`select status, amount_pi::float amount, txid from test_receive_claims where user_id=$1 order by created_at desc limit 1`, [userId]);
  return { enabled, open: s.open, remaining: s.remaining, amount, mine: mine ?? null };
}

export function testReceiveRoutes(app: FastifyInstance, ctx: Ctx) {
  const { user } = guards(ctx);
  const { amount, chain } = testSettings(ctx.config);
  const deps: Deps | null = chain && { db: ctx.db, pi: ctx.pi, chain, appName: ctx.config.APP_NAME };
  const limit = { config: { rateLimit: { max: 10, timeWindow: '1 minute' } } };
  app.get('/api/test-receive/status', limit, async req => testStatus(ctx, (await user(req)).id, !!deps, amount));
  app.post('/api/test-receive', limit, async req => {
    const u = await user(req);
    if (!deps) return fail(503, 'Le test de réception est désactivé.');
    await sendTest(deps, u, amount);
    return testStatus(ctx, u.id, true, amount);
  });
}

export function startTestRecovery(ctx: Ctx, onError: (e: unknown) => void) {
  const { chain } = testSettings(ctx.config);
  if (!chain) return;
  setInterval(() => recover({ db: ctx.db, pi: ctx.pi, chain, appName: ctx.config.APP_NAME }).catch(onError), 60_000).unref();
}
