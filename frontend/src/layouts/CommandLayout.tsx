import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ShieldAlert,
  Flame,
  Map,
  CloudRain,
  Bot,
  TrendingUp,
  Cpu,
  Warehouse,
  Boxes,
  Truck,
  Navigation,
  ClipboardCheck,
  Radio,
  Bell,
  PlayCircle,
  Layers,
  FileBarChart,
  ScrollText,
  Settings,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Wifi,
  WifiOff,
  Menu,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types';

interface NavItem {
  label: string;
  to: string;
  icon: React.FC<{ className?: string }>;
  roles: UserRole[];
}

const ALL_ROLES: UserRole[] = ['super_admin', 'coordinator', 'supplier', 'driver'];
const OPS_ROLES: UserRole[] = ['super_admin', 'coordinator'];

export const NAV_ITEMS: NavItem[] = [
  { label: 'Command Center', to: '/app/command-center', icon: LayoutDashboard, roles: ALL_ROLES },
  { label: 'Emergency Intelligence', to: '/app/emergency-intelligence', icon: ShieldAlert, roles: OPS_ROLES },
  { label: 'Disaster Management', to: '/app/disasters', icon: Flame, roles: OPS_ROLES },
  { label: 'Live Emergency Map', to: '/app/map', icon: Map, roles: ALL_ROLES },
  { label: 'Weather Intelligence', to: '/app/weather', icon: CloudRain, roles: ALL_ROLES },
  { label: 'AI Agent Command Center', to: '/app/agents', icon: Bot, roles: OPS_ROLES },
  { label: 'Predictive Analytics', to: '/app/predictive', icon: TrendingUp, roles: OPS_ROLES },
  { label: 'Resource Optimisation', to: '/app/optimization', icon: Cpu, roles: OPS_ROLES },
  { label: 'Supplier Network', to: '/app/suppliers', icon: Warehouse, roles: ['super_admin', 'coordinator', 'supplier'] },
  { label: 'Inventory Management', to: '/app/inventory', icon: Boxes, roles: ['super_admin', 'coordinator', 'supplier'] },
  { label: 'Fleet Management', to: '/app/fleet', icon: Truck, roles: ['super_admin', 'coordinator', 'driver'] },
  { label: 'Route Intelligence', to: '/app/routes', icon: Navigation, roles: ['super_admin', 'coordinator', 'driver'] },
  { label: 'Relief Orders', to: '/app/orders', icon: ClipboardCheck, roles: ALL_ROLES },
  { label: 'Live Delivery Tracking', to: '/app/tracking', icon: Radio, roles: ALL_ROLES },
  { label: 'Notifications', to: '/app/notifications', icon: Bell, roles: ALL_ROLES },
  { label: 'Disaster Simulation', to: '/app/simulation', icon: PlayCircle, roles: OPS_ROLES },
  { label: 'Digital Twin', to: '/app/digital-twin', icon: Layers, roles: OPS_ROLES },
  { label: 'Reports & Analytics', to: '/app/reports', icon: FileBarChart, roles: OPS_ROLES },
  { label: 'Audit Logs', to: '/app/audit-logs', icon: ScrollText, roles: OPS_ROLES },
  { label: 'System Settings', to: '/app/settings', icon: Settings, roles: ['super_admin'] },
];

export const CommandLayout: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, isConnected, telemetryMode, logout } = useAuth();
  const navigate = useNavigate();

  const visibleItems = NAV_ITEMS.filter((item) => user && item.roles.includes(user.role));

  const handleLogout = () => {
    logout();
    navigate('/auth');
  };

  return (
    <div className="flex h-screen overflow-hidden bg-[#060B14] text-slate-100">
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Collapsible Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex flex-col border-r border-slate-800/80 bg-[#0B1221] transition-all duration-200 lg:static ${
          collapsed ? 'w-20' : 'w-64'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-800/80 px-4">
          {!collapsed && (
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 font-bold text-slate-950">
                RS
              </div>
              <div>
                <div className="text-sm font-bold tracking-tight text-white">RescueSync AI</div>
                <div className="text-[10px] font-medium uppercase tracking-wider text-cyan-400">
                  EOC Command
                </div>
              </div>
            </div>
          )}
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="hidden rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:block"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-2.5 py-3">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
                      : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100 border border-transparent'
                  }`
                }
                title={collapsed ? item.label : undefined}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-slate-800/80 p-3">
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-xs font-medium text-rose-400 hover:bg-rose-500/10"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex h-16 items-center justify-between border-b border-slate-800/80 bg-[#0B1221]/80 px-4 backdrop-blur-md lg:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                  isConnected
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                    : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                }`}
              >
                {isConnected ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
                {telemetryMode === 'socket'
                  ? 'Telemetry Live'
                  : telemetryMode === 'rest'
                  ? 'Live Sync (HTTPS)'
                  : 'Reconnecting'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <NavLink
              to="/app/notifications"
              className="rounded-lg border border-slate-800 bg-slate-900/70 p-2 text-slate-300 hover:border-cyan-500/40 hover:text-cyan-300"
              title="Notifications"
            >
              <Bell className="h-4 w-4" />
            </NavLink>
            <div className="flex items-center gap-2.5 rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-1.5">
              <div className="text-right">
                <div className="text-xs font-semibold text-white">{user?.name}</div>
                <div className="text-[10px] uppercase tracking-wider text-cyan-400">
                  {user?.role.replace('_', ' ')}
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto bg-[#060B14] p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
