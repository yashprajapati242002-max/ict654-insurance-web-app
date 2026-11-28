import { NavLink, Outlet } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '../auth/AuthContext';

const NAV = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/renewals', label: 'Renewals' },
  { to: '/leads', label: 'Leads' },
  { to: '/customers', label: 'Customers' },
  { to: '/duplicates', label: 'Possible duplicates' },
  { to: '/policies', label: 'Policies' },
  { to: '/insurers', label: 'Insurers & products' },
  { to: '/import', label: 'Import Excel', admin: true },
  { to: '/users', label: 'Staff accounts', admin: true },
  { to: '/audit', label: 'Audit log', admin: true },
];

export default function Layout() {
  const { user, logout, isAdmin } = useAuth();
  const [open, setOpen] = useState(false);
  const links = NAV.filter((n) => !n.admin || isAdmin);

  return (
    <div className="min-h-screen md:flex">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2">Skip to content</a>
      <header className="flex items-center justify-between bg-brand-900 px-4 py-3 text-white md:hidden">
        <span className="font-semibold">PolicyNest</span>
        <button type="button" className="rounded px-2 py-1 ring-1 ring-white/30" aria-expanded={open} aria-controls="sidebar" onClick={() => setOpen((o) => !o)}>Menu</button>
      </header>
      <aside id="sidebar" className={`${open ? 'block' : 'hidden'} w-full shrink-0 bg-brand-900 text-brand-50 md:block md:min-h-screen md:w-60`}>
        <div className="hidden px-5 py-5 md:block">
          <p className="text-lg font-semibold text-white">PolicyNest</p>
          <p className="text-xs text-brand-100/80">Renewals · Customers · Leads</p>
        </div>
        <nav aria-label="Main" className="px-2 pb-4">
          {links.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              onClick={() => setOpen(false)}
              className={({ isActive }) => `block rounded-md px-3 py-2 text-sm ${isActive ? 'bg-brand-700 font-medium text-white' : 'text-brand-50/90 hover:bg-brand-800'}`}
            >
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-brand-800 px-5 py-4 text-sm">
          <p className="font-medium text-white">{user?.name}</p>
          <p className="text-xs text-brand-100/80 capitalize">{user?.role}</p>
          <button type="button" onClick={logout} className="mt-2 text-xs text-brand-100 underline hover:text-white">Log out</button>
        </div>
      </aside>
      <main id="main" className="min-w-0 flex-1 p-4 md:p-8">
        <Outlet />
      </main>
    </div>
  );
}
