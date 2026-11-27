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
  X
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
    <div className="flex h-screen bg-slate-50 text-slate-800 overflow-hidden font-sans">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-slate-200 shadow-sm flex flex-col transition-transform duration-300 ease-in-out md:static md:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between h-16 px-5 border-b border-slate-200 bg-slate-50/80">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-lg bg-blue-50 border border-blue-200 text-blue-600 shadow-sm">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-base tracking-wider bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                CIPHERSHIELD
              </span>
              <span className="text-[10px] block font-mono text-blue-600 tracking-widest font-semibold">
                AI DEFENSE SOC
              </span>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="md:hidden text-slate-400 hover:text-slate-600"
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
                      ? 'bg-blue-50 text-blue-700 border border-blue-200/80 font-semibold shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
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
        <div className="p-3 border-t border-slate-200 bg-slate-50/80">
          <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-slate-200 shadow-sm">
            <div className="min-w-0 flex-1 mr-2">
              <p className="text-xs font-semibold truncate text-slate-800">{user?.full_name}</p>
              <div className="flex items-center space-x-1.5 mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                <span className="text-[10px] font-mono text-blue-600 uppercase tracking-wider font-semibold">
                  {user?.role}
                </span>
              </div>
            </div>
            <button
              onClick={logout}
              title="Logout"
              className="p-1.5 rounded text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Topbar */}
        <header className="h-16 bg-white/90 backdrop-blur-md border-b border-slate-200 shadow-sm flex items-center justify-between px-4 sm:px-6 z-10">
          <div className="flex items-center space-x-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="md:hidden text-slate-500 hover:text-slate-800"
            >
              <Menu className="w-6 h-6" />
            </button>
            <div className="hidden sm:flex items-center space-x-2 text-xs text-slate-600 font-mono">
              <span className="text-blue-600 font-semibold">SYSTEM:</span>
              <span className="text-emerald-700 font-medium flex items-center">
                <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block mr-1.5 animate-pulse"></span>
                ACTIVE MONITORING
              </span>
              <span className="text-slate-300">|</span>
              <span className="text-slate-600">AES-256-GCM READY</span>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-2 px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-[11px] font-mono">
              <span className="text-slate-500">OPERATOR:</span>
              <span className="text-blue-700 font-semibold">{user?.username}</span>
            </div>
            <button
              onClick={() => navigate('/notifications')}
              className="p-2 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors relative"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-blue-600"></span>
            </button>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 bg-slate-50">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
