import React, { useEffect, useState } from 'react';
import { AlertTriangle, ShieldCheck, ShieldAlert, Sliders, TrendingUp } from 'lucide-react';
import api from '../services/api';

export const RiskAssessmentPage: React.FC = () => {
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchRiskDistribution = async () => {
    setLoading(true);
    try {
      const res = await api.get('/risk/distribution');
      setData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRiskDistribution();
  }, []);

  if (loading || !data) {
    return <div className="text-slate-400 font-mono text-xs">Loading Risk Engine Metrics...</div>;
  }

  const categories = [
    { name: 'LOW', range: '0 – 24', color: 'emerald', desc: 'Standard authorized operations permitted.' },
    { name: 'MODERATE', range: '25 – 49', color: 'amber', desc: 'Heightened scrutiny and verified logging required.' },
    { name: 'HIGH', range: '50 – 74', color: 'orange', desc: 'Sensitive file access restricted; requires administrator approval.' },
    { name: 'CRITICAL', range: '75 – 100', color: 'red', desc: 'Affected sensitive operations locked down pending security review.' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
        <h1 className="text-lg font-bold text-white flex items-center space-x-2">
          <AlertTriangle className="w-5 h-5 text-amber-400" />
          <span>Threat Risk Assessment & Adaptive Policy Engine</span>
        </h1>
        <p className="text-xs text-slate-400 mt-0.5">
          Weighted multi-factor score (0–100) combining Random Forest, Isolation Forest, Packet Velocity, and Sensitive Ports
        </p>
      </div>

      {/* Weighted Scoring Methodology Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 font-mono text-xs">
        <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
          <div className="text-slate-500 text-[10px] uppercase">FACTOR 1 (40%)</div>
          <div className="text-sm font-bold text-blue-400 mt-1">Random Forest Threat</div>
          <p className="text-[11px] text-slate-400 mt-1">Classification label and prediction confidence weighting.</p>
        </div>
        <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
          <div className="text-slate-500 text-[10px] uppercase">FACTOR 2 (30%)</div>
          <div className="text-sm font-bold text-purple-400 mt-1">Isolation Forest Anomaly</div>
          <p className="text-[11px] text-slate-400 mt-1">Normalized structural deviation score and anomaly flag.</p>
        </div>
        <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
          <div className="text-slate-500 text-[10px] uppercase">FACTOR 3 (15%)</div>
          <div className="text-sm font-bold text-cyan-400 mt-1">Packet Velocity & Volume</div>
          <p className="text-[11px] text-slate-400 mt-1">Flow byte density, rapid packet bursts, and SYN flood ratios.</p>
        </div>
        <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
          <div className="text-slate-500 text-[10px] uppercase">FACTOR 4 (15%)</div>
          <div className="text-sm font-bold text-orange-400 mt-1">Port & Protocol Vector</div>
          <p className="text-[11px] text-slate-400 mt-1">Sensitive management and backdoor ports (22, 4444, 31337).</p>
        </div>
      </div>

      {/* Risk Tiers & Distribution */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 font-mono text-xs">
        {categories.map((c) => {
          const count = data.distribution[c.name] || 0;
          return (
            <div
              key={c.name}
              className={`p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3 relative overflow-hidden`}
            >
              <div className="flex justify-between items-center">
                <span className="font-bold text-white tracking-wider">{c.name}</span>
                <span className="px-2 py-0.5 rounded bg-slate-800 text-[10px] font-semibold text-slate-400">
                  {c.range}
                </span>
              </div>
              <div className="text-3xl font-bold font-mono text-white">{count}</div>
              <p className="text-[11px] text-slate-400 leading-relaxed">{c.desc}</p>
            </div>
          );
        })}
      </div>

      {/* Aggregate Assessment Summary */}
      <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 font-mono text-xs flex flex-col sm:flex-row justify-between items-center gap-4">
        <div>
          <span className="text-slate-400">TOTAL EVALUATED NETWORK FLOWS: </span>
          <span className="font-bold text-cyan-400">{data.total_assessed}</span>
        </div>
        <div>
          <span className="text-slate-400">MEAN COMPOSITE RISK SCORE: </span>
          <span className="font-bold text-white text-sm">{data.average_risk_score} / 100</span>
        </div>
      </div>
    </div>
  );
};
