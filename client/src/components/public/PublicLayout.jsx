import React, { useState, useEffect } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { LogoMark } from '../Logo';

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Products', dropdown: [
    { label: 'Private Health',         to: '/products/health',    icon: '🏥' },
    { label: 'Car Insurance',          to: '/products/motor_4w',  icon: '🚗' },
    { label: 'Motorcycle Insurance',   to: '/products/motor_2w',  icon: '🏍️' },
    { label: 'Truck & Commercial',     to: '/products/gcv',       icon: '🚛' },
    { label: 'Personal Accident',      to: '/products/pa',        icon: '🛡️' },
    { label: 'Life & Trauma',          to: '/products/life',      icon: '💚' },
    { label: 'Income Protection',      to: '/products/term',      icon: '📋' },
  ]},
  { label: 'About Us', to: '/about' },
  { label: 'Contact',  to: '/contact' },
];

export default function PublicLayout() {
  const [menuOpen, setMenuOpen]       = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [scrolled, setScrolled]       = useState(false);
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => { setMenuOpen(false); setDropdownOpen(false); }, [location]);

  return (
    <div className="min-h-screen flex flex-col font-body bg-gray-50">

      {/* ── Navbar ── */}
      <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        scrolled ? 'bg-[#0d1a4f]/96 backdrop-blur-lg shadow-2xl shadow-[#0d1a4f]/40' : 'bg-transparent'
      }`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">

            {/* Logo */}
            <Link to="/" className="flex items-center gap-3 group">
              <div className="group-hover:scale-105 transition-transform duration-300">
                <LogoMark size={44} />
              </div>
              <div>
                <div className="text-white font-heading font-bold text-lg leading-tight">PolicyNest</div>
                <div className="text-[#3b9bd5] text-xs font-medium">Insurance Services</div>
              </div>
            </Link>

            {/* Desktop Nav */}
            <nav className="hidden lg:flex items-center gap-1">
              {NAV_LINKS.map(link => link.dropdown ? (
                <div key="products" className="relative">
                  <button onClick={() => setDropdownOpen(!dropdownOpen)}
                    className="text-white/80 hover:text-white px-4 py-2 rounded-lg hover:bg-white/10 transition-all flex items-center gap-1.5 font-medium text-sm">
                    {link.label}
                    <svg className={`w-4 h-4 transition-transform duration-200 ${dropdownOpen ? 'rotate-180' : ''}`}
                      fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                  {dropdownOpen && (
                    <div className="absolute top-full left-0 mt-2 w-60 bg-white rounded-2xl shadow-2xl shadow-[#0d1a4f]/20 py-2 z-50 border border-gray-100 animate-fade-in">
                      {link.dropdown.map(item => (
                        <Link key={item.to} to={item.to}
                          className="flex items-center gap-3 px-4 py-3 text-sm text-gray-700 hover:bg-[#e8f4fc] hover:text-[#1a2d70] transition-all group">
                          <span className="text-lg group-hover:scale-110 transition-transform">{item.icon}</span>
                          <span className="font-medium">{item.label}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <Link key={link.to} to={link.to}
                  className={`text-white/80 hover:text-white px-4 py-2 rounded-lg hover:bg-white/10 transition-all font-medium text-sm ${
                    location.pathname === link.to ? 'text-white bg-white/15' : ''
                  }`}>
                  {link.label}
                </Link>
              ))}

              <Link to="/contact"
                className="ml-3 bg-[#3b9bd5] hover:bg-[#2a85ba] text-white px-5 py-2.5 rounded-xl font-semibold text-sm hover:shadow-lg hover:shadow-[#3b9bd5]/40 transition-all duration-300 hover:scale-105">
                Get Free Quote →
              </Link>
            </nav>

            {/* Mobile hamburger */}
            <button onClick={() => setMenuOpen(!menuOpen)}
              className="lg:hidden text-white p-2 rounded-xl hover:bg-white/10 transition-all">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                {menuOpen
                  ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />}
              </svg>
            </button>
          </div>

          {/* Mobile Menu */}
          {menuOpen && (
            <div className="lg:hidden pb-6 border-t border-white/10 mt-2 animate-fade-in">
              <Link to="/" className="block text-white/80 hover:text-white py-3 px-2 hover:bg-white/10 rounded-xl transition-all">Home</Link>
              <div className="py-2">
                <p className="text-[#3b9bd5] font-semibold text-xs uppercase tracking-widest mb-2 px-2">Products</p>
                {NAV_LINKS[1].dropdown.map(item => (
                  <Link key={item.to} to={item.to}
                    className="flex items-center gap-2 text-white/70 py-2.5 px-3 hover:bg-white/10 rounded-xl text-sm transition-all">
                    <span>{item.icon}</span>{item.label}
                  </Link>
                ))}
              </div>
              <Link to="/about"   className="block text-white/80 hover:text-white py-3 px-2 hover:bg-white/10 rounded-xl">About Us</Link>
              <Link to="/contact" className="block text-white/80 hover:text-white py-3 px-2 hover:bg-white/10 rounded-xl">Contact</Link>
              <Link to="/contact" className="block bg-[#3b9bd5] hover:bg-[#2a85ba] text-white text-center py-3 rounded-xl font-semibold mt-3 transition-all">
                Get Free Quote →
              </Link>
            </div>
          )}
        </div>
      </header>

      {/* Page Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* ── Footer ── */}
      <footer className="bg-[#0d1a4f] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-10">

            {/* Brand col */}
            <div className="md:col-span-2">
              <div className="flex items-center gap-3 mb-5">
                <LogoMark size={44} />
                <div>
                  <div className="font-heading font-bold text-xl">PolicyNest</div>
                  <div className="text-[#3b9bd5] text-xs font-medium">Insurance Services</div>
                </div>
              </div>
              <p className="text-white/60 text-sm leading-relaxed mb-6 max-w-sm">
                Your local insurance partner. We help Australian families and small businesses compare cover from leading insurers and never miss a renewal.
              </p>
              <div className="flex gap-3">
                {[
                  { icon: '📞', href: 'tel:+61255501234' },
                  { icon: '📧', href: 'mailto:hello@policynest.example' },
                  { icon: '💬', href: 'https://wa.me/61491570156' },
                ].map((s, i) => (
                  <a key={i} href={s.href} target="_blank" rel="noopener noreferrer"
                    className="w-10 h-10 bg-white/10 hover:bg-[#3b9bd5] rounded-xl flex items-center justify-center text-lg transition-all duration-300 hover:scale-110">
                    {s.icon}
                  </a>
                ))}
              </div>
            </div>

            {/* Products */}
            <div>
              <h4 className="font-heading font-semibold text-[#3b9bd5] mb-4 uppercase tracking-wide text-sm">Our Products</h4>
              <ul className="space-y-2.5">
                {[
                  ['Private Health',    '/products/health'],
                  ['Car Insurance',     '/products/motor_4w'],
                  ['Motorcycle',        '/products/motor_2w'],
                  ['Personal Accident', '/products/pa'],
                  ['Income Protection', '/products/term'],
                  ['Life & Trauma',     '/products/life'],
                ].map(([label, to]) => (
                  <li key={to}>
                    <Link to={to} className="text-white/60 hover:text-white text-sm transition-colors hover:pl-1 duration-200 block">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Company */}
            <div>
              <h4 className="font-heading font-semibold text-[#3b9bd5] mb-4 uppercase tracking-wide text-sm">Company</h4>
              <ul className="space-y-2.5">
                {[['About Us', '/about'], ['Contact Us', '/contact'], ['Admin Login', '/admin/login']].map(([label, to]) => (
                  <li key={to}>
                    <Link to={to} className="text-white/60 hover:text-white text-sm transition-colors hover:pl-1 duration-200 block">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="mt-6 p-4 bg-white/5 rounded-xl border border-white/10">
                <p className="text-[#3b9bd5] font-semibold text-xs mb-2 uppercase tracking-wide">Partner Insurers</p>
                <p className="text-white/50 text-xs leading-relaxed">
                  Medibank Private • Bupa • HCF • nib • NRMA Insurance • AAMI • Allianz • QBE • Suncorp • Youi • TAL
                </p>
              </div>
            </div>
          </div>

          <div className="border-t border-white/10 mt-12 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-white/40 text-sm">© {new Date().getFullYear()} PolicyNest. All rights reserved.</p>
            <p className="text-white/40 text-sm">Student project for ICT654. A demonstration site, not a real insurance business.</p>
          </div>
        </div>
      </footer>

      {/* WhatsApp FAB */}
      <a href="https://wa.me/61491570156?text=Hi, I want to know more about insurance policies"
        target="_blank" rel="noopener noreferrer"
        className="fixed bottom-6 right-6 w-14 h-14 bg-green-500 hover:bg-green-600 text-white rounded-2xl shadow-2xl shadow-green-500/40 flex items-center justify-center text-2xl transition-all hover:scale-110 z-50 animate-float">
        💬
      </a>
    </div>
  );
}
