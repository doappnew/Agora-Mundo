/** Bloc « Test de réception » du Profil (Testnet uniquement). */
import { useState } from 'react';
import { api, useApi, useSession } from './api.tsx';
import { t } from './i18n.ts';
import { piAuthenticate } from './pi.ts';

const STATE: Record<string, string> = {
  reserve: 'Demande en cours…', envoi: 'Envoi en cours…', envoye: 'Envoyé, confirmation en cours.',
  complete: 'Test-Pi reçus.', echoue: 'L’envoi n’a pas abouti. Vous pouvez réessayer.', a_verifier: 'Envoi à vérifier par l’administrateur.',
};

export function TestReceive() {
  const { toast } = useSession();
  const { data, reload } = useApi('/test-receive/status');
  const [busy, setBusy] = useState(false);
  if (!data?.enabled) return null;
  const mine = data.mine;
  const can = data.open && data.remaining > 0 && (!mine || mine.status === 'echoue');
  const ask = async () => {
    setBusy(true);
    try {
      // Pi refuse d'envoyer (missing_scope) sans l'autorisation « adresse du portefeuille » du destinataire.
      await piAuthenticate((p: any) => { api('/payments/resolve', 'POST', { paymentId: p.identifier }).catch(() => {}); }, ['username', 'payments', 'wallet_address']);
      await api('/test-receive', 'POST');
    } catch (e: any) { toast(t(e.message)); }
    reload(); setBusy(false);
  };
  return (
    <section className="rounded-2xl border border-line bg-white p-4">
      <h2 className="font-semibold">{t('Test de réception')}</h2>
      <p className="mt-1 text-sm text-muted">{t('Places restantes (sur 5) :')} <b>{data.remaining}</b></p>
      {mine && <p role="status" className="mt-1 text-sm">{t(STATE[mine.status])}</p>}
      {mine?.txid && mine.status === 'complete' && <p className="mt-1 text-xs break-all text-muted">{mine.txid}</p>}
      {can && <button onClick={ask} disabled={busy} className="mt-3 w-full rounded-full bg-ink px-4 py-3 text-sm font-semibold text-cream disabled:opacity-50">{busy ? t('Envoi en cours…') : t('Recevoir mes Test-Pi')}</button>}
    </section>
  );
}
