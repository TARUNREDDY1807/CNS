import React, { useEffect, useState } from 'react';
import { FileText, ShieldCheck, AlertCircle, RefreshCw, CheckCircle2, XCircle } from 'lucide-react';
import api from '../services/api';
import { AuditLog } from '../types';

export const AuditLogsPage: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [verification, setVerification] = useState<any | null>(null);
  const [verifying, setVerifying] = useState(false);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const res = await api.get('/audit/logs', { params: { limit: 100 } });
      setLogs(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyChain = async () => {
    setVerifying(true);
    try {
      const res = await api.get('/audit/verify');
      setVerification(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setVerifying(false);
    }
  };

  useEffect(() => {
    fetchLogs();
    handleVerifyChain();
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold text-slate-900 flex items-center space-x-2">
            <FileText className="w-5 h-5 text-blue-600" />
            <span>Tamper-Evident Hash-Chained Audit Logs</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Every critical action is cryptographically linked with SHA-256 prev_hash & current_hash chaining
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={handleVerifyChain}
            disabled={verifying}
            className="py-2 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-mono text-xs flex items-center space-x-2 transition-colors disabled:opacity-50 shadow-sm"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{verifying ? 'Recomputing SHA-256...' : 'Verify Cryptographic Integrity'}</span>
          </button>

          <button
            onClick={fetchLogs}
            className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg border border-slate-200"
          >
            <RefreshCw className={`w-4 h-4 text-slate-600 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Verification Status Banner */}
      {verification && (
        <div className={`p-4 rounded-xl border flex items-center space-x-3 font-mono text-xs shadow-sm ${
          verification.is_valid
            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
            : 'bg-red-50 border-red-200 text-red-800'
        }`}>
          {verification.is_valid ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          ) : (
            <XCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
          )}
          <div>
            <span className="font-bold">
              {verification.is_valid ? 'HASH-CHAIN INTEGRITY VERIFIED' : 'TAMPER DETECTION ALERT'}
            </span>
            <p className="text-[11px] text-slate-600 mt-0.5">{verification.message}</p>
          </div>
        </div>
      )}

      {/* Audit Log Table */}
      <div className="bg-white border border-slate-200 shadow-sm rounded-2xl overflow-hidden font-mono text-xs">
        <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50/50">
          <span className="font-bold text-slate-900">Chained Security Audit Records ({logs.length})</span>
          <span className="text-slate-400">Genesis Hash = 0000...0000</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 uppercase text-[10px]">
                <th className="py-3 px-4">Audit ID</th>
                <th className="py-3 px-4">Timestamp (UTC)</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Details</th>
                <th className="py-3 px-4">Previous Hash</th>
                <th className="py-3 px-4">Current Hash</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((l) => (
                <tr key={l.audit_id} className="hover:bg-slate-50">
                  <td className="py-2.5 px-4 text-blue-600 font-semibold">{l.audit_id}</td>
                  <td className="py-2.5 px-4 text-slate-500">{new Date(l.timestamp).toLocaleString()}</td>
                  <td className="py-2.5 px-4">
                    <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-800 font-bold text-[10px]">
                      {l.action}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-slate-700 max-w-xs truncate">{l.details}</td>
                  <td className="py-2.5 px-4 text-slate-400 font-mono text-[10px]">{l.prev_hash.slice(0, 12)}...</td>
                  <td className="py-2.5 px-4 text-emerald-700 font-bold font-mono text-[10px]">{l.current_hash.slice(0, 12)}...</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
