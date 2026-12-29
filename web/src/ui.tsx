import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { api, useSession } from './api.tsx';
import { pi, t } from './i18n.ts';

export const State = ({ data, error, children }: { data: unknown; error?: string; children: () => ReactNode }) =>
  error ? <p className="card text-coral">{error}</p> : data === undefined ? <div className="h-40 animate-pulse rounded-2xl bg-sand/60" /> : <>{children()}</>;
export const Empty = ({ children }: { children: ReactNode }) => <p className="card py-10 text-center text-sm text-ink/60">{children}</p>;
export const Verified = ({ v }: { v: string }) => v === 'verified' ? <span className="chip bg-leaf text-white">✓ {t('Vérifiée')}</span> : <span className="chip">{t('Non vérifiée')}</span>;

export function Guard({ children }: { children: ReactNode }) {
  const { me, login } = useSession();
  return me ? <>{children}</> : (
    <div className="card mx-auto max-w-md space-y-3 py-10 text-center">
      <h2 className="text-2xl">{t('Connectez-vous avec Pi')}</h2>
      <p className="text-sm text-ink/60">{t('Gratuit pour les clients. Aucun mot de passe à créer.')}</p>
      <button className="btn" onClick={login}>{t('Se connecter')}</button>
    </div>
  );
}

/** Exécute une action serveur et affiche son résultat. */
export function useAction() {
  const { toast } = useSession();
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<unknown>, done?: string) => {
    setBusy(true);
    try { await fn(); if (done) toast(done); return true; }
    catch (e: any) { toast(e.message); return false; }
    finally { setBusy(false); }
  };
  return { busy, run };
}

export interface Card { sales: number; country: string; city: string; since: number; id: number; title: string; price: string; promo_price: string | null; rating: string; rating_count: number; store_name: string; store_slug: string; verification: string; image: string | null; stock: number; only_variant: number | null }

export function ProductCard({ p }: { p: Card }) {
  const { me, login } = useSession();
  const { busy, run } = useAction();
  const add = async () => {
    if (!me && !(await login())) return;
    await run(() => api('/cart', 'PUT', { variantId: p.only_variant, quantity: 1 }), t('Ajouté au panier'));
  };
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-sand transition hover:-translate-y-0.5 hover:shadow-lg">
      <Link to={`/product/${p.id}`} className="relative block aspect-square bg-sand">
        {p.image && <img src={p.image} alt={p.title} loading="lazy" className="size-full object-cover transition duration-500 group-hover:scale-105" />}
        {p.promo_price && <span className="chip absolute left-2 top-2 bg-coral text-white">{t('Promo')}</span>}
      </Link>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <Link to={`/product/${p.id}`} className="line-clamp-2 text-sm font-bold">{p.title}</Link>
        <Link to={`/store/${p.store_slug}`} className="truncate text-xs text-leaf">{p.store_name}{p.verification === 'verified' && ' ✓'}</Link>
        <div className="text-xs text-ink/60">{p.rating_count ? `★ ${Number(p.rating).toFixed(1)} (${p.rating_count})` : t('Pas encore noté')}{p.sales > 0 && ` · ${p.sales} ${t('vendu(s)')}`}</div>
        <div className="truncate text-[11px] text-ink/50">📍 {p.city} · {t('depuis')} {p.since}{p.stock < 1 && ` · ${t('Épuisé')}`}</div>
        <div className="mt-auto flex flex-wrap items-baseline gap-x-2 pt-1">
          <strong className="text-xl text-coral">{pi(p.promo_price ?? p.price)}</strong>
          {p.promo_price && <s className="text-xs text-ink/40">{pi(p.price)}</s>}
        </div>
        {p.only_variant
          ? <button className="btn-hot mt-2 !px-2 !py-2 whitespace-nowrap !text-[13px]" disabled={busy || p.stock < 1} onClick={add}>{t('Ajouter au panier')}</button>
          : <Link className="btn-soft mt-2 !py-2" to={`/product/${p.id}`}>{t('Voir le produit')}</Link>}
      </div>
    </article>
  );
}
export const Grid = ({ items }: { items: Card[] }) => <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{items.map(p => <ProductCard key={p.id} p={p} />)}</div>;

/** Réduit la photo dans le navigateur avant envoi. */
export async function uploadImage(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  let size = 1200, quality = 0.85, data = '';
  for (let i = 0; i < 6; i++) {
    const k = Math.min(1, size / Math.max(bmp.width, bmp.height));
    const c = Object.assign(document.createElement('canvas'), { width: Math.round(bmp.width * k), height: Math.round(bmp.height * k) });
    const x = c.getContext('2d')!; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(bmp, 0, 0, c.width, c.height);
    data = c.toDataURL('image/jpeg', quality).split(',')[1];
    if (data.length < 800_000) break;
    size *= 0.8; quality -= 0.08;
  }
  return (await api<{ url: string }>('/media', 'POST', { data })).url;
}
