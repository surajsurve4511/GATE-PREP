import React, { useState } from 'react';
import { BrainCircuit, AlertCircle, Loader2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export default function AuthPages() {
  const [isLogin, setIsLogin] = useState(true);
  const [hasInvite, setHasInvite] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const { login, register, redeemInvite } = useAuth();
  
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    code: ''
  });

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        await login(formData.email, formData.password);
      } else {
        if (formData.password !== formData.confirmPassword) {
          throw new Error("Passwords don't match");
        }
        if (hasInvite) {
          await redeemInvite(formData.email, formData.password, formData.name, formData.code);
        } else {
          await register(formData.email, formData.password, formData.name);
        }
      }
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 font-sans text-slate-200">
      <div className="mb-8 text-center flex flex-col items-center">
        <div className="w-16 h-16 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center mb-4">
          <BrainCircuit size={32} className="text-blue-500" />
        </div>
        <h1 className="text-3xl font-bold text-white tracking-tight">⚡ GATE Nexus</h1>
        <p className="text-slate-400 mt-2">AI Study Suite</p>
      </div>

      <div className="w-full max-w-md bg-slate-900 border border-slate-700/50 rounded-2xl shadow-2xl p-8">
        <div className="flex gap-4 mb-8">
          <button
            onClick={() => { setIsLogin(true); setError(''); }}
            className={`flex-1 pb-3 text-sm font-semibold transition-colors border-b-2 ${
              isLogin ? 'border-blue-500 text-blue-400' : 'border-transparent text-slate-500 hover:text-slate-400'
            }`}
          >
            Sign In
          </button>
          <button
            onClick={() => { setIsLogin(false); setError(''); }}
            className={`flex-1 pb-3 text-sm font-semibold transition-colors border-b-2 ${
              !isLogin ? 'border-blue-500 text-blue-400' : 'border-transparent text-slate-500 hover:text-slate-400'
            }`}
          >
            Create Account
          </button>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-lg bg-red-500/10 border border-red-500/20 flex items-start gap-3">
            <AlertCircle size={18} className="text-red-400 shrink-0 mt-0.5" />
            <p className="text-sm text-red-400">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isLogin && (
            <div>
              <label className="block text-sm font-medium text-slate-400 mb-1">Full Name</label>
              <input
                type="text" name="name" required
                value={formData.name} onChange={handleChange}
                className="w-full bg-slate-800 border border-slate-600 text-white placeholder-slate-500 rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                placeholder="Suraj"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-400 mb-1">Email Address</label>
            <input
              type="email" name="email" required
              value={formData.email} onChange={handleChange}
              className="w-full bg-slate-800 border border-slate-600 text-white placeholder-slate-500 rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-400 mb-1">Password</label>
            <input
              type="password" name="password" required minLength={6}
              value={formData.password} onChange={handleChange}
              className="w-full bg-slate-800 border border-slate-600 text-white placeholder-slate-500 rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
              placeholder="••••••••"
            />
          </div>

          {!isLogin && (
            <div>
              <label className="block text-sm font-medium text-slate-400 mb-1">Confirm Password</label>
              <input
                type="password" name="confirmPassword" required minLength={6}
                value={formData.confirmPassword} onChange={handleChange}
                className="w-full bg-slate-800 border border-slate-600 text-white placeholder-slate-500 rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                placeholder="••••••••"
              />
            </div>
          )}

          {!isLogin && (
            <div className="pt-2">
              <label className="flex items-center gap-2 cursor-pointer mb-3">
                <input
                  type="checkbox"
                  checked={hasInvite}
                  onChange={(e) => setHasInvite(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-600 text-blue-500 focus:ring-blue-500/20 bg-slate-800"
                />
                <span className="text-sm text-slate-400">I have an invite code</span>
              </label>

              {hasInvite && (
                <div className="animate-in slide-in-from-top-2 fade-in duration-200">
                  <label className="block text-sm font-medium text-slate-400 mb-1">Invite Code</label>
                  <input
                    type="text" name="code" required={hasInvite}
                    value={formData.code} onChange={handleChange}
                    className="w-full bg-slate-800 border border-slate-600 text-white placeholder-slate-500 rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-mono"
                    placeholder="XXXX-XXXX"
                  />
                </div>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-6 bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 text-white font-semibold rounded-lg px-4 py-3 transition-all disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading && <Loader2 size={18} className="animate-spin" />}
            {isLogin ? 'Sign In' : (hasInvite ? 'Redeem & Join' : 'Create Account')}
          </button>

          {isLogin && (
            <div className="pt-4 mt-4 border-t border-slate-800">
              <div className="text-xs text-slate-400 font-medium mb-2 flex items-center justify-between">
                <span>Demo Accounts (1-Click Fill):</span>
                <span className="text-slate-500 font-mono text-[11px]">pwd: gate1234</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, email: 'student@gatenexus.com', password: 'gate1234' }))}
                  className="px-2 py-1.5 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 text-blue-400 text-xs font-semibold transition-colors text-center"
                >
                  🎓 Student
                </button>
                <button
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, email: 'mentor@gatenexus.com', password: 'gate1234' }))}
                  className="px-2 py-1.5 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/20 text-indigo-400 text-xs font-semibold transition-colors text-center"
                >
                  👨‍🏫 Mentor
                </button>
                <button
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, email: 'parent@gatenexus.com', password: 'gate1234' }))}
                  className="px-2 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 text-emerald-400 text-xs font-semibold transition-colors text-center"
                >
                  🛡️ Parent
                </button>
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
