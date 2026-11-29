import React, { useState, useEffect } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import ReminderNotifier from './ReminderNotifier';
import Logo from '../Logo';
import { ROLE_LABELS } from '../../utils/helpers';

const NAV_ITEMS = [
  { to: '/admin', icon: '📊', label: 'Dashboard', roles: ['owner', 'manager'], exact: true },
  { to: '/admin/renewal-desk', icon: '🖥️', label: 'My Desk', roles: ['renewal_employee', 'owner', 'manager'] },
  { to: '/admin/renewals',    icon: '🔁', label: 'Renewals',   roles: ['owner', 'manager', 'renewal_employee'] },
  { to: '/admin/groups', icon: '🏠', label: 'Groups', roles: ['owner', 'manager', 'collection_employee'] },
  { to: '/admin/customers', icon: '👥', label: 'Customers', roles: ['owner', 'manager', 'collection_employee', 'claim_employee'] },
  { to: '/admin/departments', icon: '🗂️', label: 'Departments', roles: ['owner', 'manager'] },
  { to: '/admin/docs', icon: '📂', label: 'Documents', roles: ['owner', 'manager', 'collection_employee', 'claim_employee'] },
  { to: '/admin/commission',  icon: '💵', label: 'Commission', roles: ['owner', 'manager'] },
  { to: '/admin/claims', icon: '🏥', label: 'Claims', roles: ['owner', 'manager', 'claim_employee'] },
  { to: '/admin/collections', icon: '💰', label: 'Collections', roles: ['owner', 'manager', 'collection_employee'] },
  { to: '/admin/leads', icon: '🎯', label: 'Leads', roles: ['owner', 'manager', 'renewal_employee'] },
  { to: '/admin/cross-sell', icon: '📈', label: 'Cross-Sell', roles: ['owner', 'manager'] },
  { to: '/admin/contacts', icon: '📬', label: 'Enquiries', roles: ['owner', 'manager'] },
  { to: '/admin/import', icon: '📥', label: 'Excel Import', roles: ['owner', 'manager'] },
  { to: '/admin/duplicates', icon: '🧬', label: 'Duplicates', roles: ['owner', 'manager', 'renewal_employee'] },
  { to: '/admin/insurers', icon: '🏛️', label: 'Insurers', roles: ['owner', 'manager'] },
  { to: '/admin/staff', icon: '👤', label: 'Staff', roles: ['owner'] },
  { to: '/admin/audit', icon: '🔍', label: 'Audit Log', roles: ['owner', 'manager'] },
];


export default function AdminLayout() {
  const { user, logout, hasRole } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen]       = useState(false);
  const [pendingEscCount, setPendingEscCount] = useState(0);

  useEffect(() => {
    if (!user || !['owner', 'manager'].includes(user.role)) return;
    api.get('/escalations/count').then(r => setPendingEscCount(r.data.count || 0)).catch(() => {});
    const timer = setInterval(() => {
      api.get('/escalations/count').then(r => setPendingEscCount(r.data.count || 0)).catch(() => {});
    }, 60000);
    return () => clearInterval(timer);
  }, [user]);

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out successfully');
    navigate('/admin/login');
  };

  const visibleItems = NAV_ITEMS.filter(item => item.roles.some(r => user?.role === r));

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="p-5 border-b border-gray-100">
        <Logo size={36} subtitle="Staff Portal" />
      </div>

      {/* User Info */}
      <div className="p-4 border-b border-gray-100 bg-brand-50">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-brand-700 rounded-full flex items-center justify-center text-white font-bold text-sm">
            {user?.name?.[0] || 'A'}
          </div>
          <div>
            <div className="font-semibold text-sm text-brand-800 truncate max-w-[140px]">{user?.name}</div>
            <div className="text-xs text-brand-600">{ROLE_LABELS[user?.role]}</div>
          </div>
        </div>
      </div>

      {/* Nav Links */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {visibleItems.map(item => (
          <NavLink key={item.to} to={item.to} end={item.exact}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <span className="text-lg">{item.icon}</span>
            <span className="font-medium text-sm flex-1">{item.label}</span>
            {item.to === '/admin/renewal-desk' && pendingEscCount > 0 && ['owner','manager'].includes(user?.role) && (
              <span className="ml-auto bg-red-500 text-white text-[10px] font-black px-1.5 py-0.5 rounded-full min-w-[18px] text-center">
                {pendingEscCount}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Bottom Actions */}
      <div className="p-3 border-t border-gray-100 space-y-1">
        <a href="/" target="_blank" rel="noopener noreferrer"
          className="sidebar-link text-sm">
          <span>🌐</span><span className="font-medium text-sm">View Website</span>
        </a>
        <button onClick={handleLogout}
          className="sidebar-link text-red-600 hover:bg-red-50 hover:text-red-700 w-full text-left">
          <span>🚪</span><span className="font-medium text-sm">Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-gray-50 font-body">
      <ReminderNotifier />
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-56 bg-white border-r border-gray-200 shadow-sm flex-shrink-0">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <>
          <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
          <aside className="fixed left-0 top-0 bottom-0 w-64 bg-white z-50 shadow-xl lg:hidden flex flex-col">
            <SidebarContent />
          </aside>
        </>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Bar */}
        <header className="bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between flex-shrink-0 shadow-sm">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-2 rounded-lg hover:bg-gray-100 text-gray-600">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>
            </button>
            <div className="hidden sm:block">
              <h1 className="font-heading font-semibold text-gray-800 text-base">
                {NAV_ITEMS.find(n => location.pathname === n.to || (!n.exact && location.pathname.startsWith(n.to + '/')))?.label || 'Dashboard'}
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-2 bg-brand-50 rounded-lg px-3 py-1.5">
              <div className="w-6 h-6 bg-brand-700 rounded-full flex items-center justify-center text-white font-bold text-xs">{user?.name?.[0]}</div>
              <span className="text-sm font-medium text-brand-700">{user?.name?.split(' ')[0]}</span>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
