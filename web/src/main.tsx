import '@fontsource-variable/manrope';
import '@fontsource-variable/fraunces';
import './styles.css';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { SessionProvider, useApi, useSession } from './api.tsx';
import { Logo } from './art.tsx';
import { Gate } from './gate.tsx';
import { Search } from './search.tsx';
import { lang, setLang, t } from './i18n.ts';
import { Browse, Home, Markets, Product, Stores, Store } from './pages/market.tsx';
import { Account, Cart, Favorites, Legal, Orders } from './pages/customer.tsx';
import { Become, Merchant } from './pages/merchant.tsx';
import { Admin } from './pages/admin.tsx';

function Menu() {
  const { me, logout } = useSession();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  useEffect(() => { setOpen(false); }, [pathname]);
  const staff = me?.roles.some(r => r !== 'merchant');
  const item = 'flex items-center gap-3 px-4 py-3 text-sm font-bold hover:bg-cream';
  return (
    <div className="relative">
      <button className="grid size-10 place-items-center rounded-full text-2xl leading-none hover:bg-sand" aria-label={t('Menu')} aria-expanded={open} onClick={() => setOpen(!open)}>⋮</button>
      {open && <>
        <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
        <nav className="absolute right-0 top-full z-50 mt-2 w-64 overflow-hidden rounded-2xl bg-white text-ink shadow-2xl ring-1 ring-sand">
          <p className="border-b border-sand bg-cream px-4 py-3 text-sm font-bold">@{me?.username}</p>
          {me?.subscription ? <Link className={`${item} text-coral`} to="/merchant">🏪 {t('Ma boutique')}</Link>
            : <Link className={`${item} text-coral`} to="/become-merchant">🏪 {t('Devenir marchand')}</Link>}
          <Link className={item} to="/account">👤 {t('Mon compte')}{!!me?.unread && <span className="chip bg-coral text-white">{me.unread}</span>}</Link>
          <Link className={item} to="/orders">📦 {t('Mes commandes')}</Link>
          <Link className={item} to="/favorites">♡ {t('Favoris')}</Link>
          <Link className={item} to="/stores">🛍️ {t('Boutiques')}</Link>
          {staff && <Link className={item} to="/admin">⚙️ Admin</Link>}
          <button className={`${item} w-full`} onClick={() => setLang(lang === 'fr' ? 'en' : 'fr')}>🌍 {lang === 'fr' ? 'English' : 'Français'}</button>
          <Link className={item} to="/legal/privacy">🔒 {t('Confidentialité')}</Link>
          <button className={`${item} w-full border-t border-sand`} onClick={logout}>↩ {t('Se déconnecter')}</button>
        </nav>
      </>}
    </div>
  );
}

function Layout() {
  const { pathname } = useLocation();
  useEffect(() => { scrollTo(0, 0); }, [pathname]);
  const categories = useApi<any[]>('/categories').data?.filter(c => !c.parent_id) ?? [];
  const links = [['/', 'Accueil', '🏠'], ['/markets', 'Marchés', '🧭'], ['/stores', 'Boutiques', '🏪'], ['/cart', 'Panier', '🛒'], ['/account', 'Mon compte', '👤']];
  return (
    <div className="min-h-screen pb-20 md:pb-0">
      <header className="sticky top-0 z-40 bg-white text-ink shadow-lg shadow-leaf/15">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5">
          <Link to="/" className="flex items-center gap-2 font-display text-xl font-bold"><Logo />Agora Mundo</Link>
          <div className="order-last w-full md:order-none md:w-auto md:flex-1"><Search /></div>
          <div className="ml-auto flex items-center gap-1">
            <Link to="/cart" className="grid size-10 place-items-center rounded-full text-xl hover:bg-sand" aria-label={t('Panier')}>🛒</Link>
            <Menu />
          </div>
        </div>
        <nav className="no-scrollbar shine-blue flex gap-5 overflow-x-auto whitespace-nowrap px-4 py-2 text-xs font-bold text-white md:justify-center">
          <NavLink to="/markets" className="hover:text-gold">☰ {t('Toutes les catégories')}</NavLink>
          {categories.map(c => <NavLink key={c.id} to={`/market/${c.slug}`} className={({ isActive }) => isActive ? 'text-gold' : 'hover:text-gold'}>{lang === 'fr' ? c.name_fr : c.name_en}</NavLink>)}
        </nav>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-5">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/markets" element={<Markets />} />
          <Route path="/market/:category" element={<Browse />} />
          <Route path="/search" element={<Browse />} />
          <Route path="/product/:id" element={<Product />} />
          <Route path="/stores" element={<Stores />} />
          <Route path="/store/:slug" element={<Store />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/favorites" element={<Favorites />} />
          <Route path="/account" element={<Account />} />
          <Route path="/become-merchant" element={<Become />} />
          <Route path="/merchant/*" element={<Merchant />} />
          <Route path="/admin/*" element={<Admin />} />
          <Route path="/legal/:page" element={<Legal />} />
          <Route path="*" element={<p className="card">{t('Page introuvable')}</p>} />
        </Routes>
      </main>
      <footer className="mx-auto flex max-w-7xl flex-wrap gap-4 px-4 py-8 text-xs text-ink/60">
        <Link to="/become-merchant">{t('Devenir marchand')}</Link><Link to="/legal/terms">{t('Conditions d’utilisation')}</Link>
        <Link to="/legal/privacy">{t('Confidentialité')}</Link><Link to="/legal/merchants">{t('Conditions marchands')}</Link><Link to="/legal/refunds">{t('Livraison et remboursement')}</Link>
      </footer>
      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-sand bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
        {links.map(([to, label, icon]) => <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `flex flex-col items-center py-2 text-[11px] font-bold ${isActive ? 'text-leaf' : 'text-ink/60'}`}><span className="text-lg">{icon}</span>{t(label)}</NavLink>)}
      </nav>
    </div>
  );
}
createRoot(document.getElementById('root')!).render(<BrowserRouter><SessionProvider><Gate><Layout /></Gate></SessionProvider></BrowserRouter>);
