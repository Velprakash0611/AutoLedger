import { useCallback, useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  CarFront,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Fuel,
  LayoutDashboard,
  Pencil,
  ShieldAlert,
  Trash2,
  Wrench,
} from 'lucide-react';
import { deleteVehicle, fetchVehicle, updateVehicle } from '../api/client';
import { useApp } from '../context/AppContext';
import AddVehicleModal from '../components/AddVehicleModal';
import ConfirmDialog from '../components/ConfirmDialog';
import { LoadingWave } from '../components/Loaders';
import ThemeToggle from '../components/ThemeToggle';

const NAV_ITEMS = [
  { to: '', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: 'fuel', label: 'Fuel Tracker', icon: Fuel },
  { to: 'services', label: 'Service Tracker', icon: Wrench },
  { to: 'challans', label: 'Traffic Challans', icon: ShieldAlert },
];

export default function VehicleLayout() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { config } = useApp();
  const [vehicle, setVehicle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  // Desktop sidebar starts open; mobile top nav starts collapsed (icons only)
  const [desktopExpanded, setDesktopExpanded] = useState(true);
  const [mobileExpanded, setMobileExpanded] = useState(false);

  const loadVehicle = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchVehicle(id);
      setVehicle(data);
    } catch (err) {
      setError(err?.response?.data?.detail || 'Vehicle not found.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadVehicle();
  }, [loadVehicle]);

  const handleUpdate = async (payload) => {
    const updated = await updateVehicle(id, payload);
    setVehicle(updated);
    setRefreshKey((k) => k + 1);
  };

  const handleDelete = async () => {
    await deleteVehicle(id);
    navigate('/');
  };

  if (loading && !vehicle) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <LoadingWave label="Loading vehicle cockpit..." />
      </div>
    );
  }

  if (error || !vehicle) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 gap-4">
        <div className="app-card rounded-3xl p-8 text-center max-w-md">
          <h2 className="text-lg font-bold">Unable to open vehicle</h2>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
            {error || 'This vehicle record does not exist.'}
          </p>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="neon-btn mt-5 px-5 py-2 rounded-full text-xs font-bold"
          >
            Back to Garage
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen max-w-[1440px] mx-auto px-3 sm:px-6 py-4 sm:py-6 flex flex-col lg:flex-row gap-4 sm:gap-5 perspective-3d">
      {/* Desktop Collapsible 3D Glass Sidebar */}
      <motion.aside
        initial={false}
        animate={{ width: desktopExpanded ? 240 : 76 }}
        transition={{ type: 'spring', stiffness: 320, damping: 30 }}
        className="glass-dock hidden lg:flex flex-col justify-between shrink-0 rounded-[2rem] p-3 sticky top-6 self-start min-h-[calc(100vh-3rem)]"
      >
        <div>
          {/* Brand + Collapse Toggle */}
          <div className={`flex items-center ${desktopExpanded ? 'justify-between px-1' : 'flex-col gap-2'} mb-6`}>
            <button
              type="button"
              onClick={() => navigate('/')}
              title="Back to Garage"
              className={`flex items-center gap-2.5 rounded-2xl transition hover:scale-[1.03] cursor-pointer ${
                desktopExpanded ? 'px-1.5 py-1.5' : 'p-1'
              }`}
            >
              <div
                className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 shadow-lg"
                style={{
                  background: 'linear-gradient(135deg, var(--neon-emerald), var(--neon-blue))',
                }}
              >
                <CarFront className="w-5 h-5 text-white" />
              </div>
              {desktopExpanded && (
                <div className="text-left overflow-hidden whitespace-nowrap">
                  <div className="text-sm font-extrabold tracking-tight">{config.app.name}</div>
                  <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    v{config.app.version}
                  </div>
                </div>
              )}
            </button>

            <button
              type="button"
              onClick={() => setDesktopExpanded((prev) => !prev)}
              title={desktopExpanded ? 'Collapse sidebar' : 'Expand sidebar'}
              aria-label={desktopExpanded ? 'Collapse sidebar' : 'Expand sidebar'}
              className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition hover:scale-105 shrink-0"
              style={{
                background: 'var(--surface-input)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              {desktopExpanded ? (
                <ChevronLeft className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* Navigation Items */}
          <nav className="space-y-1.5 relative">
            {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to || 'overview'}
                to={to}
                end={end}
                title={desktopExpanded ? undefined : label}
                className="relative block"
              >
                {({ isActive }) => (
                  <div
                    className={`relative flex items-center rounded-2xl text-sm font-semibold transition-colors ${
                      desktopExpanded ? 'gap-3 px-4 py-3' : 'justify-center p-3'
                    }`}
                    style={{ color: isActive ? '#ffffff' : 'var(--text-secondary)' }}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="desktopNavPill"
                        transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                        className="absolute inset-0 rounded-2xl -z-10"
                        style={{
                          background: 'linear-gradient(135deg, var(--neon-emerald), var(--neon-blue))',
                          boxShadow:
                            '0 8px 24px -6px rgba(217,138,78,0.45), 0 0 18px rgba(20,216,144,0.24)',
                        }}
                      />
                    )}
                    <Icon className="w-4 h-4 shrink-0" />
                    {desktopExpanded && <span className="truncate whitespace-nowrap">{label}</span>}
                  </div>
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Footer Back Button */}
        <div className="pt-4 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
          <button
            type="button"
            onClick={() => navigate('/')}
            title="All Vehicles"
            className={`flex items-center w-full rounded-xl text-xs font-semibold transition cursor-pointer ${
              desktopExpanded ? 'gap-2 px-3.5 py-2.5' : 'justify-center p-2.5'
            }`}
            style={{
              background: 'var(--surface-input)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            {desktopExpanded && <span className="whitespace-nowrap">All Vehicles</span>}
          </button>
        </div>
      </motion.aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 space-y-4 sm:space-y-5 pb-8">
        {/* Mobile Top Navigation Bar (default collapsed: icons only) */}
        <nav
          className="glass-dock lg:hidden rounded-2xl px-2.5 py-2 sticky top-2 z-40"
          aria-label="Mobile navigation"
        >
          <div className="flex items-center justify-between gap-1.5">
            <button
              type="button"
              onClick={() => navigate('/')}
              title="All Vehicles"
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 cursor-pointer"
              style={{
                background: 'var(--surface-input)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              <ArrowLeft className="w-4 h-4" />
            </button>

            <div className={`flex items-center flex-1 ${mobileExpanded ? 'flex-wrap gap-1.5' : 'justify-around gap-1'}`}>
              {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to || 'overview'}
                  to={to}
                  end={end}
                  title={label}
                  className="relative"
                >
                  {({ isActive }) => (
                    <span
                      className={`relative inline-flex items-center justify-center rounded-xl text-xs font-bold transition ${
                        mobileExpanded ? 'gap-1.5 px-3 py-2' : 'w-10 h-9'
                      }`}
                      style={{ color: isActive ? '#ffffff' : 'var(--text-muted)' }}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="mobileNavPill"
                          transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                          className="absolute inset-0 rounded-xl -z-10"
                          style={{
                            background: 'linear-gradient(135deg, var(--neon-emerald), var(--neon-blue))',
                          }}
                        />
                      )}
                      <Icon className="w-4 h-4 shrink-0" />
                      {mobileExpanded && <span className="whitespace-nowrap">{label}</span>}
                    </span>
                  )}
                </NavLink>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setMobileExpanded((prev) => !prev)}
              title={mobileExpanded ? 'Hide labels' : 'Show labels'}
              aria-label={mobileExpanded ? 'Hide navigation labels' : 'Show navigation labels'}
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 cursor-pointer"
              style={{
                background: 'var(--surface-input)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              {mobileExpanded ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
          </div>
        </nav>

        {/* Top Vehicle Header — Single Row */}
        <header className="glass-dock rounded-3xl px-4 sm:px-6 py-3">
          <div className="flex items-center justify-between gap-2 flex-nowrap">
            <div className="flex items-center gap-2 min-w-0">
              <h1 className="text-base sm:text-xl font-extrabold truncate tracking-tight">
                {vehicle.name}
              </h1>
              <span
                className="hidden sm:inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full shrink-0"
                style={{
                  background: 'var(--badge-bg)',
                  color: 'var(--neon-cyan)',
                  border: '1px solid var(--border-strong)',
                }}
              >
                {vehicle.vehicle_type}
              </span>
              <span
                className="hidden md:inline-block text-[11px] font-medium px-2 py-0.5 rounded-full shrink-0"
                style={{
                  background: 'var(--surface-input)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-muted)',
                }}
              >
                {vehicle.fuel_type}
              </span>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <ThemeToggle />
              <button
                type="button"
                onClick={() => setEditOpen(true)}
                className="app-card p-1.5 sm:p-2 rounded-full cursor-pointer hover:scale-105 transition"
                style={{ color: 'var(--text-secondary)' }}
                title="Edit vehicle"
              >
                <Pencil className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
              <button
                type="button"
                onClick={() => setDeleteOpen(true)}
                className="app-card p-1.5 sm:p-2 rounded-full cursor-pointer hover:scale-105 transition"
                style={{ borderColor: 'rgba(232,107,114,0.4)', color: 'var(--neon-rose)' }}
                title="Delete vehicle"
              >
                <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
            </div>
          </div>
        </header>

        {/* Animated Page Content Outlet */}
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        >
          <Outlet context={{ vehicle, refreshKey, onDataChanged: () => setRefreshKey((k) => k + 1) }} />
        </motion.div>
      </main>

      <AddVehicleModal
        open={editOpen}
        initialData={vehicle}
        onClose={() => setEditOpen(false)}
        onSave={handleUpdate}
      />

      <ConfirmDialog
        open={deleteOpen}
        title="Delete Vehicle"
        message={`Delete "${vehicle.name}" and all linked fuel, service, and traffic challan records?`}
        confirmLabel="Delete Vehicle"
        onConfirm={handleDelete}
        onCancel={() => setDeleteOpen(false)}
      />
    </div>
  );
}
