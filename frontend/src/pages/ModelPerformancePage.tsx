import React, { useEffect, useState } from 'react';
import { Cpu, CheckCircle2, TrendingUp, RefreshCw, BarChart2 } from 'lucide-react';
import api from '../services/api';

export const ModelPerformancePage: React.FC = () => {
  const [metrics, setMetrics] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchMetrics = async () => {
    setLoading(true);
    try {
      const res = await api.get('/models/metrics');
      setMetrics(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
  }, []);

  if (loading || !metrics) {
    return <div className="text-slate-400 font-mono text-xs">Loading Empirical ML Metrics...</div>;
  }

  const rf = metrics.random_forest || {};
  const ifo = metrics.isolation_forest || {};

  return (
    <div className="space-y-6 font-mono text-xs">
      {/* Header */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 font-sans">
        <h1 className="text-lg font-bold text-white flex items-center space-x-2">
          <Cpu className="w-5 h-5 text-cyan-400" />
          <span>Machine Learning Model Performance & Evaluation</span>
        </h1>
        <p className="text-xs text-slate-400 mt-0.5 font-mono">
          Empirical evaluation results calculated directly from stratified holdout test experiments
        </p>
      </div>

      {/* Model Comparison Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Random Forest Supervised Performance */}
        <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
          <div className="flex justify-between items-center border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-sm font-bold text-white font-mono">Random Forest Classifier</h2>
              <span className="text-[10px] text-slate-400">Supervised 150-Tree Ensemble</span>
            </div>
            <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-bold">
              v1.0 SERIALIZED
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
              <div className="text-slate-500 text-[10px]">ACCURACY</div>
              <div className="text-lg font-bold text-cyan-400">{((rf.accuracy || 0) * 100).toFixed(2)}%</div>
            </div>
            <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
              <div className="text-slate-500 text-[10px]">PRECISION</div>
              <div className="text-lg font-bold text-blue-400">{((rf.precision || 0) * 100).toFixed(2)}%</div>
            </div>
            <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
              <div className="text-slate-500 text-[10px]">RECALL</div>
              <div className="text-lg font-bold text-purple-400">{((rf.recall || 0) * 100).toFixed(2)}%</div>
            </div>
            <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
              <div className="text-slate-500 text-[10px]">F1-SCORE</div>
              <div className="text-lg font-bold text-emerald-400">{(rf.f1_score || 0).toFixed(4)}</div>
            </div>
          </div>

          {/* Confusion Matrix */}
          <div>
            <h3 className="text-xs font-bold text-slate-300 uppercase mb-2">Confusion Matrix (Holdout Test Set)</h3>
            <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 overflow-x-auto">
              <div className="text-[10px] text-slate-500 mb-2">Classes: {(rf.classes || []).join(' | ')}</div>
              <pre className="text-slate-300 font-mono text-[11px]">
                {JSON.stringify(rf.confusion_matrix, null, 2)}
              </pre>
            </div>
          </div>

          {/* Dataset Sizes */}
          <div className="flex justify-between text-slate-400 text-[11px] pt-2 border-t border-slate-800">
            <span>Training Split: {rf.train_size} records</span>
            <span>Testing Holdout: {rf.test_size} records (20%)</span>
          </div>
        </div>

        {/* Isolation Forest Anomaly Performance */}
        <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
          <div className="flex justify-between items-center border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-sm font-bold text-white font-mono">Isolation Forest</h2>
              <span className="text-[10px] text-slate-400">Unsupervised Tree Isolation</span>
            </div>
            <span className="px-2 py-0.5 rounded bg-purple-500/10 text-purple-400 font-bold">
              v1.0 SERIALIZED
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
              <div className="text-slate-500 text-[10px]">ANOMALIES FLAGGED</div>
              <div className="text-lg font-bold text-purple-400">{ifo.anomalies_detected}</div>
            </div>
            <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
              <div className="text-slate-500 text-[10px]">CONTAMINATION</div>
              <div className="text-lg font-bold text-white">{((ifo.contamination || 0) * 100).toFixed(1)}%</div>
            </div>
            <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
              <div className="text-slate-500 text-[10px]">ANOMALY RATE</div>
              <div className="text-lg font-bold text-orange-400">{ifo.anomaly_percentage}%</div>
            </div>
          </div>

          {/* Baseline Characteristics */}
          <div className="p-4 bg-slate-950 rounded-lg border border-slate-800 space-y-2">
            <div className="text-slate-400 text-[11px]">
              Training Strategy: Model fitted primarily on Normal baseline reference traffic to establish tight boundary distributions.
            </div>
            <div className="text-slate-400 text-[11px]">
              Min Decision Score: <span className="text-cyan-400">{ifo.score_min}</span> | Max: <span className="text-cyan-400">{ifo.score_max}</span>
            </div>
            <div className="text-slate-400 text-[11px]">
              Total Evaluation Set: {ifo.total_records_analysed} benchmark records
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
