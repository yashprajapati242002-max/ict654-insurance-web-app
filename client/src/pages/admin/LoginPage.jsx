import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { LogoMark } from '../../components/Logo';

export default function LoginPage() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(form.email, form.password);
      toast.success(`Welcome back, ${user.name.split(' ')[0]}!`);
      navigate('/admin');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed. Check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-700 via-brand-800 to-brand-900 flex items-center justify-center p-4">
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-20 left-10 w-72 h-72 bg-sky-400 rounded-full blur-3xl"></div>
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-blue-400 rounded-full blur-3xl"></div>
      </div>
      <div className="relative w-full max-w-md">
        {/* Card */}
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          {/* Logo */}
          <div className="text-center mb-8">
            <LogoMark size={64} className="mx-auto mb-4 shadow-lg rounded-2xl" />
            <h1 className="font-heading font-bold text-2xl text-brand-800">Policy<span className="text-[#3b9bd5]">Nest</span></h1>
            <p className="text-gray-500 text-sm mt-1">Staff Portal — Sign In</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">Email Address</label>
              <input type="email" className="input-field" placeholder="your@email.com" value={form.email}
                onChange={e => setForm({...form, email: e.target.value})} required autoFocus />
            </div>
            <div>
              <label className="label">Password</label>
              <input type="password" className="input-field" placeholder="••••••••" value={form.password}
                onChange={e => setForm({...form, password: e.target.value})} required />
            </div>
            <button type="submit" className="btn-primary w-full py-3 text-base mt-2" disabled={loading}>
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Signing in...
                </span>
              ) : 'Sign In →'}
            </button>
          </form>

          {/* Demo logins are shown on local copies only, never on the live site */}
          {import.meta.env.DEV && (
          <div className="mt-6 p-4 bg-brand-50 rounded-xl text-xs text-gray-500 space-y-1">
            <p className="font-semibold text-brand-700">Demo logins (fake data only):</p>
            <p>Owner: admin@policynest.test / ChangeMe!2026</p>
            <p>Manager: yash@policynest.test / Staff!2026</p>
            <p>Renewal staff: mohammed@ or abdulsami@policynest.test / Staff!2026</p>
          </div>
          )}
        </div>

        <p className="text-center text-white/60 text-sm mt-6">
          PolicyNest Staff Portal · Secure Access
        </p>
      </div>
    </div>
  );
}
