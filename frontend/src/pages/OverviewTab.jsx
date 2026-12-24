import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Activity,
  Fuel,
  Gauge,
  IndianRupee,
  ShieldAlert,
  TrendingUp,
  Wallet,
  Wrench,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { fetchVehicleSummary } from '../api/client';
import { useApp } from '../context/AppContext';
import EfficiencyGauge from '../components/EfficiencyGauge';
import GlassTiltCard from '../components/GlassTiltCard';
import { DotSpinner } from '../components/Loaders';
import VehicleIllustration from '../components/VehicleIllustration';

export default function OverviewTab() {
  const { vehicle, refreshKey } = useOutletContext();
  const { config, theme, formatMoney, formatCompactMoney } = useApp();
  const isDark = theme === 'dark';
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchVehicleSummary(vehicle.id)
      .then((data) => {
        if (active) setSummary(data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [vehicle.id, refreshKey]);

  if (loading || !summary) {
    return (
      <div className="app-card rounded-3xl py-16 flex items-center justify-center">
        <DotSpinner label="Loading dashboard metrics..." />
      </div>
    );
  }

  const { kpis, monthly_expenses, mileage_trend, expense_breakdown, recent_activity } = summary;
  const tickColor = isDark ? '#8ba2c7' : '#4a6280';
  const gridColor = isDark ? 'rgba(148,163,184,0.12)' : 'rgba(30,58,138,0.10)';
  const tooltipStyle = {
    background: isDark ? 'rgba(10, 15, 30, 0.92)' : 'rgba(255, 255, 255, 0.95)',
    border: '1px solid var(--border-strong)',
    borderRadius: '14px',
    backdropFilter: 'blur(16px)',
    color: 'var(--text-primary)',
    fontSize: '12px',
  };

  const pieColors = isDark
    ? ['#14d890', '#d98a4e', '#e5c07b', '#e86b72']
    : ['#0f8a5f', '#b86930', '#a87b28', '#c2414d'];

  const miniStats = [
    { label: 'Odometer', value: `${Number(kpis.latest_odometer || 0).toLocaleString('en-IN')} ${config.locale.distance_unit}`, icon: Gauge, color: 'var(--neon-cyan)' },
    { label: 'Cost / km', value: kpis.cost_per_km != null ? `${config.locale.currency_symbol}${kpis.cost_per_km}` : '—', icon: IndianRupee, color: 'var(--neon-violet)' },
    { label: 'Fines Paid', value: formatCompactMoney(kpis.traffic_fines_paid), icon: ShieldAlert, color: 'var(--neon-emerald)' },
    { label: 'Outstanding', value: formatCompactMoney(kpis.outstanding_fines), icon: Activity, color: 'var(--neon-rose)' },
  ];

  const kpiRow = [
    {
      label: 'Fuel Expenses',
      value: formatMoney(kpis.fuel_expenses),
      sub: `${kpis.total_liters} ${config.locale.volume_unit} across ${kpis.fuel_count} refills`,
      icon: Fuel,
      color: 'var(--neon-emerald)',
      glow: 'rgba(20, 216, 144, 0.22)',
    },
    {
      label: 'Service Expenses',
      value: formatMoney(kpis.service_expenses),
      sub: `${kpis.service_count} maintenance logs`,
      icon: Wrench,
      color: 'var(--neon-blue)',
      glow: 'rgba(217, 138, 78, 0.22)',
    },
    {
      label: `Avg Price / ${config.locale.volume_unit}`,
      value: formatMoney(kpis.avg_price_per_liter),
      sub: `${kpis.distance_span.toLocaleString('en-IN')} ${config.locale.distance_unit} tracked span`,
      icon: TrendingUp,
      color: 'var(--neon-amber)',
      glow: 'rgba(229, 192, 123, 0.22)',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Row 1: Asymmetric 3D Bento Hero */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Vehicle Showcase Card */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42 }}
          className="xl:col-span-7"
        >
          <GlassTiltCard
            maxTilt={3.5}
            glowColor="rgba(0, 229, 255, 0.22)"
            className="rounded-3xl h-full p-5 sm:p-6 flex flex-col justify-between"
            style={{ background: isDark ? 'rgba(11, 14, 12, 0.86)' : 'rgba(233, 231, 224, 0.90)' }}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="min-w-0">
                <span
                  className="inline-block text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full"
                  style={{
                    background: 'var(--badge-bg)',
                    color: 'var(--neon-cyan)',
                    border: '1px solid var(--border-strong)',
                  }}
                >
                  Cockpit Overview
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-2 truncate">
                  {vehicle.name}
                </h2>
                <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                  {vehicle.date_of_purchase ? `Purchased ${vehicle.date_of_purchase}` : 'Purchase date not set'}
                  {vehicle.registration_number ? ` • ${vehicle.registration_number}` : ''}
                </p>
              </div>
              <div className="w-full sm:w-56 h-36 shrink-0">
                <VehicleIllustration type={vehicle.vehicle_type} className="w-full h-full" />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-5">
              {miniStats.map(({ label, value, icon: Icon, color }) => (
                <div
                  key={label}
                  className="rounded-2xl px-3.5 py-3"
                  style={{
                    background: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.75)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div className="flex items-center gap-1.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    <Icon className="w-3.5 h-3.5 shrink-0" style={{ color }} />
                    <span>{label}</span>
                  </div>
                  <div className="text-sm font-extrabold mt-1 tabular-nums">{value}</div>
                </div>
              ))}
            </div>
          </GlassTiltCard>
        </motion.div>

        {/* Total Spent + Animated Efficiency Gauge */}
        <div className="xl:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-5">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08, duration: 0.42 }}
          >
            <GlassTiltCard
              maxTilt={6}
              glowColor="rgba(168, 85, 247, 0.30)"
              className="rounded-3xl p-5 h-full flex flex-col justify-between"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Total Cash Spent
                </span>
                <span
                  className="w-9 h-9 rounded-xl flex items-center justify-center"
                  style={{
                    background: 'linear-gradient(135deg, rgba(0,229,255,0.22), rgba(168,85,247,0.22))',
                    color: 'var(--neon-cyan)',
                  }}
                >
                  <Wallet className="w-4 h-4" />
                </span>
              </div>
              <div className="my-4">
                <div className="text-3xl font-extrabold tabular-nums neon-text leading-tight">
                  {formatMoney(kpis.total_expenses)}
                </div>
                <p className="text-xs mt-1.5" style={{ color: 'var(--text-muted)' }}>
                  Fuel + Service + Paid Challans
                </p>
              </div>
              <div
                className="text-[11px] font-semibold px-3 py-1.5 rounded-full inline-flex items-center gap-1.5 w-fit"
                style={{
                  background: 'var(--surface-input)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-secondary)',
                }}
              >
                {kpis.fuel_count + kpis.service_count + kpis.challan_count} total entries
              </div>
            </GlassTiltCard>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.14, duration: 0.42 }}
          >
            <GlassTiltCard
              maxTilt={6}
              glowColor="rgba(0, 229, 255, 0.28)"
              className="rounded-3xl p-5 h-full flex flex-col items-center justify-between"
            >
              <div className="w-full flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Avg Mileage
                </span>
                <span
                  className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                  style={{ background: 'var(--badge-bg)', color: 'var(--neon-cyan)' }}
                >
                  Live
                </span>
              </div>
              <EfficiencyGauge value={kpis.average_mileage} unit={config.locale.mileage_unit} />
              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                Row-to-row average
              </div>
            </GlassTiltCard>
          </motion.div>
        </div>
      </div>

      {/* Row 2: Secondary 3D Stat Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {kpiRow.map(({ label, value, sub, icon: Icon, color, glow }, idx) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.06 * idx, duration: 0.36 }}
          >
            <GlassTiltCard maxTilt={5} glowColor={glow} className="rounded-3xl p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  {label}
                </span>
                <span
                  className="w-9 h-9 rounded-xl flex items-center justify-center"
                  style={{
                    background: 'var(--surface-input)',
                    border: '1px solid var(--border-subtle)',
                    color,
                  }}
                >
                  <Icon className="w-4 h-4" />
                </span>
              </div>
              <div className="text-2xl font-extrabold tabular-nums mt-2.5">{value}</div>
              <div className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                {sub}
              </div>
            </GlassTiltCard>
          </motion.div>
        ))}
      </div>

      {/* Row 3: Charts Bento */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="app-card rounded-3xl p-5 sm:p-6 xl:col-span-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-extrabold tracking-tight">Monthly Expenses</h3>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Fuel vs Service vs Paid Traffic Challans
              </p>
            </div>
          </div>
          {monthly_expenses.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm" style={{ color: 'var(--text-muted)' }}>
              Add fuel, service, or challan entries to render monthly trends.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthly_expenses} barGap={6}>
                  <defs>
                    <linearGradient id="barFuel" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={isDark ? '#14d890' : '#0f8a5f'} />
                      <stop offset="100%" stopColor={isDark ? '#0e9e69' : '#32a87d'} stopOpacity={0.78} />
                    </linearGradient>
                    <linearGradient id="barService" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={isDark ? '#d98a4e' : '#b86930'} />
                      <stop offset="100%" stopColor={isDark ? '#a86532' : '#d68a52'} stopOpacity={0.78} />
                    </linearGradient>
                    <linearGradient id="barChallan" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={isDark ? '#e5c07b' : '#a87b28'} />
                      <stop offset="100%" stopColor={isDark ? '#b5924f' : '#cc9f49'} stopOpacity={0.78} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="month" tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="fuel" name="Fuel" fill="url(#barFuel)" radius={[8, 8, 0, 0]} />
                  <Bar dataKey="service" name="Service" fill="url(#barService)" radius={[8, 8, 0, 0]} />
                  <Bar dataKey="challans" name="Paid Challans" fill="url(#barChallan)" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="app-card rounded-3xl p-5 sm:p-6 xl:col-span-4">
          <h3 className="text-sm font-extrabold tracking-tight">Expense Split</h3>
          <p className="text-xs mb-3" style={{ color: 'var(--text-muted)' }}>
            Share of total cash expenditure
          </p>
          {expense_breakdown.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm" style={{ color: 'var(--text-muted)' }}>
              No expense data yet.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={expense_breakdown}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="48%"
                    innerRadius={56}
                    outerRadius={86}
                    paddingAngle={5}
                    stroke="none"
                  >
                    {expense_breakdown.map((entry, idx) => (
                      <Cell key={entry.name} fill={pieColors[idx % pieColors.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} formatter={(v) => formatMoney(v)} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Row 4: Mileage Area + Glass Activity Timeline */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="app-card rounded-3xl p-5 sm:p-6 xl:col-span-7">
          <div className="mb-4">
            <h3 className="text-sm font-extrabold tracking-tight">Fuel Efficiency Curve</h3>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Row-to-row calculated mileage ({config.locale.mileage_unit})
            </p>
          </div>
          {mileage_trend.length === 0 ? (
            <div className="h-60 flex items-center justify-center text-sm" style={{ color: 'var(--text-muted)' }}>
              Add at least two fuel entries to plot mileage trend.
            </div>
          ) : (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={mileage_trend}>
                  <defs>
                    <linearGradient id="neonMileageFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={isDark ? '#14d890' : '#0f8a5f'} stopOpacity={0.44} />
                      <stop offset="95%" stopColor={isDark ? '#d98a4e' : '#b86930'} stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${v} ${config.locale.mileage_unit}`, 'Mileage']} />
                  <Area
                    type="monotone"
                    dataKey="mileage"
                    stroke={isDark ? '#14d890' : '#0f8a5f'}
                    strokeWidth={3}
                    fill="url(#neonMileageFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="app-card rounded-3xl p-5 sm:p-6 xl:col-span-5">
          <h3 className="text-sm font-extrabold tracking-tight">Recent Activity</h3>
          <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
            Latest entries across fuel, service, and challans
          </p>
          {recent_activity.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-sm" style={{ color: 'var(--text-muted)' }}>
              No activity recorded yet.
            </div>
          ) : (
            <div className="space-y-2.5">
              {recent_activity.map((item) => {
                const Icon = item.type === 'fuel' ? Fuel : item.type === 'service' ? Wrench : ShieldAlert;
                const color =
                  item.type === 'fuel'
                    ? 'var(--neon-cyan)'
                    : item.type === 'service'
                    ? 'var(--neon-violet)'
                    : 'var(--neon-rose)';
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-2xl p-3 transition"
                    style={{
                      background: 'var(--surface-input)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                        style={{
                          background: 'var(--badge-bg)',
                          color,
                          border: '1px solid var(--border-subtle)',
                        }}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold truncate">{item.title}</div>
                        <div className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                          {item.date} • {item.subtitle}
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-extrabold tabular-nums">{formatMoney(item.amount)}</div>
                      <div className="text-[11px] font-semibold" style={{ color }}>
                        {item.badge}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
