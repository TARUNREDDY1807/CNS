import React, { useEffect, useState } from 'react';
import { BarChart2, Download, FileSpreadsheet, FileText, RefreshCw, Layers, ShieldAlert, Activity, Database } from 'lucide-react';
import api from '../services/api';

export const ReportsPage: React.FC = () => {
  const [summary, setSummary] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  const fetchSummary = async () => {
    setLoading(true);
    try {
      const res = await api.get('/reports/summary');
      setSummary(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSummary();
  }, []);

  const downloadCSV = async (type: string) => {
    try {
      const response = await api.get(`/reports/export?data_type=${type}`, { responseType: 'blob' });
      const blob = new Blob([response.data], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ciphershield_${type}_report.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      console.error(err);
    }
  };

  const downloadPDF = async () => {
    setDownloading(true);
    try {
      const response = await api.get('/reports/export/pdf', { responseType: 'blob' });
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ciphershield_executive_report.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      console.error(err);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-6 font-mono text-xs">
      {/* Header */}
      <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 font-sans">
        <div>
          <h1 className="text-lg font-bold text-slate-900 flex items-center space-x-2">
            <BarChart2 className="w-5 h-5 text-blue-600" />
            <span>Reports & Compliance Analytics</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5 font-mono">
            Export genuine database records to CSV and generate certified PDF audit reports
          </p>
        </div>

        <button
          onClick={downloadPDF}
          disabled={downloading}
          className="py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold flex items-center space-x-2 transition-colors disabled:opacity-50 shadow-sm"
        >
          <FileText className="w-4 h-4" />
          <span>{downloading ? 'Compiling PDF...' : 'Download Certified SOC PDF'}</span>
        </button>
      </div>

      {/* Summary KPI Cards */}
      {summary && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm">
            <div className="text-slate-500 text-[10px] uppercase font-semibold flex items-center justify-between">
              <span>Analysed Flows</span>
              <Layers className="w-4 h-4 text-blue-500" />
            </div>
            <div className="text-2xl font-bold text-slate-900 mt-1">
              {summary.metrics.total_network_flows_analysed}
            </div>
          </div>
          <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm">
            <div className="text-slate-500 text-[10px] uppercase font-semibold flex items-center justify-between">
              <span>Confirmed Threats</span>
              <ShieldAlert className="w-4 h-4 text-orange-500" />
            </div>
            <div className="text-2xl font-bold text-orange-600 mt-1">
              {summary.metrics.confirmed_threats}
            </div>
          </div>
          <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm">
            <div className="text-slate-500 text-[10px] uppercase font-semibold flex items-center justify-between">
              <span>Novel Anomalies</span>
              <Activity className="w-4 h-4 text-purple-500" />
            </div>
            <div className="text-2xl font-bold text-purple-600 mt-1">
              {summary.metrics.detected_anomalies}
            </div>
          </div>
          <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm">
            <div className="text-slate-500 text-[10px] uppercase font-semibold flex items-center justify-between">
              <span>Audit Entries</span>
              <Database className="w-4 h-4 text-teal-500" />
            </div>
            <div className="text-2xl font-bold text-teal-600 mt-1">
              {summary.metrics.security_audit_records}
            </div>
          </div>
        </div>
      )}

      {/* Export Options */}
      <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
        <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider font-sans">
          CSV Compliance Exports
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <button
            onClick={() => downloadCSV('threats')}
            className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 hover:border-blue-400 hover:bg-blue-50/40 text-left transition-all flex items-center justify-between shadow-xs"
          >
            <div>
              <div className="font-bold text-slate-800">Threat Detections</div>
              <div className="text-[10px] text-slate-500">Random Forest labels</div>
            </div>
            <FileSpreadsheet className="w-5 h-5 text-blue-600" />
          </button>

          <button
            onClick={() => downloadCSV('anomalies')}
            className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 hover:border-purple-400 hover:bg-purple-50/40 text-left transition-all flex items-center justify-between shadow-xs"
          >
            <div>
              <div className="font-bold text-slate-800">Anomalies</div>
              <div className="text-[10px] text-slate-500">Isolation Forest scores</div>
            </div>
            <FileSpreadsheet className="w-5 h-5 text-purple-600" />
          </button>

          <button
            onClick={() => downloadCSV('audit')}
            className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 hover:border-teal-400 hover:bg-teal-50/40 text-left transition-all flex items-center justify-between shadow-xs"
          >
            <div>
              <div className="font-bold text-slate-800">Audit Logs</div>
              <div className="text-[10px] text-slate-500">Hash-chain trail</div>
            </div>
            <FileSpreadsheet className="w-5 h-5 text-teal-600" />
          </button>

          <button
            onClick={() => downloadCSV('encryption')}
            className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/40 text-left transition-all flex items-center justify-between shadow-xs"
          >
            <div>
              <div className="font-bold text-slate-800">Encrypted Vault</div>
              <div className="text-[10px] text-slate-500">AES-256-GCM metadata</div>
            </div>
            <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
          </button>
        </div>
      </div>
    </div>
  );
};
