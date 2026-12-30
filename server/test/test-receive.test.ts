import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { Keypair } from '@stellar/stellar-sdk';
import { loadConfig } from '../src/config.ts';
import { connect, migrate, type Db } from '../src/db.ts';
import { recover, sendTest, testSettings, testStatus, type Deps } from '../src/test-receive.ts';

const url = process.env.TEST_DATABASE_URL ?? 'postgres://market:market@localhost:5432/market_test';
const WALLET = 'G' + 'A'.repeat(55);
let db: Db;

/** Pi et la blockchain sont simulés en mémoire : aucun appel réseau. */
function world(over: { network?: string; prepare?: boolean; submit?: boolean; complete?: boolean } = {}) {
  const payments = new Map<string, any>();
  const seen = { submits: 0, cancels: 0, completes: 0 };
  const deps: Deps = {
    db, appName: 'Agora Mundo',
    pi: {
      create: async (x: any) => {
        const p = { identifier: `pay-${x.metadata.claimId.slice(0, 8)}`, metadata: x.metadata, network: over.network ?? 'Pi Testnet', from_address: WALLET, to_address: 'G' + 'B'.repeat(55), transaction: null, status: {} };
        payments.set(p.identifier, p); return p as any;
      },
      get: async (id: string) => payments.get(id),
      cancel: async (id: string) => { seen.cancels++; return payments.get(id); },
      complete: async (id: string) => { seen.completes++; if (over.complete === false) throw new Error('panne'); return payments.get(id); },
      incomplete: async () => [...payments.values()],
    },
    chain: {
      address: WALLET,
      prepare: async () => {
        if (over.prepare === false) throw new Error('panne');
        return { txid: `tx-${++seen.submits}`, submit: async () => { if (over.submit === false) throw new Error('coupure'); } };
      },
    },
  };
  return { deps, seen, payments, over };
}
let n = 0;
const user = async () => (await db.q('insert into users(pi_uid,username) values($1,$1) returning id,pi_uid', [`uid-t${++n}`]))[0];
const claim = async (id: string) => (await db.q('select * from test_receive_claims where id=$1', [id]))[0];
const age = () => db.q(`update test_receive_claims set updated_at = now() - interval '2 minutes'`);

beforeAll(async () => {
  db = connect(url);
  await db.q('drop schema public cascade').catch(() => {});
  await db.q('create schema if not exists public');
  await migrate(db);
});
beforeEach(async () => { await db.q('delete from test_receive_claims'); await db.q('update test_receive_settings set open=true'); });
afterAll(async () => { await db.end(); });

it('envoie et finalise', async () => {
  const w = world(), u = await user();
  const id = await sendTest(w.deps, u, 0.1);
  expect((await claim(id)).status).toBe('complete');
  expect((await testStatus(w.deps, u.id, true, 0.1)).remaining).toBe(4);
});
it('refuse une seconde demande du même compte', async () => {
  const w = world(), u = await user();
  await sendTest(w.deps, u, 0.1);
  await expect(sendTest(w.deps, u, 0.1)).rejects.toThrow('déjà reçu');
  expect(w.seen.submits).toBe(1);
});
it('s’arrête à 5 pionniers', async () => {
  const w = world();
  for (let i = 0; i < 5; i++) await sendTest(w.deps, await user(), 0.1);
  await expect(sendTest(w.deps, await user(), 0.1)).rejects.toThrow('5 places');
  expect(w.seen.submits).toBe(5);
});
it('refuse quand le test est fermé', async () => {
  await db.q('update test_receive_settings set open=false');
  await expect(sendTest(world().deps, await user(), 0.1)).rejects.toThrow('fermé');
});
it('est éteint par défaut et plafonne le montant', () => {
  const base = { DATABASE_URL: url, PI_API_KEY: 'k' };
  expect(testSettings(loadConfig(base)).chain).toBeNull();
  expect(testSettings(loadConfig({ ...base, TEST_RECEIVE_ENABLED: '1', WALLET_PRIVATE_SEED: 'invalide' })).chain).toBeNull();
  expect(testSettings(loadConfig({ ...base, TEST_RECEIVE_ENABLED: '1', APP_WALLET_SEED: Keypair.random().secret() })).chain).not.toBeNull();
  expect(testSettings(loadConfig(base)).amount).toBe(0.1);
  expect(testSettings(loadConfig({ ...base, TEST_RECEIVE_AMOUNT: '50' })).amount).toBe(1);
});
it('refuse un réseau autre que Pi Testnet', async () => {
  const w = world({ network: 'Pi Network' });
  const id = await sendTest(w.deps, await user(), 0.1);
  expect((await claim(id)).status).toBe('echoue');
  expect([w.seen.submits, w.seen.cancels]).toEqual([0, 1]);
});
it('libère la place après un échec sûr', async () => {
  const w = world({ prepare: false }), u = await user();
  const id = await sendTest(w.deps, u, 0.1);
  expect((await claim(id)).status).toBe('echoue');
  expect((await testStatus(w.deps, u.id, true, 0.1)).remaining).toBe(5);
});
it('ne renvoie jamais un envoi incertain', async () => {
  const w = world({ submit: false }), u = await user();
  const id = await sendTest(w.deps, u, 0.1);
  await age(); await recover(w.deps);
  expect((await claim(id)).status).toBe('a_verifier');
  await expect(sendTest(w.deps, u, 0.1)).rejects.toThrow('déjà reçu');
  expect(w.seen.submits).toBe(1);
});
it('reprend la finalisation sans renvoyer', async () => {
  const w = world({ complete: false });
  const id = await sendTest(w.deps, await user(), 0.1);
  expect((await claim(id)).status).toBe('envoye');
  w.over.complete = true;
  await age(); await recover(w.deps); await recover(w.deps);
  expect((await claim(id)).status).toBe('complete');
  expect([w.seen.submits, w.seen.completes]).toEqual([1, 3]);
});
it('reprend les demandes bloquées', async () => {
  const w = world({ submit: false });
  const a = await sendTest(w.deps, await user(), 0.1);
  await db.q(`update test_receive_claims set status='envoi' where id=$1`, [a]);
  w.payments.get((await claim(a)).payment_id).transaction = { txid: 'tx-vu' };
  await age(); await recover(w.deps);
  expect((await claim(a)).status).toBe('complete');
  const u = await user();
  const [{ id }] = await db.q(`select reserve_test_receive($1,$2,0.1) id`, [u.id, u.pi_uid]);
  await age(); await recover(w.deps);
  expect((await claim(id)).status).toBe('echoue');
});
