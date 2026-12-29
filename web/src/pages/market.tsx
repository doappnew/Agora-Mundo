import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api, useApi, useSession } from '../api.tsx';
import { date, lang, pi, t } from '../i18n.ts';
import { Empty, Grid, ProductCard, State, Verified, useAction, type Card } from '../ui.tsx';

const catName = (c: any) => (lang === 'fr' ? c.name_fr : c.name_en);

function Search() {
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const { data } = useApi<any[]>(q.trim().length > 1 ? `/suggest?q=${encodeURIComponent(q.trim())}` : null);
  return (
    <form className="relative" onSubmit={e => { e.preventDefault(); nav(`/search?q=${encodeURIComponent(q)}`); setQ(''); }}>
      <div className="flex gap-2 rounded-full bg-white p-1.5 shadow-lg">
        <input className="min-w-0 flex-1 bg-transparent px-4 text-ink outline-none" value={q} onChange={e => setQ(e.target.value)} placeholder={t('Produit, boutique, marque…')} aria-label={t('Rechercher')} />
        <button className="btn-hot">{t('Rechercher')}</button>
      </div>
      {!!data?.length && q && <ul className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-2xl bg-white text-ink shadow-xl ring-1 ring-sand">
        {data.map(s => <li key={s.type + s.ref}><Link onClick={() => setQ('')} className="flex justify-between gap-3 px-4 py-2.5 text-sm hover:bg-cream" to={s.type === 'product' ? `/product/${s.ref}` : s.type === 'store' ? `/store/${s.ref}` : `/market/${s.ref}`}>
          <span className="truncate">{s.label}</span><span className="chip">{t(s.type === 'product' ? 'Produit' : s.type === 'store' ? 'Boutique' : 'Marché')}</span></Link></li>)}
      </ul>}
    </form>
  );
}

const CategoryTiles = ({ items }: { items: any[] }) => (
  <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-8">
    {items.filter(c => !c.parent_id).map(c => <Link key={c.id} to={`/market/${c.slug}`} className="card flex flex-col items-center gap-1 !p-3 text-center transition hover:-translate-y-0.5 hover:shadow-md">
      <span className="text-3xl">{c.icon}</span><span className="text-xs font-bold">{catName(c)}</span></Link>)}
  </div>
);
const StoreRow = ({ items }: { items: any[] }) => (
  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
    {items.map(s => <Link key={s.slug} to={`/store/${s.slug}`} className="card flex items-center gap-3 transition hover:shadow-md">
      {s.logo_url ? <img src={s.logo_url} alt="" className="size-14 rounded-2xl object-cover" /> : <span className="grid size-14 place-items-center rounded-2xl bg-ink font-display text-2xl text-cream">{s.name[0]}</span>}
      <span className="min-w-0"><strong className="block truncate">{s.name}</strong><span className="block text-xs text-ink/60">{s.city}, {s.country}</span><Verified v={s.verification} /></span></Link>)}
  </div>
);
const Section = ({ title, items }: { title: string; items: Card[] }) => items.length ? <section className="space-y-3"><h2 className="text-2xl">{t(title)}</h2><Grid items={items} /></section> : null;

export function Home() {
  const { data, error } = useApi<any>('/home');
  return (
    <div className="space-y-9">
      <section className="rounded-3xl bg-gradient-to-br from-ink via-leaf to-ink px-5 py-10 text-cream md:px-12 md:py-16">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-cream/70">{t('Place de marché multi-boutiques')}</p>
        <h1 className="mb-6 mt-2 max-w-2xl text-4xl leading-tight md:text-6xl">{t('Le grand marché du monde, payé en Pi.')}</h1>
        <div className="max-w-2xl"><Search /></div>
      </section>
      <State data={data} error={error}>{() => <>
        <section className="space-y-3"><h2 className="text-2xl">{t('Les marchés')}</h2><CategoryTiles items={data.categories} /></section>
        {!data.recent.length && <div className="card space-y-3 py-10 text-center">
          <h2 className="text-2xl">{t('Les premières boutiques arrivent')}</h2>
          <p className="text-sm text-ink/60">{t('Ouvrez la vôtre et soyez visible dès le premier jour.')}</p>
          <Link className="btn" to="/become-merchant">{t('Devenir marchand')}</Link></div>}
        <Section title="Offres promotionnelles" items={data.promos} />
        <Section title="Produits populaires" items={data.popular} />
        <Section title="Meilleures ventes" items={data.best} />
        <Section title="Nouveautés" items={data.recent} />
        <Section title="Les mieux notés" items={data.rated} />
        {!!data.featured.length && <section className="space-y-3"><h2 className="text-2xl">{t('Boutiques recommandées')}</h2><StoreRow items={data.featured} /></section>}
        {!!data.newest.length && <section className="space-y-3"><h2 className="text-2xl">{t('Nouveaux marchands')}</h2><StoreRow items={data.newest} /></section>}
      </>}</State>
    </div>
  );
}

export function Markets() {
  const { data, error } = useApi<any[]>('/categories');
  return <div className="space-y-4"><h1 className="text-3xl">{t('Les marchés')}</h1><State data={data} error={error}>{() => <CategoryTiles items={data!} />}</State></div>;
}

export function Browse() {
  const { category } = useParams();
  const [params, setParams] = useSearchParams();
  const query = new URLSearchParams(params);
  if (category) query.set('category', category);
  const { data, error } = useApi<any>(`/products?${query}`);
  const cats = useApi<any[]>('/categories').data ?? [];
  const current = cats.find(c => c.slug === category);
  const set = (k: string, v: string) => { const n = new URLSearchParams(params); v ? n.set(k, v) : n.delete(k); if (k !== 'page') n.delete('page'); setParams(n, { replace: true }); };
  return (
    <div className="space-y-4">
      <h1 className="text-3xl">{current ? `${current.icon} ${t('Marché')} · ${catName(current)}` : `${t('Résultats')} ${params.get('q') ? `« ${params.get('q')} »` : ''}`}</h1>
      <div className="flex flex-wrap gap-2">{cats.filter(c => c.parent_id && c.parent_id === current?.id).map(c => <Link className="chip" key={c.id} to={`/market/${c.slug}`}>{catName(c)}</Link>)}</div>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-5">
        <select className="field" value={params.get('sort') ?? 'new'} onChange={e => set('sort', e.target.value)} aria-label={t('Classement')}>
          {[['new', 'Nouveautés'], ['popular', 'Popularité'], ['price_asc', 'Prix croissant'], ['price_desc', 'Prix décroissant'], ['rating', 'Évaluations']].map(([v, l]) => <option key={v} value={v}>{t(l)}</option>)}
        </select>
        {[['min', 'Prix min'], ['max', 'Prix max'], ['country', 'Pays']].map(([k, l]) => <input key={k} className="field" type={k === 'country' ? 'text' : 'number'} min="0" defaultValue={params.get(k) ?? ''} placeholder={t(l)} onBlur={e => set(k, e.target.value)} />)}
        <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={!!params.get('available')} onChange={e => set('available', e.target.checked ? '1' : '')} />{t('Disponibles')}</label>
      </div>
      <State data={data} error={error}>{() => <>
        {data.items.length ? <Grid items={data.items} /> : <Empty>{t('Aucun produit ne correspond pour le moment.')}</Empty>}
        <div className="flex justify-center gap-2">
          {data.page > 1 && <button className="btn-soft" onClick={() => set('page', String(data.page - 1))}>← {t('Précédent')}</button>}
          {data.more && <button className="btn-soft" onClick={() => set('page', String(data.page + 1))}>{t('Suivant')} →</button>}
        </div>
      </>}</State>
    </div>
  );
}

export function Product() {
  const { id } = useParams();
  const { data: p, error, reload } = useApi<any>(`/products/${id}`);
  const { me, login } = useSession();
  const { busy, run } = useAction();
  const [variant, setVariant] = useState<number>();
  const [photo, setPhoto] = useState(0);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const signed = async (fn: () => Promise<unknown>, done: string) => { if (me || await login()) await run(fn, done); };
  return (
    <State data={p} error={error}>{() => {
      const v = p.variants.find((x: any) => x.id === variant) ?? p.variants.find((x: any) => x.stock > 0) ?? p.variants[0];
      return (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-2">
            <div className="aspect-square overflow-hidden rounded-3xl bg-sand">{p.images[photo] && <img src={p.images[photo]} alt={p.title} className="size-full object-contain" />}</div>
            <div className="flex gap-2 overflow-x-auto">{p.images.map((src: string, i: number) => <button key={src} onClick={() => setPhoto(i)} className={`size-16 shrink-0 overflow-hidden rounded-xl ring-2 ${i === photo ? 'ring-coral' : 'ring-transparent'}`}><img src={src} alt="" className="size-full object-cover" /></button>)}</div>
          </div>
          <div className="space-y-4">
            <Link to={`/market/${p.category_slug}`} className="chip">{p.category_name}</Link>
            <h1 className="text-3xl">{p.title}</h1>
            <div className="flex items-center gap-2 text-sm"><Link className="font-bold text-leaf underline" to={`/store/${p.store_slug}`}>{p.store_name}</Link><Verified v={p.verification} />{p.rating_count > 0 && <span>★ {Number(p.rating).toFixed(1)} ({p.rating_count})</span>}</div>
            <div className="flex items-baseline gap-3"><strong className="text-4xl">{pi(p.promo_price ?? p.price)}</strong>{p.promo_price && <s className="text-ink/40">{pi(p.price)}</s>}</div>
            {v && <>
              <div className="flex flex-wrap gap-2">{p.variants.filter((x: any) => x.label).map((x: any) => <button key={x.id} onClick={() => setVariant(x.id)} className={x.id === v.id ? 'btn !py-1.5' : 'btn-soft !py-1.5'}>{x.label}</button>)}</div>
              <p className="text-sm">{v.stock > 0 ? `${v.stock} ${t('disponible(s)')}` : t('Épuisé')}</p>
              <div className="flex gap-2">
                <button className="btn-hot flex-1" disabled={busy || v.stock < 1} onClick={() => signed(() => api('/cart', 'PUT', { variantId: v.id, quantity: 1 }), t('Ajouté au panier'))}>{t('Ajouter au panier')}</button>
                <button className="btn-soft" aria-label={t('Ajouter aux favoris')} onClick={() => signed(() => api(`/favorites/${p.id}`, 'PUT', { on: true }), t('Ajouté aux favoris'))}>♡</button>
              </div>
            </>}
            <Link className="btn-soft w-full" to={`/store/${p.store_slug}`}>🏪 {t('Visiter la boutique')}</Link>
            <div className="card space-y-2 text-sm">
              <p className="whitespace-pre-line">{p.description}</p>
              <dl className="grid grid-cols-2 gap-1">{[[t('Marque'), p.brand], [t('Référence'), p.reference], [t('État'), t(p.condition === 'new' ? 'Neuf' : p.condition === 'used' ? 'Occasion' : 'Reconditionné')], ...Object.entries(p.attributes)].filter(([, x]) => x).map(([k, x]) => <div key={k as string} className="contents"><dt className="text-ink/60">{k as string}</dt><dd>{x as string}</dd></div>)}</dl>
            </div>
            <div className="card space-y-1 text-sm"><h3 className="text-lg">{t('Livraison et retours')}</h3><p>{t('Frais de livraison')} : {pi(p.shipping_fee)}</p><p className="whitespace-pre-line">{p.delivery_terms || p.shipping_policy}</p><p className="whitespace-pre-line text-ink/60">{p.return_policy}</p></div>
          </div>
          <section className="space-y-3 lg:col-span-2">
            <h2 className="text-2xl">{t('Avis clients')}</h2>
            {p.reviews.map((r: any) => <div key={r.created_at} className="card text-sm"><strong>{'★'.repeat(r.rating)}</strong> @{r.username} · {date(r.created_at)}<p>{r.comment}</p>{r.reply && <p className="mt-2 border-l-4 border-leaf pl-3">{r.reply}</p>}</div>)}
            {!p.reviews.length && <Empty>{t('Aucun avis pour le moment.')}</Empty>}
            {me && <form className="card flex flex-wrap gap-2" onSubmit={async e => { e.preventDefault(); if (await run(() => api(`/products/${p.id}/reviews`, 'POST', { rating, comment }), t('Merci pour votre avis'))) reload(); }}>
              <select className="field !w-24" value={rating} onChange={e => setRating(Number(e.target.value))} aria-label={t('Note')}>{[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{n} ★</option>)}</select>
              <input className="field !w-auto flex-1" value={comment} onChange={e => setComment(e.target.value)} placeholder={t('Votre avis (après livraison)')} /><button className="btn" disabled={busy}>{t('Publier')}</button>
            </form>}
            <button className="text-xs text-ink/50 underline" onClick={() => { const reason = prompt(t('Pourquoi signaler ce produit ?')); if (reason) signed(() => api(`/products/${p.id}/report`, 'POST', { reason }), t('Signalement envoyé')); }}>{t('Signaler ce produit')}</button>
          </section>
        </div>
      );
    }}</State>
  );
}

export function Stores() {
  const { data, error } = useApi<any[]>('/stores');
  return <div className="space-y-4"><h1 className="text-3xl">{t('Boutiques')}</h1><State data={data} error={error}>{() => data!.length ? <StoreRow items={data!} /> : <Empty>{t('Aucune boutique pour le moment.')}</Empty>}</State></div>;
}

export function Store() {
  const { slug } = useParams();
  const { data: s, error } = useApi<any>(`/stores/${slug}`);
  const items = useApi<any>(`/products?store=${slug}`).data?.items as Card[] | undefined;
  const { me, login } = useSession();
  const { run, busy } = useAction();
  const chat = useApi<any[]>(me ? `/messages/${slug}` : null);
  const [body, setBody] = useState('');
  return (
    <State data={s} error={error}>{() => (
      <div className="space-y-5">
        <div className="overflow-hidden rounded-3xl bg-white ring-1 ring-sand">
          <div className="h-36 bg-gradient-to-r from-ink to-leaf md:h-56">{s.banner_url && <img src={s.banner_url} alt="" className="size-full object-cover" />}</div>
          <div className="flex flex-wrap items-center gap-4 p-5">
            {s.logo_url && <img src={s.logo_url} alt="" className="-mt-14 size-24 rounded-3xl bg-white object-cover ring-4 ring-white" />}
            <div><h1 className="text-3xl">{s.name}</h1><p className="text-sm text-ink/60">{s.city}, {s.country}{s.rating && ` · ★ ${Number(s.rating).toFixed(1)}`}</p><Verified v={s.verification} /></div>
            <p className="w-full text-sm">{s.description}</p>
          </div>
        </div>
        {items?.length ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{items.map(p => <ProductCard key={p.id} p={p} />)}</div> : <Empty>{t('Aucun produit publié.')}</Empty>}
        <div className="grid gap-3 md:grid-cols-2">
          <div className="card space-y-2 text-sm">{[['À propos', s.about], ['Adresse', s.address], ['Contact', s.contact], ['Politique de livraison', s.shipping_policy], ['Politique de retour', s.return_policy]].filter(([, v]) => v).map(([k, v]) => <div key={k}><strong>{t(k)}</strong><p className="whitespace-pre-line">{v}</p></div>)}</div>
          <div className="card space-y-2 text-sm">
            <h3 className="text-lg">{t('Contacter le vendeur')}</h3>
            {!me && <button className="btn" onClick={login}>{t('Se connecter')}</button>}
            {chat.data?.map(m => <p key={m.created_at} className={`w-fit max-w-[85%] rounded-2xl px-3 py-1.5 ${m.from_store ? 'bg-sand' : 'ml-auto bg-leaf text-white'}`}>{m.body}</p>)}
            {me && <form className="flex gap-2" onSubmit={async e => { e.preventDefault(); if (await run(() => api(`/messages/${slug}`, 'POST', { body }))) { setBody(''); chat.reload(); } }}><input className="field" value={body} onChange={e => setBody(e.target.value)} placeholder={t('Votre message')} /><button className="btn" disabled={busy || !body.trim()}>{t('Envoyer')}</button></form>}
          </div>
        </div>
      </div>
    )}</State>
  );
}
