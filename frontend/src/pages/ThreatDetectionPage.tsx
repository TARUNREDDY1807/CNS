import React, { useEffect, useState } from 'react';
import { Crosshair, ShieldAlert, CheckCircle, RefreshCw, Filter, Sparkles } from 'lucide-react';
import api from '../services/api';
import { NetworkEvent } from '../types';

export const ThreatDetectionPage: React.FC = () => {
  const [events, setEvents] = useState<NetworkEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterThreatOnly, setFilterThreatOnly] = useState(false);
  const [testForm, setTestForm] = useState({
    source_ip: '10.0.0.125',
    destination_ip: '192.168.1.50',
    source_port: 54120,
    destination_port: 80,
    protocol: 'TCP',
    packet_count: 2000,
    bytes_transferred: 100000,
    packet_length: 50,
    flow_duration: 0.8,
    tcp_flags: 'SYN'
  });
  const [testResult, setTestResult] = useState<any | null>(null);
  const [testing, setTesting] = useState(false);

  const fetchThreats = async () => {
    setLoading(true);
    try {
      const res = await api.get('/threats', {
        params: { is_threat_only: filterThreatOnly, limit: 100 }
      });
      setEvents(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchThreats();
  }, [filterThreatOnly]);

  const handleTestPrediction = async (e: React.FormEvent) => {
    e.preventDefault();
    setTesting(true);
    setTestResult(null);
    try {
      const res = await api.post('/threats/predict', testForm);
      setTestResult(res.data);
      fetchThreats();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Prediction failed');
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold text-white flex items-center space-x-2">
            <Crosshair className="w-5 h-5 text-orange-400" />
            <span>Random Forest Supervised Threat Classification</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Supervised multi-class intrusion detection model classifying known signatures: Normal, DoS, PortScan, BruteForce, Infiltration
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <label className="flex items-center space-x-2 text-xs font-mono text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={filterThreatOnly}
              onChange={(e) => setFilterThreatOnly(e.target.checked)}
              className="rounded bg-slate-800 border-slate-700 text-blue-500 focus:ring-0"
            />
            <span>Filter Confirmed Threats Only</span>
          </label>
          <button
            onClick={fetchThreats}
            className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg border border-slate-700"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Live Inference Sandbox Form */}
      <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800">
        <h2 className="text-xs font-bold text-white uppercase tracking-wider font-mono mb-3 flex items-center space-x-2">
          <Sparkles className="w-4 h-4 text-cyan-400" />
          <span>Interactive Live Prediction Simulator</span>
        </h2>
        <form onSubmit={handleTestPrediction} className="grid grid-cols-2 md:grid-cols-5 gap-3 font-mono text-xs">
          <div>
            <label className="block text-slate-400 text-[10px] uppercase mb-1">Source IP</label>
            <input
              type="text"
              value={testForm.source_ip}
              onChange={(e) => setTestForm({ ...testForm, source_ip: e.target.value })}
              className="w-full p-2 bg-slate-950 border border-slate-800 rounded text-slate-200"
            />
          </div>
          <div>
            <label className="block text-slate-400 text-[10px] uppercase mb-1">Destination IP</label>
            <input
              type="text"
              value={testForm.destination_ip}
              onChange={(e) => setTestForm({ ...testForm, destination_ip: e.target.value })}
              className="w-full p-2 bg-slate-950 border border-slate-800 rounded text-slate-200"
            />
          </div>
          <div>
            <label className="block text-slate-400 text-[10px] uppercase mb-1">Dst Port</label>
            <input
              type="number"
              value={testForm.destination_port}
              onChange={(e) => setTestForm({ ...testForm, destination_port: Number(e.target.value) })}
              className="w-full p-2 bg-slate-950 border border-slate-800 rounded text-slate-200"
            />
          </div>
          <div>
            <label className="block text-slate-400 text-[10px] uppercase mb-1">Packets</label>
            <input
              type="number"
              value={testForm.packet_count}
              onChange={(e) => setTestForm({ ...testForm, packet_count: Number(e.target.value) })}
              className="w-full p-2 bg-slate-950 border border-slate-800 rounded text-slate-200"
            />
          </div>
          <div>
            <label className="block text-slate-400 text-[10px] uppercase mb-1">TCP Flags</label>
            <input
              type="text"
              value={testForm.tcp_flags}
              onChange={(e) => setTestForm({ ...testForm, tcp_flags: e.target.value })}
              className="w-full p-2 bg-slate-950 border border-slate-800 rounded text-slate-200"
            />
          </div>

          <div className="col-span-2 md:col-span-5 flex justify-end">
            <button
              type="submit"
              disabled={testing}
              className="py-2 px-5 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white font-semibold rounded-lg flex items-center space-x-2 transition-all shadow-[0_0_15px_-3px_rgba(59,130,246,0.4)]"
            >
              <span>{testing ? 'Analyzing Network Features...' : 'Run RF Classification'}</span>
            </button>
          </div>
        </form>

        {testResult && (
          <div className="mt-4 p-4 rounded-xl bg-slate-950 border border-cyan-500/30 font-mono text-xs flex items-center justify-between">
            <div>
              <span className="text-slate-400">PREDICTION: </span>
              <span className={`font-bold text-sm ${testResult.threat_detection?.is_threat ? 'text-red-400' : 'text-emerald-400'}`}>
                {testResult.threat_detection?.prediction}
              </span>
              <span className="text-slate-500 ml-3">Confidence: {((testResult.threat_detection?.confidence || 0) * 100).toFixed(1)}%</span>
            </div>
            <div>
              <span className="text-slate-400">RISK: </span>
              <span className="text-amber-400 font-bold">{testResult.risk_assessment?.risk_score.toFixed(1)}</span>
              <span className="text-slate-500 ml-1">({testResult.risk_assessment?.risk_category})</span>
            </div>
          </div>
        )}
      </div>

      {/* Threats Table */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden font-mono text-xs">
        <div className="p-4 border-b border-slate-800 flex justify-between items-center">
          <span className="font-bold text-white">Classified Threat Registry</span>
          <span className="text-slate-400">{events.length} Records</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/60 text-slate-400 uppercase text-[10px]">
                <th className="py-3 px-4">Event ID</th>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Source</th>
                <th className="py-3 px-4">Destination</th>
                <th className="py-3 px-4">Prediction</th>
                <th className="py-3 px-4">Confidence</th>
                <th className="py-3 px-4">Threat Status</th>
                <th className="py-3 px-4 text-right">Risk Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/40">
              {events.map((evt) => (
                <tr key={evt.event_id} className="hover:bg-slate-800/30">
                  <td className="py-2.5 px-4 text-blue-400 font-semibold">{evt.event_id}</td>
                  <td className="py-2.5 px-4 text-slate-400">{new Date(evt.timestamp).toLocaleTimeString()}</td>
                  <td className="py-2.5 px-4 text-slate-300">{evt.source_ip}:{evt.source_port}</td>
                  <td className="py-2.5 px-4 text-slate-300">{evt.destination_ip}:{evt.destination_port}</td>
                  <td className="py-2.5 px-4">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      evt.threat_detection?.prediction === 'Normal' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400 border border-red-500/30'
                    }`}>
                      {evt.threat_detection?.prediction}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-cyan-400">
                    {((evt.threat_detection?.confidence || 0) * 100).toFixed(1)}%
                  </td>
                  <td className="py-2.5 px-4">
                    {evt.threat_detection?.is_threat ? (
                      <span className="text-red-400 flex items-center space-x-1">
                        <ShieldAlert className="w-3.5 h-3.5" />
                        <span>MALICIOUS</span>
                      </span>
                    ) : (
                      <span className="text-emerald-400 flex items-center space-x-1">
                        <CheckCircle className="w-3.5 h-3.5" />
                        <span>CLEAN</span>
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-4 text-right font-bold text-slate-200">
                    {evt.risk_assessment?.risk_score.toFixed(1)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
