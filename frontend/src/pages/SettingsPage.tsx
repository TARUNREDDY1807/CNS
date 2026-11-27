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
      <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-sm font-sans">
        <h1 className="text-lg font-bold text-slate-900 flex items-center space-x-2">
          <Settings className="w-5 h-5 text-blue-600" />
          <span>Adaptive Security Policies Configuration</span>
        </h1>
        <p className="text-xs text-slate-500 mt-0.5 font-mono">
          Configure risk-based authorization workflows across LOW, MODERATE, HIGH, and CRITICAL postures
        </p>
      </div>

      {/* Policies Grid */}
      <div className="space-y-4">
        {policies.map((p) => (
          <div key={p.id} className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div>
                <span className="font-bold text-slate-900 text-sm">{p.name}</span>
                <span className={`ml-2 px-2.5 py-0.5 rounded-full font-bold text-[10px] ${
                  p.risk_category === 'CRITICAL' ? 'bg-red-50 text-red-700 border border-red-200' :
                  p.risk_category === 'HIGH' ? 'bg-orange-50 text-orange-700 border border-orange-200' :
                  p.risk_category === 'MODERATE' ? 'bg-yellow-50 text-yellow-700 border border-yellow-200' :
                  'bg-emerald-50 text-emerald-700 border border-emerald-200'
                }`}>
                  {p.risk_category}
                </span>
              </div>
              <p className="text-[11px] text-slate-500">{p.description}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <label className="flex items-center space-x-2 text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={p.require_admin_approval}
                  disabled={!isAdmin || savingId === p.id}
                  onChange={() => handleToggle(p, 'require_admin_approval')}
                  className="rounded bg-white border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span>Require Admin Approval</span>
              </label>

              <label className="flex items-center space-x-2 text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={p.restrict_file_access}
                  disabled={!isAdmin || savingId === p.id}
                  onChange={() => handleToggle(p, 'restrict_file_access')}
                  className="rounded bg-white border-slate-300 text-orange-600 focus:ring-orange-500"
                />
                <span>Restrict File Access</span>
              </label>

              <label className="flex items-center space-x-2 text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={p.block_operations}
                  disabled={!isAdmin || savingId === p.id}
                  onChange={() => handleToggle(p, 'block_operations')}
                  className="rounded bg-white border-slate-300 text-red-600 focus:ring-red-500"
                />
                <span>Block Operations (Lockdown)</span>
              </label>

              <label className="flex items-center space-x-2 text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={p.generate_critical_alert}
                  disabled={!isAdmin || savingId === p.id}
                  onChange={() => handleToggle(p, 'generate_critical_alert')}
                  className="rounded bg-white border-slate-300 text-purple-600 focus:ring-purple-500"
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
