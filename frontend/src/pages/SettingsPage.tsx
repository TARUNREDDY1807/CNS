import React, { useEffect, useState } from 'react';
import { Settings, Shield, CheckCircle, RefreshCw } from 'lucide-react';
import api from '../services/api';
import { SecurityPolicy } from '../types';
import { useAuth } from '../context/AuthContext';

export const SettingsPage: React.FC = () => {
  const { isAdmin } = useAuth();
  const [policies, setPolicies] = useState<SecurityPolicy[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<number | null>(null);

  const fetchPolicies = async () => {
    setLoading(true);
    try {
      const res = await api.get('/policies');
      setPolicies(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPolicies();
  }, []);

  const handleToggle = async (policy: SecurityPolicy, field: keyof SecurityPolicy) => {
    if (!isAdmin) return;
    setSavingId(policy.id);
    try {
      const updatedValue = !policy[field];
      const res = await api.patch(`/policies/${policy.id}`, {
        [field]: updatedValue
      });
      setPolicies(policies.map(p => p.id === policy.id ? res.data : p));
    } catch (err) {
      console.error(err);
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-6 font-mono text-xs">
      {/* Header */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 font-sans">
        <h1 className="text-lg font-bold text-white flex items-center space-x-2">
          <Settings className="w-5 h-5 text-blue-400" />
          <span>Adaptive Security Policies Configuration</span>
        </h1>
        <p className="text-xs text-slate-400 mt-0.5 font-mono">
          Configure risk-based authorization workflows across LOW, MODERATE, HIGH, and CRITICAL postures
        </p>
      </div>

      {/* Policies Grid */}
      <div className="space-y-4">
        {policies.map((p) => (
          <div key={p.id} className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <div>
                <span className="font-bold text-white text-sm">{p.name}</span>
                <span className="ml-2 px-2 py-0.5 rounded bg-slate-800 text-cyan-400 font-bold text-[10px]">
                  {p.risk_category}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">{p.description}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <label className="flex items-center space-x-2 text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={p.require_admin_approval}
                  disabled={!isAdmin || savingId === p.id}
                  onChange={() => handleToggle(p, 'require_admin_approval')}
                  className="rounded bg-slate-950 border-slate-700 text-blue-500 focus:ring-0"
                />
                <span>Require Admin Approval</span>
              </label>

              <label className="flex items-center space-x-2 text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={p.restrict_file_access}
                  disabled={!isAdmin || savingId === p.id}
                  onChange={() => handleToggle(p, 'restrict_file_access')}
                  className="rounded bg-slate-950 border-slate-700 text-orange-500 focus:ring-0"
                />
                <span>Restrict File Access</span>
              </label>

              <label className="flex items-center space-x-2 text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={p.block_operations}
                  disabled={!isAdmin || savingId === p.id}
                  onChange={() => handleToggle(p, 'block_operations')}
                  className="rounded bg-slate-950 border-slate-700 text-red-500 focus:ring-0"
                />
                <span>Block Operations (Lockdown)</span>
              </label>

              <label className="flex items-center space-x-2 text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={p.generate_critical_alert}
                  disabled={!isAdmin || savingId === p.id}
                  onChange={() => handleToggle(p, 'generate_critical_alert')}
                  className="rounded bg-slate-950 border-slate-700 text-purple-500 focus:ring-0"
                />
                <span>Broadcast Alert</span>
              </label>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
