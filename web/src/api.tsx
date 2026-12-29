import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { t } from './i18n.ts';

/** Doit correspondre à la version attendue par le serveur. */
export const PRIVACY_VERSION = 1;
declare global { interface Window { Pi?: any } }
let token = (() => { try { return sessionStorage.getItem('token'); } catch { return null; } })();
const keep = (v: string | null) => { token = v; try { v ? sessionStorage.setItem('token', v) : sessionStorage.removeItem('token'); } catch { /* session en mémoire */ } };

export async function api<T = any>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const res = await fetch(`/api${path}`, { method, headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { if (res.status === 401) keep(null); throw new Error(data.error ?? t('Une erreur est survenue')); }
  return data;
}

export function useApi<T = any>(path: string | null) {
  const [state, set] = useState<{ data?: T; error?: string; path?: string | null }>({});
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!path) return;
    let live = true;
    api<T>(path).then(data => live && set({ data, path }), e => live && set({ error: e.message, path }));
    return () => { live = false; };
  }, [path, n]);
  const fresh = state.path === path ? state : {};
  return { data: fresh.data, error: fresh.error, reload: () => setN(x => x + 1) };
}

interface Me { username: string; roles: string[]; unread: number; store: null | { slug: string; name: string }; subscription: null | { code: string; plan_name: string; ends_at: string; promotions: boolean } }
interface Session { me: Me | null; ready: boolean; login: () => Promise<boolean>; logout: () => void; refresh: () => Promise<void>; toast: (m: string) => void; pay: (i: Intent) => Promise<string> }
export interface Intent { ref: number; amount: number; memo: string }
const Ctx = createContext<Session>(null!);
/** Le SDK ne doit être initialisé qu'une fois. */
let piReady = false;
function initPi() {
  if (piReady || !window.Pi) return;
  window.Pi.init({ version: '2.0' });
  piReady = true;
}
/** Attend que le SDK soit chargé, puis l'initialise. Faux s'il n'arrive pas. */
async function waitForPi(ms = 6000) {
  for (const end = Date.now() + ms; !window.Pi && Date.now() < end;) await new Promise(r => setTimeout(r, 100));
  initPi();
  return !!window.Pi;
}
export const useSession = () => useContext(Ctx);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  const [message, setMessage] = useState('');
  const [ready, setReady] = useState(!token);
  const toast = useCallback((m: string) => { setMessage(m); setTimeout(() => setMessage(''), 4500); }, []);
  const refresh = useCallback(async () => { if (token) await api<Me>('/me').then(setMe, () => setMe(null)); setReady(true); }, []);
  useEffect(() => { waitForPi(); refresh(); }, [refresh]);

  const login = async () => {
    if (!(await waitForPi())) { toast(t('Ouvrez l’application dans Pi Browser pour vous connecter.')); return false; }
    let stage = 'pi';
    try {
      const pending: any[] = [];
      // Hors de Pi Browser, le SDK ne répond jamais : on n'attend pas indéfiniment.
      const auth: any = await Promise.race([window.Pi.authenticate(['username', 'payments'], (p: any) => pending.push(p)),
        new Promise((_, reject) => setTimeout(() => reject(new Error(t('Pi n’a pas répondu. Ouvrez l’application dans Pi Browser.'))), 60_000))]);
      stage = 'serveur';
      keep((await api<{ token: string }>('/auth/pi', 'POST', { accessToken: auth.accessToken, privacyVersion: PRIVACY_VERSION })).token);
      for (const p of pending) await api('/payments/resolve', 'POST', { paymentId: p.identifier }).catch(e => toast(e.message));
      await refresh();
      return true;
    } catch (e: any) {
      const message = String(e?.message ?? e ?? t('Connexion impossible'));
      // Trace du point d'échec (aucun jeton ni identité), pour le diagnostic.
      fetch(`/api/client-error?${new URLSearchParams({ stage, message: message.slice(0, 200), host: location.host })}`).catch(() => {});
      toast(`${message} (${stage === 'pi' ? 'Pi' : t('serveur')})`);
      return false;
    }
  };

  /** Le navigateur transmet les étapes ; seul le serveur décide que c'est payé. */
  const pay = async ({ ref, amount, memo }: Intent) => {
    // Une session reprise n'a pas forcément l'autorisation de paiement côté SDK.
    if (!window.Pi || !(await login())) throw new Error(t('Le paiement nécessite Pi Browser.'));
    return new Promise<string>((resolve, reject) => {
      let piId = '';
      window.Pi.createPayment({ amount, memo, metadata: { ref } }, {
        onReadyForServerApproval: (id: string) => { piId = id; api('/payments/approve', 'POST', { paymentId: id }).catch(reject); },
        onReadyForServerCompletion: (id: string, txid: string) => api('/payments/complete', 'POST', { paymentId: id, txid }).then(r => resolve(r.status), reject),
        onCancel: (id: string) => api('/payments/resolve', 'POST', { paymentId: id }).then(r => resolve(r.status), reject),
        onError: (e: Error) => { if (!piId) api('/payments/abandon', 'POST', { ref }).catch(() => {}); reject(e); },
      });
    });
  };

  return (
    <Ctx.Provider value={{ me, ready, login, logout: () => { keep(null); setMe(null); }, refresh, toast, pay }}>
      {children}
      {message && <div role="status" className="fixed inset-x-4 bottom-24 z-50 mx-auto max-w-md rounded-2xl bg-ink px-4 py-3 text-sm text-cream shadow-xl">{message}</div>}
    </Ctx.Provider>
  );
}
