import React, { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { Shield, ArrowLeft, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const AuthPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [isRegister, setIsRegister] = useState(searchParams.get('mode') === 'register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'supplier' | 'driver'>('supplier');
  const [organization, setOrganization] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');

  const { login, register, loading } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      if (isRegister) {
        await register({ name, email, password, role, organization, phone });
      } else {
        await login(email, password);
      }
      navigate('/app/command-center');
    } catch (err: any) {
      setError(
        err?.response?.data?.error?.message ||
          err?.message ||
          'Authentication failed. Please verify your credentials.'
      );
    }
  };

  const quickFill = (demoEmail: string, demoPass: string) => {
    setIsRegister(false);
    setEmail(demoEmail);
    setPassword(demoPass);
    setError('');
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#060B14] px-4 py-12">
      <div className="mx-auto w-full max-w-md">
        <Link to="/" className="mb-6 inline-flex items-center gap-2 text-xs text-slate-400 hover:text-cyan-300">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to RescueSync AI
        </Link>

        <div className="glass-panel rounded-2xl p-7 shadow-2xl">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 text-slate-950">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white">
                {isRegister ? 'Partner Registration' : 'EOC Command Sign In'}
              </h1>
              <p className="text-xs text-slate-400">
                {isRegister
                  ? 'Register as a verified Supplier or Delivery Driver'
                  : 'Authorized access to RescueSync AI Operations'}
              </p>
            </div>
          </div>

          {error && (
            <div className="mt-4 flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {isRegister && (
              <>
                <div>
                  <label className="block text-xs font-medium text-slate-300">Full Name</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
                    placeholder="e.g., Relief Logistics Pvt Ltd"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-300">Partner Role</label>
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value as 'supplier' | 'driver')}
                      className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
                    >
                      <option value="supplier">Supplier</option>
                      <option value="driver">Driver / Delivery</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300">Phone</label>
                    <input
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
                      placeholder="+91-98490..."
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300">Organization</label>
                  <input
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
                    placeholder="Organization or Fleet Unit"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-300">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
                placeholder="coordinator@rescuesync.ai"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 py-2.5 text-sm font-bold text-slate-950 hover:opacity-95 disabled:opacity-50"
            >
              {loading ? 'Authenticating...' : isRegister ? 'Create Partner Account' : 'Sign In to Command Center'}
            </button>
          </form>

          <div className="mt-4 text-center text-xs text-slate-400">
            {isRegister ? (
              <>
                Already registered?{' '}
                <button onClick={() => setIsRegister(false)} className="font-semibold text-cyan-400 hover:underline">
                  Sign in
                </button>
              </>
            ) : (
              <>
                New Supplier or Driver?{' '}
                <button onClick={() => setIsRegister(true)} className="font-semibold text-cyan-400 hover:underline">
                  Register here
                </button>
              </>
            )}
          </div>

          {!isRegister && (
            <div className="mt-6 border-t border-slate-800 pt-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Seeded Demo Accounts (Academic Demo)
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => quickFill('chiralamounikachowdary24@gmail.com', 'Mounika@1234')}
                  className="col-span-2 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1.5 text-left text-[11px] hover:border-cyan-400"
                >
                  <div className="font-semibold text-cyan-300">Mounika (Super Admin)</div>
                  <div className="text-slate-300">chiralamounikachowdary24@gmail.com</div>
                </button>
                <button
                  type="button"
                  onClick={() => quickFill('coordinator@rescuesync.ai', 'Coord@1234')}
                  className="rounded-lg border border-slate-700 bg-slate-900/80 px-2.5 py-1.5 text-left text-[11px] hover:border-cyan-500/50"
                >
                  <div className="font-semibold text-cyan-300">Coordinator</div>
                  <div className="text-slate-400">EOC Commander</div>
                </button>
                <button
                  type="button"
                  onClick={() => quickFill('admin@rescuesync.ai', 'Admin@1234')}
                  className="rounded-lg border border-slate-700 bg-slate-900/80 px-2.5 py-1.5 text-left text-[11px] hover:border-cyan-500/50"
                >
                  <div className="font-semibold text-purple-300">Super Admin</div>
                  <div className="text-slate-400">System Control</div>
                </button>
                <button
                  type="button"
                  onClick={() => quickFill('supplier1@rescuesync.ai', 'Supply@1234')}
                  className="rounded-lg border border-slate-700 bg-slate-900/80 px-2.5 py-1.5 text-left text-[11px] hover:border-cyan-500/50"
                >
                  <div className="font-semibold text-emerald-300">Supplier</div>
                  <div className="text-slate-400">Deccan Relief</div>
                </button>
                <button
                  type="button"
                  onClick={() => quickFill('driver1@rescuesync.ai', 'Driver@1234')}
                  className="rounded-lg border border-slate-700 bg-slate-900/80 px-2.5 py-1.5 text-left text-[11px] hover:border-cyan-500/50"
                >
                  <div className="font-semibold text-amber-300">Driver</div>
                  <div className="text-slate-400">RapidFleet Unit 1</div>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
