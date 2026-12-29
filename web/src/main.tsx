import '@fontsource-variable/manrope';
import '@fontsource-variable/fraunces';
import './styles.css';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { SessionProvider, useSession } from './api.tsx';
import { lang, setLang, t } from './i18n.ts';
import { Browse, Home, Markets, Product, Stores, Store } from './pages/market.tsx';
import { Account, Cart, Favorites, Legal, Orders } from './pages/customer.tsx';
import { Become, Merchant } from './pages/merchant.tsx';
import { Admin } from './pages/admin.tsx';

function Layout() {
  const { me, login } = useSession();
  const { pathname } = useLocation();
  useEffect(() => { scrollTo(0, 0); }, [pathname]);
  const staff = me?.roles.some(r => r !== 'merchant');
  const links = [['/', 'Accueil', '🏠'], ['/markets', 'Marchés', '🧭'], ['/stores', 'Boutiques', '🏪'], ['/cart', 'Panier', '🛒'], ['/account', 'Mon compte', '👤']];
  return (
    <div className="min-h-screen pb-20 md:pb-0">
      <header className="sticky top-0 z-40 bg-ink text-cream">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3">
          <Link to="/" className="flex items-center gap-2 font-display text-xl font-bold"><img src="/logo.svg" alt="" className="size-9 rounded-xl ring-1 ring-cream/20" />Agora Mundo</Link>
          <nav className="ml-4 hidden gap-5 text-sm font-semibold md:flex">
            {[...links.slice(1, 3), ['/favorites', 'Favoris'], ['/orders', 'Mes commandes'], ['/cart', 'Panier']].map(([to, label]) =>
              <NavLink key={to} to={to} className={({ isActive }) => isActive ? 'text-coral' : 'hover:text-coral'}>{t(label)}</NavLink>)}
          </nav>
          <div className="ml-auto flex items-center gap-2 text-xs font-bold">
            <button onClick={() => setLang(lang === 'fr' ? 'en' : 'fr')} className="rounded-full px-2 py-1 ring-1 ring-cream/30">{lang === 'fr' ? 'EN' : 'FR'}</button>
            {me?.store && <Link to="/merchant" className="rounded-full bg-cream px-3 py-1.5 text-ink">{t('Ma boutique')}</Link>}
            {staff && <Link to="/admin" className="rounded-full px-3 py-1.5 ring-1 ring-cream/30">Admin</Link>}
            {me ? <Link to="/account" className="hidden sm:block">@{me.username}{me.unread > 0 && <span className="ml-1 rounded-full bg-coral px-1.5">{me.unread}</span>}</Link>
              : <button onClick={login} className="rounded-full bg-coral px-3 py-1.5">{t('Se connecter')}</button>}
          </div>
        </div>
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
        {links.map(([to, label, icon]) => <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `flex flex-col items-center py-2 text-[11px] font-bold ${isActive ? 'text-coral' : 'text-ink/60'}`}><span className="text-lg">{icon}</span>{t(label)}</NavLink>)}
      </nav>
    </div>
  );
}
createRoot(document.getElementById('root')!).render(<BrowserRouter><SessionProvider><Layout /></SessionProvider></BrowserRouter>);
