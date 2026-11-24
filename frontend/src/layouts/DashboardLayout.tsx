import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Shield,
  Activity,
  Database,
  Radio,
  Crosshair,
  Compass,
  AlertTriangle,
  Lock,
  Search,
  FileText,
  BarChart2,
  Cpu,
  Settings,
  Users,
  LogOut,
  Bell,
  Menu,
  X,
  ChevronRight
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const DashboardLayout: React.FC = () => {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = [
    { to: '/', label: 'SOC Dashboard', icon: Activity },
    { to: '/network', label: 'Network Monitoring', icon: Activity },
    { to: '/datasets', label: 'Reference Dataset', icon: Database },
    { to: '/capture', label: 'Live Packet Capture', icon: Radio },
    { to: '/threats', label: 'Threat Detection (RF)', icon: Crosshair },
    { to: '/anomalies', label: 'Anomaly Detection (IF)', icon: Compass },
    { to: '/risk', label: 'Risk Assessment', icon: AlertTriangle },
    { to: '/encryption', label: 'AES-256-GCM Encryption', icon: Lock },
    { to: '/investigations', label: 'Investigation Center', icon: Search },
    { to: '/audit', label: 'Audit Logs (Hash Chain)', icon: FileText },
    { to: '/reports', label: 'Reports & Analytics', icon: BarChart2 },
    { to: '/models', label: 'Model Performance', icon: Cpu },
    { to: '/settings', label: 'Security Policies', icon: Settings },
    ...(isAdmin ? [{ to: '/users', label: 'User Management', icon: Users }] : []),
  ];

  return (
    <div className="flex h-screen bg-[#0B0F19] text-slate-100 overflow-hidden font-sans">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#0F172A] border-r border-slate-800 flex flex-col transition-transform duration-300 ease-in-out md:static md:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between h-16 px-5 border-b border-slate-800/80 bg-[#0B0F19]/60">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-lg bg-blue-500/10 border border-blue-500/30 text-blue-400">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-base tracking-wider bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                CIPHERSHIELD
              </span>
              <span className="text-[10px] block font-mono text-cyan-400 tracking-widest font-semibold">
                AI DEFENSE SOC
              </span>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="md:hidden text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center px-3 py-2.5 rounded-lg text-xs font-medium transition-all group ${
                    isActive
                      ? 'bg-blue-600/15 text-blue-400 border border-blue-500/30 shadow-[0_0_15px_-3px_rgba(59,130,246,0.2)]'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                  }`
                }
              >
                <Icon className="w-4 h-4 mr-3 flex-shrink-0 transition-transform group-hover:scale-110" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* User Card */}
        <div className="p-3 border-t border-slate-800/80 bg-[#0B0F19]/60">
          <div className="flex items-center justify-between p-2 rounded-lg bg-slate-900/60 border border-slate-800">
            <div className="min-w-0 flex-1 mr-2">
              <p className="text-xs font-semibold truncate text-slate-200">{user?.full_name}</p>
              <div className="flex items-center space-x-1.5 mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-wider">
                  {user?.role}
                </span>
              </div>
            </div>
            <button
              onClick={logout}
              title="Logout"
              className="p-1.5 rounded text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Topbar */}
        <header className="h-16 bg-[#0F172A]/80 backdrop-blur-md border-b border-slate-800/80 flex items-center justify-between px-4 sm:px-6 z-10">
          <div className="flex items-center space-x-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="md:hidden text-slate-400 hover:text-white"
            >
              <Menu className="w-6 h-6" />
            </button>
            <div className="hidden sm:flex items-center space-x-2 text-xs text-slate-400 font-mono">
              <span className="text-blue-400">SYSTEM:</span>
              <span className="text-emerald-400 flex items-center">
                <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block mr-1.5 animate-pulse"></span>
                ACTIVE MONITORING
              </span>
              <span className="text-slate-600">|</span>
              <span>AES-256-GCM READY</span>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-2 px-3 py-1 rounded-full bg-slate-800/60 border border-slate-700/50 text-[11px] font-mono">
              <span className="text-slate-400">OPERATOR:</span>
              <span className="text-cyan-400 font-semibold">{user?.username}</span>
            </div>
            <button
              onClick={() => navigate('/notifications')}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors relative"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-blue-500"></span>
            </button>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 bg-[#0B0F19]">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
