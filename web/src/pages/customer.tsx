import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, useApi, useSession } from '../api.tsx';
import { date, pi, status, t } from '../i18n.ts';
import { Empty, Grid, Guard, State, useAction } from '../ui.tsx';

function CartView() {
  const { data, error, reload } = useApi<any[]>('/cart');
  const { pay, toast } = useSession();
  const { busy, run } = useAction();
  const nav = useNavigate();
  const [delivery, set] = useState({ name: '', phone: '', line: '', city: '', country: '' });
  const qty = (variantId: number, quantity: number) => run(() => api('/cart', 'PUT', { variantId, quantity })).then(reload);
  const order = () => run(async () => {
    const intent = await api('/checkout', 'POST', { delivery });
    const result = await pay(intent);
    if (result === 'completed') { toast(t('Paiement confirmé sur Pi Network')); nav('/orders'); }
    else reload();
  });
  return (
    <State data={data} error={error}>{() => {
      if (!data!.length) return <Empty>{t('Votre panier est vide.')} <Link className="underline" to="/markets">{t('Parcourir les marchés')}</Link></Empty>;
      const fees = new Map(data!.map(l => [l.store_id, Number(l.shipping_fee)]));
      const items = data!.reduce((s, l) => s + Number(l.price) * l.quantity, 0), shipping = [...fees.values()].reduce((a, b) => a + b, 0);
      return (
        <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
          <ul className="space-y-3">{data!.map(l => <li key={l.variant_id} className="card flex gap-3">
            {l.image && <img src={l.image} alt="" className="size-20 rounded-xl object-cover" />}
            <div className="min-w-0 flex-1"><Link to={`/product/${l.product_id}`} className="font-bold">{l.title}</Link><p className="text-xs text-ink/60">{l.store_name} {l.label && `· ${l.label}`}</p><p className="font-bold">{pi(l.price)}</p>
              {!l.available && <p className="text-xs text-coral">{t('Article indisponible')}</p>}</div>
            <div className="flex flex-col items-end justify-between">
              <button className="text-xs underline" onClick={() => qty(l.variant_id, 0)}>{t('Retirer')}</button>
              <div className="flex items-center gap-2"><button className="btn-soft !px-3 !py-1" onClick={() => qty(l.variant_id, l.quantity - 1)}>−</button>{l.quantity}<button className="btn-soft !px-3 !py-1" disabled={l.quantity >= l.stock} onClick={() => qty(l.variant_id, l.quantity + 1)}>+</button></div>
            </div></li>)}</ul>
          <form className="card h-fit space-y-3" onSubmit={e => { e.preventDefault(); order(); }}>
            <h2 className="text-xl">{t('Adresse de livraison')}</h2>
            {([['name', 'Nom complet'], ['phone', 'Téléphone'], ['line', 'Adresse'], ['city', 'Ville'], ['country', 'Pays']] as const).map(([k, l]) => <input key={k} required minLength={k === 'phone' ? 6 : k === 'name' || k === 'country' ? 2 : k === 'line' ? 3 : 1} className="field" placeholder={t(l)} value={delivery[k]} onChange={e => set({ ...delivery, [k]: e.target.value })} />)}
            <div className="space-y-1 border-t border-sand pt-3 text-sm"><p className="flex justify-between"><span>{t('Articles')}</span>{pi(items)}</p><p className="flex justify-between"><span>{t('Livraison')}</span>{pi(shipping)}</p><p className="flex justify-between text-lg font-bold"><span>{t('Total')}</span>{pi(items + shipping)}</p></div>
            <button className="btn-hot w-full" disabled={busy}>{busy ? t('Paiement en cours…') : t('Payer en Pi')}</button>
            <p className="text-xs text-ink/50">{t('La commande n’est confirmée qu’après vérification du paiement par le serveur.')}</p>
          </form>
        </div>
      );
    }}</State>
  );
}
export const Cart = () => <div className="space-y-4"><h1 className="text-3xl">{t('Panier')}</h1><Guard><CartView /></Guard></div>;

function OrderList() {
  const { data, error, reload } = useApi<any[]>('/orders');
  const { run, busy } = useAction();
  return (
    <State data={data} error={error}>{() => data!.length ? <>{data!.map(o => <div key={o.id} className="card space-y-3">
      <div className="flex flex-wrap justify-between gap-2"><strong>{t('Commande')} n° {o.id} · {date(o.created_at)}</strong><span><span className="chip">{status(o.status)}</span> <strong>{pi(o.total)}</strong></span></div>
      {o.parts.map((s: any) => <div key={s.id} className="rounded-xl bg-cream p-3 text-sm">
        <div className="flex justify-between"><Link className="font-bold text-leaf" to={`/store/${s.storeSlug}`}>{s.store}</Link><span className="chip">{status(s.status)}</span></div>
        {s.items.map((i: any, n: number) => <p key={n}>{i.quantity} × <Link to={`/product/${i.productId}`} className="underline">{i.title}</Link> {i.label}</p>)}
        {s.tracking && <p>{t('Suivi')} : {s.tracking}</p>}
        <div className="mt-2 flex gap-2">
          {['shipped', 'out_for_delivery'].includes(s.status) && <button className="btn !py-1.5" disabled={busy} onClick={() => confirm(t('Confirmer la réception ? Les fonds seront libérés au marchand.')) && run(() => api(`/orders/parts/${s.id}/received`, 'POST', {})).then(reload)}>{t('J’ai reçu le colis')}</button>}
          {['paid', 'preparing', 'shipped', 'out_for_delivery'].includes(s.status) && <button className="btn-soft !py-1.5" onClick={() => { const reason = prompt(t('Décrivez le problème (10 caractères minimum)')); if (reason) run(() => api(`/orders/parts/${s.id}/dispute`, 'POST', { reason }), t('Litige ouvert')).then(reload); }}>{t('Signaler un problème')}</button>}
        </div>
      </div>)}
    </div>)}</> : <Empty>{t('Aucune commande pour le moment.')}</Empty>}</State>
  );
}
export const Orders = () => <div className="space-y-4"><h1 className="text-3xl">{t('Mes commandes')}</h1><Guard><OrderList /></Guard></div>;

function FavoriteList() {
  const { data, error } = useApi<any[]>('/favorites');
  return <State data={data} error={error}>{() => data!.length ? <Grid items={data!} /> : <Empty>{t('Aucun favori pour le moment.')}</Empty>}</State>;
}
export const Favorites = () => <div className="space-y-4"><h1 className="text-3xl">{t('Favoris')}</h1><Guard><FavoriteList /></Guard></div>;

const NOTIFICATIONS: Record<string, string> = { order_paid: 'Votre paiement est confirmé', new_order: 'Nouvelle commande', order_status: 'Votre commande avance', subscription_paid: 'Abonnement activé', funds_available: 'Fonds disponibles', payout: 'Reversement effectué', message: 'Nouveau message', dispute: 'Un litige a été ouvert', report_closed: 'Votre dossier est clos', store_moderated: 'Le statut de votre boutique a changé' };
function AccountView() {
  const { me, logout } = useSession();
  const { data } = useApi<any[]>('/notifications');
  const payments = useApi<any[]>('/payments').data;
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="card space-y-3"><h2 className="text-2xl">@{me!.username}</h2>
        <div className="flex flex-wrap gap-2"><Link className="btn-soft" to="/orders">{t('Mes commandes')}</Link><Link className="btn-soft" to="/favorites">{t('Favoris')}</Link>
          <Link className="btn" to={me!.store || me!.subscription ? '/merchant' : '/become-merchant'}>{me!.store || me!.subscription ? t('Ma boutique') : t('Devenir marchand')}</Link>
          <button className="btn-soft" onClick={logout}>{t('Se déconnecter')}</button></div></div>
      <div className="card space-y-2"><h3 className="text-lg">{t('Notifications')}</h3>{data?.length ? data.map(n => <p key={n.id} className={`text-sm ${n.read ? '' : 'font-bold'}`}>{t(NOTIFICATIONS[n.kind] ?? n.kind)} <span className="text-ink/50">· {date(n.created_at)}</span></p>) : <p className="text-sm text-ink/60">{t('Rien de nouveau.')}</p>}</div>
      <div className="card space-y-2 md:col-span-2"><h3 className="text-lg">{t('Historique des paiements')}</h3>{payments?.map(p => <p key={p.id} className="flex flex-wrap justify-between gap-2 text-sm"><span>{date(p.created_at)} · {t(p.purpose === 'order' ? 'Commande' : 'Abonnement')}</span><span>{pi(p.amount)} <span className="chip">{status(p.status)}</span></span></p>)}{payments && !payments.length && <p className="text-sm text-ink/60">{t('Aucun paiement.')}</p>}</div>
    </div>
  );
}
export const Account = () => <Guard><AccountView /></Guard>;

const LEGAL: Record<string, [string, string[]]> = {
  terms: ['Conditions d’utilisation', ['Agora Mundo met en relation des acheteurs et des marchands indépendants. Chaque marchand est responsable de ses produits.', 'Les prix sont exprimés en Pi. Les produits illégaux, dangereux ou contrefaits sont interdits et peuvent être retirés.', 'Un litige peut être ouvert avant la confirmation de réception.']],
  privacy: ['Politique de confidentialité', ['Nous recevons de Pi Network votre identifiant d’application et votre pseudo. Aucun e-mail ni mot de passe n’est demandé.', 'Le nom, le téléphone et l’adresse saisis à la commande sont transmis aux seuls marchands concernés pour la livraison.', 'Vous pouvez demander la suppression de vos données ; les écritures comptables sont conservées.']],
  merchants: ['Conditions applicables aux marchands', ['Un abonnement payé en Pi est nécessaire pour vendre. Une commission, affichée dans votre registre, est prélevée sur les articles vendus.', 'Les fonds deviennent disponibles quand l’acheteur confirme la réception, puis sont reversés par l’administration.', 'La boutique peut être suspendue en cas de non-respect des règles.']],
  refunds: ['Livraison et remboursement', ['Chaque marchand fixe ses frais et sa politique de livraison et de retour.', 'En cas de litige, l’administration examine le dossier. Un remboursement est exécuté sur la blockchain Pi et tracé.']],
};
export function Legal() {
  const [title, body] = LEGAL[useParams().page ?? ''] ?? LEGAL.terms;
  return <article className="card mx-auto max-w-2xl space-y-3"><h1 className="text-3xl">{t(title)}</h1><p className="chip">{t('Projet à faire relire par un juriste')}</p>{body.map(p => <p key={p} className="text-sm">{t(p)}</p>)}</article>;
}
