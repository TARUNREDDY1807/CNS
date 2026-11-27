import React, { useEffect, useState } from 'react';
import { Search, Filter, ShieldAlert, CheckCircle, Clock, MessageSquare, RefreshCw } from 'lucide-react';
import api from '../services/api';
import { Investigation, InvestigationStatus } from '../types';

export const InvestigationCenterPage: React.FC = () => {
  const [investigations, setInvestigations] = useState<Investigation[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [selectedInv, setSelectedInv] = useState<Investigation | null>(null);
  const [newNote, setNewNote] = useState('');
  const [updating, setUpdating] = useState(false);

  const fetchInvestigations = async () => {
    setLoading(true);
    try {
      const params: any = {};
      if (statusFilter !== 'ALL') {
        params.status = statusFilter;
      }
      const res = await api.get('/investigations', { params });
      setInvestigations(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvestigations();
  }, [statusFilter]);

  const handleUpdateStatus = async (status: InvestigationStatus) => {
    if (!selectedInv) return;
    setUpdating(true);
    try {
      const res = await api.patch(`/investigations/${selectedInv.investigation_id}`, {
        status,
        notes: newNote || undefined
      });
      setSelectedInv(res.data);
      setNewNote('');
      fetchInvestigations();
    } catch (err) {
      console.error(err);
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold text-slate-900 flex items-center space-x-2">
            <Search className="w-5 h-5 text-blue-600" />
            <span>Threat Investigation Center</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Formal incident response workflow with hash-chained audit logging for every triage status change
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="p-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono text-slate-700 outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="NEW">NEW</option>
            <option value="UNDER INVESTIGATION">UNDER INVESTIGATION</option>
            <option value="RESOLVED">RESOLVED</option>
            <option value="FALSE POSITIVE">FALSE POSITIVE</option>
          </select>

          <button
            onClick={fetchInvestigations}
            className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg border border-slate-200"
          >
            <RefreshCw className={`w-4 h-4 text-slate-600 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Investigation Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-3">
          {investigations.map((inv) => (
            <div
              key={inv.investigation_id}
              onClick={() => setSelectedInv(inv)}
              className={`p-4 rounded-xl border transition-all cursor-pointer font-mono text-xs ${
                selectedInv?.investigation_id === inv.investigation_id
                  ? 'bg-blue-50/70 border-blue-500 shadow-sm'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex justify-between items-start mb-2">
                <div>
                  <span className="text-blue-700 font-bold">{inv.investigation_id}</span>
                  <span className="text-slate-400 ml-2">({inv.event_id})</span>
                </div>
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                  inv.status === 'NEW' ? 'bg-red-50 text-red-700 border border-red-200' :
                  inv.status === 'UNDER INVESTIGATION' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                  inv.status === 'RESOLVED' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-600'
                }`}>
                  {inv.status}
                </span>
              </div>
              <h3 className="text-slate-800 font-semibold mb-1">{inv.title}</h3>
              <p className="text-[11px] text-slate-500 truncate">{inv.notes || 'No triage notes yet.'}</p>
            </div>
          ))}

          {investigations.length === 0 && (
            <div className="p-8 text-center text-slate-400 font-mono text-xs bg-white rounded-xl border border-slate-200">
              No investigations matching filter.
            </div>
          )}
        </div>

        {/* Detail & Triage Action Pane */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4 font-mono text-xs">
          <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
            Incident Response Workflow
          </h2>

          {selectedInv ? (
            <div className="space-y-4">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-1.5">
                <div><span className="text-slate-400">Incident:</span> <span className="font-semibold text-slate-800">{selectedInv.investigation_id}</span></div>
                <div><span className="text-slate-400">Event Ref:</span> <span className="font-semibold text-slate-800">{selectedInv.event_id}</span></div>
                <div><span className="text-slate-400">Severity:</span> <span className="text-orange-600 font-bold">{selectedInv.severity}</span></div>
                <div><span className="text-slate-400">Current Status:</span> <span className="text-blue-700 font-bold">{selectedInv.status}</span></div>
              </div>

              <div>
                <label className="block text-slate-600 font-semibold text-[10px] uppercase mb-1">Add Triage Note</label>
                <textarea
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder="Record findings, IP reputation, containment actions..."
                  className="w-full h-24 p-2 bg-slate-50 border border-slate-300 rounded text-slate-800 text-xs outline-none focus:bg-white focus:border-blue-500"
                />
              </div>

              <div className="space-y-1.5">
                <span className="block text-slate-600 font-semibold text-[10px] uppercase">Transition Status (Logged to Hash Chain)</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => handleUpdateStatus('UNDER INVESTIGATION')}
                    disabled={updating}
                    className="p-2 rounded bg-amber-50 text-amber-700 border border-amber-300 hover:bg-amber-100 text-[10px] font-bold transition-colors"
                  >
                    INVESTIGATE
                  </button>
                  <button
                    onClick={() => handleUpdateStatus('RESOLVED')}
                    disabled={updating}
                    className="p-2 rounded bg-emerald-50 text-emerald-700 border border-emerald-300 hover:bg-emerald-100 text-[10px] font-bold transition-colors"
                  >
                    RESOLVE
                  </button>
                  <button
                    onClick={() => handleUpdateStatus('FALSE POSITIVE')}
                    disabled={updating}
                    className="p-2 rounded bg-slate-100 text-slate-700 border border-slate-300 hover:bg-slate-200 text-[10px] font-bold col-span-2 transition-colors"
                  >
                    MARK FALSE POSITIVE
                  </button>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200">
                <span className="block text-slate-500 text-[10px] uppercase mb-1 font-semibold">Activity Log</span>
                <pre className="p-2 bg-slate-50 border border-slate-200 rounded text-[10px] text-slate-600 whitespace-pre-wrap max-h-40 overflow-y-auto">
                  {selectedInv.notes || 'No notes.'}
                </pre>
              </div>
            </div>
          ) : (
            <div className="text-slate-400 py-8 text-center">
              Select an investigation from the left to view details and execute response workflows.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
