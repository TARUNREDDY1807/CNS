import React, { useEffect, useState } from 'react';
import { Database, Upload, FileText, CheckCircle, AlertCircle, RefreshCw } from 'lucide-react';
import api from '../services/api';

export const DatasetAnalysisPage: React.FC = () => {
  const [datasets, setDatasets] = useState<any[]>([]);
  const [selectedDataset, setSelectedDataset] = useState<string>('reference_traffic.csv');
  const [summary, setSummary] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState<string | null>(null);

  const fetchDatasets = async () => {
    try {
      const res = await api.get('/datasets');
      setDatasets(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const loadSummary = async (filename: string) => {
    setLoading(true);
    try {
      const res = await api.get(`/datasets/${filename}/summary`);
      setSummary(res.data);
      setSelectedDataset(filename);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDatasets();
    loadSummary('reference_traffic.csv');
  }, []);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile) return;

    setUploading(true);
    setUploadMessage(null);
    try {
      const formData = new FormData();
      formData.append('file', uploadFile);

      const res = await api.post('/datasets/upload', formData);
      setUploadMessage(`Dataset uploaded successfully: ${res.data.filename}`);
      fetchDatasets();
      loadSummary(res.data.filename);
      setUploadFile(null);
    } catch (err: any) {
      setUploadMessage(err.response?.data?.detail || 'Failed to upload dataset.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
        <h1 className="text-lg font-bold text-white flex items-center space-x-2">
          <Database className="w-5 h-5 text-cyan-400" />
          <span>Reference Dataset Analysis & Schema Specification</span>
        </h1>
        <p className="text-xs text-slate-400 mt-0.5">
          Benchmark flow dataset validation conforming strictly to CIC-IDS2017 & NSL-KDD standards
        </p>
      </div>

      {/* Dataset Selection & Upload */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
          <h2 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
            Available Datasets
          </h2>
          <div className="space-y-2">
            {datasets.map((d) => (
              <button
                key={d.id}
                onClick={() => loadSummary(d.filename)}
                className={`w-full p-3 rounded-lg text-left text-xs font-mono transition-all flex items-center justify-between ${
                  selectedDataset === d.filename
                    ? 'bg-blue-600/20 text-blue-400 border border-blue-500/40'
                    : 'bg-slate-950/60 text-slate-300 border border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="truncate">
                  <div className="font-semibold">{d.filename}</div>
                  <div className="text-[10px] text-slate-500">{(d.size_bytes / 1024).toFixed(1)} KB</div>
                </div>
                {d.is_default && (
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20 font-bold">
                    DEFAULT
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Upload New CSV Interface */}
          <div className="pt-4 border-t border-slate-800">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono mb-2">
              Upload New CSV
            </h3>
            <form onSubmit={handleUpload} className="space-y-3">
              <input
                type="file"
                accept=".csv"
                onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                className="w-full text-xs text-slate-400 file:mr-2 file:py-1.5 file:px-3 file:rounded file:border-0 file:text-xs file:font-mono file:bg-slate-800 file:text-slate-200 hover:file:bg-slate-700"
              />
              <button
                type="submit"
                disabled={!uploadFile || uploading}
                className="w-full py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-mono text-xs flex items-center justify-center space-x-1.5 disabled:opacity-50 transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{uploading ? 'Validating...' : 'Upload & Validate'}</span>
              </button>
            </form>
            {uploadMessage && (
              <p className="text-[11px] font-mono text-cyan-400 mt-2">{uploadMessage}</p>
            )}
          </div>
        </div>

        {/* Dataset Summary & Metrics */}
        <div className="md:col-span-2 p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-sm font-bold text-white font-mono">{selectedDataset}</h2>
              <p className="text-xs text-slate-400 font-mono">
                {summary?.source_documentation || 'Standard Network Flow Dataset'}
              </p>
            </div>
            {loading && <RefreshCw className="w-4 h-4 animate-spin text-blue-400" />}
          </div>

          {summary ? (
            <div className="space-y-4 font-mono text-xs">
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
                  <div className="text-slate-500 text-[10px]">TOTAL RECORDS</div>
                  <div className="text-lg font-bold text-white">{summary.total_records}</div>
                </div>
                <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
                  <div className="text-slate-500 text-[10px]">MISSING VALUES</div>
                  <div className="text-lg font-bold text-emerald-400">{summary.missing_values}</div>
                </div>
                <div className="p-3 bg-slate-950 rounded-lg border border-slate-800">
                  <div className="text-slate-500 text-[10px]">FEATURE COLUMNS</div>
                  <div className="text-lg font-bold text-cyan-400">{summary.columns?.length}</div>
                </div>
              </div>

              {/* Class Distribution */}
              <div>
                <h3 className="text-xs font-bold text-slate-300 uppercase mb-2">Class Distribution</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {Object.entries(summary.class_distribution || {}).map(([cls, count]: any) => (
                    <div key={cls} className="p-2.5 rounded bg-slate-950/70 border border-slate-800 flex justify-between items-center">
                      <span className="text-slate-300 font-medium">{cls}</span>
                      <span className="font-bold text-white px-2 py-0.5 rounded bg-slate-800 text-[11px]">
                        {count} ({((count / summary.total_records) * 100).toFixed(1)}%)
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Column Inspection */}
              <div>
                <h3 className="text-xs font-bold text-slate-300 uppercase mb-2">Schema Features & Types</h3>
                <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 max-h-48 overflow-y-auto space-y-1 text-[11px]">
                  {Object.entries(summary.feature_types || {}).map(([col, dtype]: any) => (
                    <div key={col} className="flex justify-between py-1 border-b border-slate-900 last:border-0">
                      <span className="text-slate-400">{col}</span>
                      <span className="text-cyan-400">{dtype}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="text-slate-500 font-mono text-xs">No dataset selected.</div>
          )}
        </div>
      </div>
    </div>
  );
};
