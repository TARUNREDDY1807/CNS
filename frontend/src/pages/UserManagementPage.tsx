import React, { useEffect, useState } from 'react';
import { Users, UserPlus, RefreshCw } from 'lucide-react';
import api from '../services/api';
import { User, UserRole } from '../types';

export const UserManagementPage: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    username: '',
    email: '',
    password: '',
    full_name: '',
    role: 'ANALYST' as UserRole
  });
  const [creating, setCreating] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await api.get('/users');
      setUsers(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setMessage(null);
    try {
      await api.post('/users', form);
      setMessage(`User ${form.username} created successfully.`);
      setForm({ username: '', email: '', password: '', full_name: '', role: 'ANALYST' });
      fetchUsers();
    } catch (err: any) {
      setMessage(`Failed to create user: ${err.response?.data?.detail || 'Error'}`);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6 font-mono text-xs">
      {/* Header */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 font-sans">
        <h1 className="text-lg font-bold text-white flex items-center space-x-2">
          <Users className="w-5 h-5 text-blue-400" />
          <span>User Management & Role-Based Access Control</span>
        </h1>
        <p className="text-xs text-slate-400 mt-0.5 font-mono">
          Manage system operators, assign ADMIN / ANALYST / VIEWER roles with password hashing
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Create User Form */}
        <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
          <h2 className="text-xs font-bold text-white uppercase tracking-wider flex items-center space-x-2">
            <UserPlus className="w-4 h-4 text-cyan-400" />
            <span>Create Operator</span>
          </h2>
          <form onSubmit={handleCreate} className="space-y-3">
            <div>
              <label className="block text-slate-400 text-[10px] uppercase mb-1">Username</label>
              <input
                type="text"
                required
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                className="w-full p-2 bg-slate-950 border border-slate-800 rounded text-slate-200"
              />
            </div>
            <div>
              <label className="block text-slate-400 text-[10px] uppercase mb-1">Email</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full p-2 bg-slate-950 border border-slate-800 rounded text-slate-200"
              />
            </div>
            <div>
              <label className="block text-slate-400 text-[10px] uppercase mb-1">Full Name</label>
              <input
                type="text"
                required
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className="w-full p-2 bg-slate-950 border border-slate-800 rounded text-slate-200"
              />
            </div>
            <div>
              <label className="block text-slate-400 text-[10px] uppercase mb-1">Passphrase</label>
              <input
                type="password"
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full p-2 bg-slate-950 border border-slate-800 rounded text-slate-200"
              />
            </div>
            <div>
              <label className="block text-slate-400 text-[10px] uppercase mb-1">Role</label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value as UserRole })}
                className="w-full p-2 bg-slate-950 border border-slate-800 rounded text-slate-200"
              >
                <option value="ADMIN">ADMIN</option>
                <option value="ANALYST">ANALYST</option>
                <option value="VIEWER">VIEWER</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={creating}
              className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white rounded font-semibold transition-colors disabled:opacity-50"
            >
              {creating ? 'Creating User...' : 'Register User'}
            </button>
          </form>
          {message && <p className="text-cyan-400 text-[11px] mt-2">{message}</p>}
        </div>

        {/* Users Table */}
        <div className="lg:col-span-2 bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-slate-800 flex justify-between items-center">
            <span className="font-bold text-white">Registered Operators ({users.length})</span>
            <button onClick={fetchUsers} className="text-slate-400 hover:text-white">
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/60 text-slate-400 uppercase text-[10px]">
                  <th className="py-2.5 px-4">Username</th>
                  <th className="py-2.5 px-4">Full Name</th>
                  <th className="py-2.5 px-4">Email</th>
                  <th className="py-2.5 px-4">Role</th>
                  <th className="py-2.5 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/40">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-800/30">
                    <td className="py-2 px-4 text-cyan-400 font-semibold">{u.username}</td>
                    <td className="py-2 px-4 text-slate-200">{u.full_name}</td>
                    <td className="py-2 px-4 text-slate-400">{u.email}</td>
                    <td className="py-2 px-4">
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-[10px] font-bold text-blue-400">
                        {u.role}
                      </span>
                    </td>
                    <td className="py-2 px-4 text-emerald-400">ACTIVE</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
