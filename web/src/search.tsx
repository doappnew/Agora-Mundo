import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApi } from './api.tsx';
import { t } from './i18n.ts';

export function Search() {
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const { data } = useApi<any[]>(q.trim().length > 1 ? `/suggest?q=${encodeURIComponent(q.trim())}` : null);
  return (
    <form className="relative" onSubmit={e => { e.preventDefault(); nav(`/search?q=${encodeURIComponent(q)}`); setQ(''); }}>
      <div className="flex gap-2 rounded-full bg-white p-1 ring-2 ring-coral">
        <input className="min-w-0 flex-1 bg-transparent px-4 text-sm text-ink outline-none" value={q} onChange={e => setQ(e.target.value)} placeholder={t('Produit, boutique, marque…')} aria-label={t('Rechercher')} />
        <button className="btn-hot !py-2">{t('Rechercher')}</button>
      </div>
      {!!data?.length && q && <ul className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-2xl bg-white text-ink shadow-xl ring-1 ring-sand">
        {data.map(s => <li key={s.type + s.ref}><Link onClick={() => setQ('')} className="flex justify-between gap-3 px-4 py-2.5 text-sm hover:bg-cream" to={s.type === 'product' ? `/product/${s.ref}` : s.type === 'store' ? `/store/${s.ref}` : `/market/${s.ref}`}>
          <span className="truncate">{s.label}</span><span className="chip">{t(s.type === 'product' ? 'Produit' : s.type === 'store' ? 'Boutique' : 'Marché')}</span></Link></li>)}
      </ul>}
    </form>
  );
}
