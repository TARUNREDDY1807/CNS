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
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold text-white flex items-center space-x-2">
            <Search className="w-5 h-5 text-blue-400" />
            <span>Threat Investigation Center</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Formal incident response workflow with hash-chained audit logging for every triage status change
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="p-2 bg-slate-800 border border-slate-700 rounded-lg text-xs font-mono text-slate-200 outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="NEW">NEW</option>
            <option value="UNDER INVESTIGATION">UNDER INVESTIGATION</option>
            <option value="RESOLVED">RESOLVED</option>
            <option value="FALSE POSITIVE">FALSE POSITIVE</option>
          </select>

          <button
            onClick={fetchInvestigations}
            className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg border border-slate-700"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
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
                  ? 'bg-blue-600/10 border-blue-500 shadow-[0_0_15px_-3px_rgba(59,130,246,0.3)]'
                  : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex justify-between items-start mb-2">
                <div>
                  <span className="text-blue-400 font-bold">{inv.investigation_id}</span>
                  <span className="text-slate-500 ml-2">({inv.event_id})</span>
                </div>
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                  inv.status === 'NEW' ? 'bg-red-500/10 text-red-400 border border-red-500/30' :
                  inv.status === 'UNDER INVESTIGATION' ? 'bg-amber-500/10 text-amber-400' :
                  inv.status === 'RESOLVED' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-800 text-slate-400'
                }`}>
                  {inv.status}
                </span>
              </div>
              <h3 className="text-slate-200 font-semibold mb-1">{inv.title}</h3>
              <p className="text-[11px] text-slate-400 truncate">{inv.notes || 'No triage notes yet.'}</p>
            </div>
          ))}

          {investigations.length === 0 && (
            <div className="p-8 text-center text-slate-500 font-mono text-xs">
              No investigations matching filter.
            </div>
          )}
        </div>

        {/* Detail & Triage Action Pane */}
        <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4 font-mono text-xs">
          <h2 className="text-xs font-bold text-white uppercase tracking-wider">
            Incident Response Workflow
          </h2>

          {selectedInv ? (
            <div className="space-y-4">
              <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 space-y-1.5">
                <div><span className="text-slate-500">Incident:</span> {selectedInv.investigation_id}</div>
                <div><span className="text-slate-500">Event Ref:</span> {selectedInv.event_id}</div>
                <div><span className="text-slate-500">Severity:</span> <span className="text-orange-400 font-bold">{selectedInv.severity}</span></div>
                <div><span className="text-slate-500">Current Status:</span> <span className="text-cyan-400 font-bold">{selectedInv.status}</span></div>
              </div>

              <div>
                <label className="block text-slate-400 text-[10px] uppercase mb-1">Add Triage Note</label>
                <textarea
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder="Record findings, IP reputation, containment actions..."
                  className="w-full h-24 p-2 bg-slate-950 border border-slate-800 rounded text-slate-200 text-xs outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <span className="block text-slate-400 text-[10px] uppercase">Transition Status (Logged to Hash Chain)</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => handleUpdateStatus('UNDER INVESTIGATION')}
                    disabled={updating}
                    className="p-2 rounded bg-amber-600/20 text-amber-400 border border-amber-500/30 hover:bg-amber-600/30 text-[10px] font-bold"
                  >
                    INVESTIGATE
                  </button>
                  <button
                    onClick={() => handleUpdateStatus('RESOLVED')}
                    disabled={updating}
                    className="p-2 rounded bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-600/30 text-[10px] font-bold"
                  >
                    RESOLVE
                  </button>
                  <button
                    onClick={() => handleUpdateStatus('FALSE POSITIVE')}
                    disabled={updating}
                    className="p-2 rounded bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700 text-[10px] font-bold col-span-2"
                  >
                    MARK FALSE POSITIVE
                  </button>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-800">
                <span className="block text-slate-500 text-[10px] uppercase mb-1">Activity Log</span>
                <pre className="p-2 bg-slate-950 rounded text-[10px] text-slate-400 whitespace-pre-wrap max-h-40 overflow-y-auto">
                  {selectedInv.notes || 'No notes.'}
                </pre>
              </div>
            </div>
          ) : (
            <div className="text-slate-500 py-8 text-center">
              Select an investigation from the left to view details and execute response workflows.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
