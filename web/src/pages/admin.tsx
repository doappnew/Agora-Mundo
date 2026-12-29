import { useState, type ReactNode } from 'react';
import { NavLink, Route, Routes } from 'react-router-dom';
import { api, useApi, useSession } from '../api.tsx';
import { date, pi, status, t } from '../i18n.ts';
import { Empty, Guard, State, useAction } from '../ui.tsx';
import { Stat } from './merchant.tsx';

/** Liste administrative : charge, affiche, et recharge après action. */
function List({ path, row, search }: { path: string; row: (x: any, act: (p: string, method: string, body?: object) => void) => ReactNode; search?: boolean }) {
  const [q, setQ] = useState('');
  const { data, error, reload } = useApi<any[]>(search ? `${path}?q=${encodeURIComponent(q)}` : path);
  const { run } = useAction();
  const act = (p: string, method: string, body?: object) => { run(() => api(p, method, body), t('Enregistré')).then(reload); };
  return <div className="space-y-2">{search && <input className="field" placeholder={t('Rechercher')} value={q} onChange={e => setQ(e.target.value)} />}
    <State data={data} error={error}>{() => data!.length ? <>{data!.map((x, i) => <div key={x.id ?? i} className="card flex flex-wrap items-center gap-2 !p-3 text-sm">{row(x, act)}</div>)}</> : <Empty>{t('Rien à afficher.')}</Empty>}</State></div>;
}
const Btn = ({ onClick, children }: { onClick: () => void; children: string }) => <button className="btn-soft !px-3 !py-1" onClick={onClick}>{t(children)}</button>;
const Grow = ({ children }: { children: ReactNode }) => <div className="min-w-0 flex-1">{children}</div>;

const LABELS: Record<string, string> = { name_fr: 'Nom (français)', name_en: 'Nom (anglais)', slug: 'Identifiant', description: 'Description', icon: 'Icône', parent_id: 'Catégorie parente (numéro, 0 = aucune)', position: 'Ordre', active: 'Active', code: 'Code', name: 'Nom', price_monthly: 'Prix mensuel (Pi)', price_yearly: 'Prix annuel (Pi)', max_products: 'Limite de produits', features: 'Avantages', promotions: 'Promotions', rank: 'Ordre', rate: 'Taux (%)', categoryId: 'Numéro de catégorie', storeId: 'Numéro de boutique' };

/** Petit formulaire générique piloté par ses valeurs initiales. */
function Editor({ initial, save, label }: { initial: Record<string, any>; save: (v: any) => Promise<unknown>; label: string }) {
  const [v, set] = useState(initial);
  const { run, busy } = useAction();
  return <form className="card grid grid-cols-2 gap-2 md:grid-cols-4" onSubmit={e => { e.preventDefault(); run(() => save(v), t('Enregistré')); }}>
    {Object.entries(initial).map(([k, init]) => <label key={k} className="text-xs font-bold">{t(LABELS[k] ?? k)}{typeof init === 'boolean'
      ? <input type="checkbox" className="ml-2" checked={v[k]} onChange={e => set({ ...v, [k]: e.target.checked })} />
      : <input className="field mt-1" type={typeof init === 'number' ? 'number' : 'text'} step="any" value={v[k] ?? ''} onChange={e => set({ ...v, [k]: typeof init === 'number' ? Number(e.target.value) : e.target.value })} />}</label>)}
    <button className="btn col-span-2 md:col-span-4" disabled={busy}>{t(label)}</button></form>;
}

function Dashboard() {
  const { data, error } = useApi<any>('/admin/dashboard');
  const L: [string, string, boolean?][] = [['users', 'Utilisateurs'], ['customers', 'Clients'], ['merchants', 'Marchands'], ['active_stores', 'Boutiques actives'], ['suspended_stores', 'Boutiques suspendues'], ['new_stores', 'Nouvelles boutiques (30 j)'], ['products', 'Produits'], ['orders', 'Commandes payées'], ['volume', 'Volume des ventes', true], ['commissions', 'Commissions', true], ['subscriptions', 'Abonnements encaissés', true], ['due_pending', 'Dû en attente', true], ['due_available', 'Dû disponible', true], ['paid_out', 'Reversements réalisés', true], ['pending_payments', 'Paiements en attente'], ['failed_payments', 'Paiements annulés'], ['review_payments', 'Paiements à examiner']];
  return <State data={data} error={error}>{() => <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{L.map(([k, l, money]) => <Stat key={k} label={l} value={money ? pi(data[k]) : data[k]} />)}</div>}</State>;
}
const Stores = () => <List search path="/admin/stores" row={(s, act) => <><Grow><strong>{s.name}</strong> #{s.id} · @{s.owner} · {s.city}, {s.country} · {s.products} {t('Produits')} <span className="chip">{t(s.status === 'active' ? 'Active' : 'Suspendue')}</span> <span className="chip">{t(s.verification === 'verified' ? 'Vérifiée' : 'Non vérifiée')}</span><a className="ml-2 underline" href={`/store/${s.slug}`}>{t('Voir')}</a></Grow>
  <Btn onClick={() => act(`/admin/stores/${s.id}`, 'POST', { verification: s.verification === 'verified' ? 'unverified' : 'verified' })}>{s.verification === 'verified' ? 'Retirer le badge' : 'Vérifier'}</Btn>
  <Btn onClick={() => act(`/admin/stores/${s.id}`, 'POST', { status: s.status === 'active' ? 'suspended' : 'active' })}>{s.status === 'active' ? 'Suspendre' : 'Réactiver'}</Btn></>} />;
const Products = () => <List search path="/admin/products" row={(p, act) => <><Grow>{p.title} · {p.store} <span className="chip">{status(p.status)}</span></Grow><Btn onClick={() => act(`/admin/products/${p.id}`, 'POST', { blocked: p.status !== 'blocked' })}>{p.status === 'blocked' ? 'Débloquer' : 'Bloquer'}</Btn></>} />;

function Categories() {
  const [edit, setEdit] = useState<any>(null);
  const [n, setN] = useState(0);
  const blank = { name_fr: '', name_en: '', slug: '', description: '', icon: '🛍️', parent_id: 0, position: 100, active: true };
  const value = edit ? Object.fromEntries(Object.keys(blank).map(k => [k, edit[k] ?? 0])) : blank;
  return <div className="space-y-3">
    <Editor key={`${edit?.id}-${n}`} initial={value} label={edit ? 'Modifier la catégorie' : 'Créer la catégorie'} save={async v => { await api(edit ? `/admin/categories/${edit.id}` : '/admin/categories', edit ? 'PUT' : 'POST', { ...v, parent_id: v.parent_id || null }); setEdit(null); setN(x => x + 1); }} />
    <List key={n} path="/admin/categories" row={(c, act) => <><Grow>{c.icon} {c.name_fr} <span className="text-ink/50">#{c.id} · {c.slug}{c.parent_id && ` · ↳ ${c.parent_id}`}{!c.active && ' · off'}</span></Grow><Btn onClick={() => setEdit(c)}>Modifier</Btn><Btn onClick={() => confirm(t('Supprimer ?')) && act(`/admin/categories/${c.id}`, 'DELETE')}>Supprimer</Btn></>} />
  </div>;
}
function Plans() {
  const [edit, setEdit] = useState<any>(null);
  const [n, setN] = useState(0);
  const value = { code: edit?.code ?? '', name: edit?.name ?? '', price_monthly: Number(edit?.price_monthly ?? 1), price_yearly: Number(edit?.price_yearly ?? 10), max_products: edit?.max_products ?? 0, features: edit?.features.join('; ') ?? '', promotions: edit?.promotions ?? false, rank: edit?.rank ?? 0, active: edit?.active ?? true };
  return <div className="space-y-3">
    <p className="text-xs text-ink/60">{t('max_products à 0 signifie illimité. Séparez les avantages par des points-virgules.')}</p>
    <Editor key={`${edit?.id}-${n}`} initial={value} label={edit ? 'Modifier la formule' : 'Créer la formule'} save={async v => { await api(edit ? `/admin/plans/${edit.id}` : '/admin/plans', edit ? 'PUT' : 'POST', { ...v, max_products: Number(v.max_products) || null, features: v.features.split(';').map((s: string) => s.trim()).filter(Boolean) }); setEdit(null); setN(x => x + 1); }} />
    <List key={n} path="/admin/plans" row={p => <><Grow><strong>{p.name}</strong> · {pi(p.price_monthly)} / {pi(p.price_yearly)} · {p.max_products ?? '∞'} {!p.active && '(off)'}</Grow><Btn onClick={() => setEdit(p)}>Modifier</Btn></>} />
    <h3 className="text-lg">{t('Abonnés')}</h3>
    <List path="/admin/subscriptions" row={(s, act) => <><Grow>@{s.username} · {s.plan} · {date(s.starts_at)} → {date(s.ends_at)}{s.suspended && <span className="chip">{t('Suspendu')}</span>}</Grow><Btn onClick={() => act(`/admin/subscriptions/${s.id}`, 'POST', { suspended: !s.suspended })}>{s.suspended ? 'Réactiver' : 'Suspendre'}</Btn></>} />
  </div>;
}
function Commissions() {
  const [n, setN] = useState(0);
  const { data } = useApi<any[]>('/admin/commissions');
  return <div className="space-y-3">
    <p className="text-xs text-ink/60">{t('Laissez 0 pour le taux général. Sinon indiquez l’identifiant d’une catégorie ou d’une boutique.')}</p>
    <Editor initial={{ rate: 5, categoryId: 0, storeId: 0 }} label="Enregistrer le taux" save={async v => { await api('/admin/commission-rules', 'PUT', { rate: v.rate, categoryId: v.categoryId || null, storeId: v.storeId || null }); setN(x => x + 1); }} />
    <List key={n} path="/admin/commission-rules" row={r => <Grow>{Number(r.rate)} % — {r.category ?? r.store ?? t('Taux général')}</Grow>} />
    <h3 className="text-lg">{t('Commissions par boutique et catégorie')}</h3>
    {data?.map((r, i) => <p key={i} className="card !p-3 text-sm">{r.store} · {r.category} · {t('Ventes')} {pi(r.sales)} · {pi(r.commission)}</p>)}
    <button className="btn-soft" onClick={async () => {
      const res = await fetch('/api/admin/commissions?format=csv', { headers: { authorization: `Bearer ${sessionStorage.getItem('token')}` } });
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(await res.blob()), download: 'commissions.csv' }); a.click(); URL.revokeObjectURL(a.href);
    }}>{t('Exporter en CSV')}</button>
  </div>;
}
function Payouts() {
  const { data, error, reload } = useApi<any>('/admin/payouts');
  const { run } = useAction();
  return <State data={data} error={error}>{() => <div className="space-y-3">
    <p className="card text-sm">{t('1. Payez le marchand depuis le portefeuille de l’application. 2. Collez le TXID : il est vérifié sur la blockchain avant d’être enregistré.')}<br /><span className="break-all text-ink/60">{data.appWallet || t('APP_WALLET_ADDRESS non configurée')}</span></p>
    {data.due.map((s: any) => <form key={s.id} className="card space-y-2 text-sm" onSubmit={e => { e.preventDefault(); const txid = String(new FormData(e.currentTarget).get('txid')).trim(); run(() => api('/admin/payouts', 'POST', { storeId: s.id, amount: Number(s.available), txid }), t('Reversement enregistré')).then(reload); }}>
      <p><strong>{s.name}</strong> · {pi(s.available)}</p><p className="break-all">{s.wallet_address ?? t('Portefeuille non renseigné')}</p><div className="flex gap-2"><input name="txid" required className="field" placeholder="TXID" /><button className="btn">{t('Vérifier')}</button></div></form>)}
    {!data.due.length && <Empty>{t('Aucune somme à reverser.')}</Empty>}
    {data.history.map((p: any) => <p key={p.id} className="break-all text-xs">{date(p.created_at)} · {p.store} · {pi(p.amount)} · {p.txid}</p>)}
  </div>}</State>;
}
const Reports = () => <List path="/admin/reports" row={(r, act) => {
  const close = (outcome: string) => { const note = prompt(t('Note de décision')); if (!note) return; const txid = outcome === 'refunded' ? prompt(t('TXID du remboursement déjà effectué')) : undefined; if (txid !== null) act(`/admin/reports/${r.id}`, 'POST', { outcome, note, txid: txid?.trim() }); };
  return <><Grow><span className="chip">{r.kind === 'dispute' ? t('Litige') : t('Signalement')}</span> @{r.username} · {r.product ?? (r.total && pi(r.total))} <p>{r.reason}</p>{r.resolution && <em>{r.resolution}</em>}</Grow>
    {r.status === 'open' ? (r.kind === 'dispute' ? <><Btn onClick={() => close('delivered')}>Livrée</Btn><Btn onClick={() => close('refunded')}>Remboursée</Btn></> : <><Btn onClick={() => close('resolved')}>Traité</Btn><Btn onClick={() => close('rejected')}>Rejeter</Btn></>) : <span className="chip">{t(r.status === 'resolved' ? 'Traité' : 'Rejeté')}</span>}</>;
}} />;
const Users = () => <List search path="/admin/users" row={(u, act) => <><Grow>@{u.username} #{u.id} {u.roles.map((r: string) => <span key={r} className="chip">{r}</span>)} {u.blocked && <span className="chip bg-coral text-white">{t('Bloqué')}</span>}</Grow>
  <Btn onClick={() => act(`/admin/users/${u.id}`, 'POST', { blocked: !u.blocked })}>{u.blocked ? 'Débloquer' : 'Bloquer'}</Btn>
  {['moderator', 'finance'].map(role => <button key={role} className="chip" onClick={() => act(`/admin/users/${u.id}`, 'POST', { role, grant: !u.roles.includes(role) })}>{u.roles.includes(role) ? '−' : '+'} {role}</button>)}</>} />;
const Payments = () => <List path="/admin/payments" row={p => <><Grow>@{p.username} · {p.purpose} · {date(p.created_at)}<p className="break-all text-xs text-ink/50">{p.txid}</p></Grow><strong>{pi(p.amount)}</strong><span className="chip">{status(p.status)}</span></>} />;
const Audit = () => <List path="/admin/audit" row={a => <Grow>{new Date(a.at).toLocaleString()} · @{a.actor ?? 'système'} · <strong>{a.action}</strong> · {a.target}</Grow>} />;

export function Admin() {
  const tabs: [string, string, () => ReactNode][] = [['', 'Vue générale', Dashboard], ['stores', 'Boutiques', Stores], ['products', 'Produits', Products], ['categories', 'Catégories', Categories], ['plans', 'Abonnements', Plans], ['commissions', 'Commissions', Commissions], ['payouts', 'Reversements', Payouts], ['reports', 'Litiges', Reports], ['users', 'Utilisateurs', Users], ['payments', 'Paiements', Payments], ['audit', 'Journal', Audit]];
  const Inner = () => {
    const { me } = useSession();
    if (!me!.roles.some(r => r !== 'merchant')) return <p className="card">{t('Accès réservé à l’administration.')}</p>;
    return <div className="space-y-4"><h1 className="text-3xl">{t('Administration')}</h1>
      <nav className="flex gap-2 overflow-x-auto">{tabs.map(([to, l]) => <NavLink key={to} end to={`/admin/${to}`} className={({ isActive }) => `${isActive ? 'btn' : 'btn-soft'} shrink-0 !py-1.5`}>{t(l)}</NavLink>)}</nav>
      <Routes>{tabs.map(([to, , C]) => <Route key={to} path={to} element={<C />} />)}</Routes></div>;
  };
  return <Guard><Inner /></Guard>;
}
