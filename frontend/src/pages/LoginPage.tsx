import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, Lock, User as UserIcon, AlertCircle, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('Admin@12345');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      // Send as JSON payload supported by the updated backend auth endpoint
      const res = await api.post('/auth/login', {
        username: username.trim(),
        password: password.trim()
      });
      login(res.data.access_token, res.data.user);
      navigate('/');
    } catch (err: any) {
      if (!err.response) {
        setError('Cannot connect to CipherShield backend API. Ensure the backend is running on http://127.0.0.1:8000');
      } else if (typeof err.response?.data?.detail === 'string') {
        setError(err.response.data.detail);
      } else if (Array.isArray(err.response?.data?.detail)) {
        setError(err.response.data.detail.map((d: any) => d.msg).join(', '));
      } else {
        setError('Authentication failed. Please verify credentials (Default: admin / Admin@12345).');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070A12] flex items-center justify-center p-4 relative overflow-hidden font-sans">
      {/* Ambient background glows */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none"></div>

      <div className="w-full max-w-md relative z-10">
        <div className="bg-[#0F172A]/90 backdrop-blur-xl border border-slate-800 rounded-2xl p-8 shadow-2xl">
          {/* Logo & Header */}
          <div className="text-center mb-8">
            <div className="inline-flex p-3 rounded-2xl bg-blue-500/10 border border-blue-500/30 text-blue-400 mb-4 shadow-[0_0_20px_-3px_rgba(59,130,246,0.3)]">
              <Shield className="w-8 h-8" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight bg-gradient-to-r from-blue-400 via-cyan-300 to-indigo-400 bg-clip-text text-transparent">
              CipherShield AI
            </h1>
            <p className="text-xs text-slate-400 mt-1 font-mono tracking-wide">
              CYBER DEFENSE SOC & ADAPTIVE ENCRYPTION
            </p>
          </div>

          {error && (
            <div className="mb-6 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-mono text-slate-300 uppercase tracking-wider mb-1.5">
                Operator Username
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                  <UserIcon className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  placeholder="admin"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-900/80 border border-slate-700/80 rounded-lg text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 font-mono transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-mono text-slate-300 uppercase tracking-wider mb-1.5">
                Passphrase
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-900/80 border border-slate-700/80 rounded-lg text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 font-mono transition-colors"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3 px-4 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white font-medium text-sm flex items-center justify-center space-x-2 transition-all shadow-[0_0_20px_-3px_rgba(59,130,246,0.4)] disabled:opacity-50"
            >
              <span>{loading ? 'Authenticating...' : 'Authorize Access'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Quick Demo Credentials */}
          <div className="mt-8 pt-6 border-t border-slate-800 text-center">
            <p className="text-[11px] text-slate-500 mb-2 font-mono">SELECT DEMO CREDENTIALS</p>
            <div className="grid grid-cols-3 gap-2 text-[10px] font-mono">
              <button
                type="button"
                onClick={() => { setUsername('admin'); setPassword('Admin@12345'); setError(null); }}
                className={`p-1.5 rounded border transition-colors ${
                  username === 'admin' ? 'bg-blue-600/20 border-blue-500 text-blue-400 font-bold' : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                ADMIN
              </button>
              <button
                type="button"
                onClick={() => { setUsername('analyst'); setPassword('Analyst@12345'); setError(null); }}
                className={`p-1.5 rounded border transition-colors ${
                  username === 'analyst' ? 'bg-cyan-600/20 border-cyan-500 text-cyan-400 font-bold' : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                ANALYST
              </button>
              <button
                type="button"
                onClick={() => { setUsername('viewer'); setPassword('Viewer@12345'); setError(null); }}
                className={`p-1.5 rounded border transition-colors ${
                  username === 'viewer' ? 'bg-purple-600/20 border-purple-500 text-purple-400 font-bold' : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                VIEWER
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
