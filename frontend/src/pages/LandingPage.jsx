import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CarFront, Database, Gauge, Plus, Wallet } from 'lucide-react';
import { createVehicle, fetchHealth, fetchVehicles } from '../api/client';
import { useApp } from '../context/AppContext';
import AddVehicleModal from '../components/AddVehicleModal';
import GlassTiltCard from '../components/GlassTiltCard';
import { LoadingWave } from '../components/Loaders';
import ThemeToggle from '../components/ThemeToggle';
import VehicleCard from '../components/VehicleCard';

export default function LandingPage() {
  const navigate = useNavigate();
  const { config, theme, formatCompactMoney } = useApp();
  const isDark = theme === 'dark';
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dbState, setDbState] = useState('checking');
  const [modalOpen, setModalOpen] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [list, health] = await Promise.all([
        fetchVehicles(),
        fetchHealth().catch(() => ({ database: 'error' })),
      ]);
      setVehicles(list);
      setDbState(health.database === 'ok' ? 'ok' : 'error');
    } catch (err) {
      setDbState('error');
      setError(
        err?.response?.data?.detail ||
          'Unable to reach the backend API or Neon database. Verify backend/.env and start the FastAPI server.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAddVehicle = async (payload) => {
    const created = await createVehicle(payload);
    await loadData();
    navigate(`/vehicles/${created.id}`);
  };

  const totalSpend = vehicles.reduce((acc, v) => acc + Number(v.total_expenses || 0), 0);
  const totalOdo = vehicles.reduce((acc, v) => acc + Number(v.latest_odometer || 0), 0);

  return (
    <div className="min-h-screen px-4 sm:px-8 py-5 sm:py-7 max-w-7xl mx-auto perspective-3d">
      {/* Floating Glass Command Header */}
      <motion.header
        initial={{ opacity: 0, y: -14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="glass-dock rounded-full px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 mb-7 sticky top-3 z-30"
      >
        <div className="flex items-center gap-3">
          <div
            className="w-9 h-9 rounded-full flex items-center justify-center shadow-lg"
            style={{
              background: 'linear-gradient(135deg, var(--neon-cyan), var(--neon-blue), var(--neon-violet))',
              color: '#ffffff',
            }}
          >
            <CarFront className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-extrabold tracking-tight">{config.app.name}</h1>
              <span
                className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                style={{
                  background: 'var(--badge-bg)',
                  color: 'var(--neon-cyan)',
                  border: '1px solid var(--border-strong)',
                }}
              >
                v{config.app.version}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <span
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold"
            style={{
              background: dbState === 'ok' ? 'rgba(20, 216, 144, 0.12)' : 'rgba(232, 107, 114, 0.14)',
              border: `1px solid ${dbState === 'ok' ? 'rgba(20, 216, 144, 0.35)' : 'rgba(232, 107, 114, 0.35)'}`,
              color: dbState === 'ok' ? 'var(--neon-emerald)' : dbState === 'checking' ? 'var(--text-muted)' : 'var(--neon-rose)',
            }}
          >
            <Database className="w-3 h-3" />
            <span className="hidden sm:inline">
              {dbState === 'ok' ? 'Neon Live' : dbState === 'checking' ? 'Connecting' : 'DB Offline'}
            </span>
          </span>
          <ThemeToggle />
        </div>
      </motion.header>

      {/* Asymmetric 3D Bento Hero */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-8">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-8"
        >
          <GlassTiltCard
            maxTilt={3}
            glowColor="rgba(217, 138, 78, 0.22)"
            className="rounded-3xl h-full min-h-[300px] sm:min-h-[330px] p-0"
            style={{
              background: isDark ? '#0b0e0c' : '#e9e7e0',
            }}
          >
            <div className="grid grid-cols-1 md:grid-cols-12 h-full min-h-[300px] sm:min-h-[330px]">
              {/* Bike Visual — top on mobile, dedicated right column on desktop (no overlap) */}
              <div className="relative order-1 md:order-2 md:col-span-6 h-48 md:h-full overflow-hidden">
                <img
                  src={isDark ? '/images/hero-bike-dark.jpg' : '/images/hero-bike-light.jpg'}
                  alt="Sportbike showroom"
                  className="w-full h-full object-cover object-[50%_58%] pointer-events-none select-none"
                  style={
                    isDark
                      ? undefined
                      : {
                          mixBlendMode: 'multiply',
                          filter: 'brightness(1.10) contrast(1.08) saturate(0.92)',
                        }
                  }
                />
                {/* Soft edge fade into the text side */}
                <div
                  className="md:hidden absolute inset-0 pointer-events-none"
                  style={{
                    background: isDark
                      ? 'linear-gradient(180deg, rgba(11,14,12,0) 55%, #0b0e0c 100%)'
                      : 'linear-gradient(180deg, rgba(233,231,224,0) 60%, #e9e7e0 100%)',
                  }}
                />
                <div
                  className="hidden md:block absolute inset-y-0 left-0 w-16 pointer-events-none"
                  style={{
                    background: isDark
                      ? 'linear-gradient(90deg, #0b0e0c 0%, rgba(11,14,12,0) 100%)'
                      : 'linear-gradient(90deg, #e9e7e0 0%, rgba(233,231,224,0) 100%)',
                  }}
                />
              </div>

              {/* Text Column */}
              <div className="order-2 md:order-1 md:col-span-6 p-6 sm:p-8 lg:p-9 flex flex-col justify-center">
                <div>
                  <span
                    className="inline-block text-[11px] font-bold uppercase tracking-widest px-3 py-1 rounded-full mb-4"
                    style={{
                      background: 'var(--badge-bg)',
                      border: '1px solid var(--border-strong)',
                      color: 'var(--neon-cyan)',
                    }}
                  >
                    Next-Gen Garage
                  </span>
                  <h2
                    className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight leading-[1.12]"
                    style={{ color: isDark ? '#f8fbff' : '#0d1a2e' }}
                  >
                    Every ride, <span className="neon-text">quantified.</span>
                  </h2>
                  <p
                    className="text-xs sm:text-sm mt-3 max-w-sm leading-relaxed"
                    style={{ color: isDark ? 'rgba(203,213,225,0.86)' : '#33465c' }}
                  >
                    Track fuel refills, row-to-row mileage, maintenance bills, spare parts, and traffic challans inside one luminous 3D glass cockpit.
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => setModalOpen(true)}
                    className="neon-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    Add New Vehicle
                  </button>
                </div>
              </div>
            </div>
          </GlassTiltCard>
        </motion.div>

        {/* Stacked 3D Telemetry Stat Cards */}
        <div className="lg:col-span-4 grid grid-cols-3 lg:grid-cols-1 gap-3.5">
          {[
            { label: 'Vehicles Tracked', value: vehicles.length, icon: CarFront, color: 'var(--neon-emerald)', glow: 'rgba(20,216,144,0.22)' },
            { label: 'Total Spent', value: formatCompactMoney(totalSpend), icon: Wallet, color: 'var(--neon-blue)', glow: 'rgba(217,138,78,0.22)' },
            { label: 'Combined Distance', value: `${totalOdo.toLocaleString('en-IN')} km`, icon: Gauge, color: 'var(--neon-amber)', glow: 'rgba(229,192,123,0.22)' },
          ].map((stat, idx) => {
            const Icon = stat.icon;
            return (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, x: 18 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.08 * (idx + 1), duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
              >
                <GlassTiltCard
                  maxTilt={6}
                  glowColor={stat.glow}
                  className="rounded-3xl p-4 sm:p-5 h-full flex flex-col justify-center"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider truncate" style={{ color: 'var(--text-muted)' }}>
                      {stat.label}
                    </span>
                    <span
                      className="hidden sm:flex w-8 h-8 rounded-xl items-center justify-center shrink-0"
                      style={{ background: 'var(--surface-input)', color: stat.color, border: '1px solid var(--border-subtle)' }}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                  </div>
                  <div className="text-lg sm:text-2xl font-extrabold tabular-nums mt-1.5 truncate">
                    {stat.value}
                  </div>
                </GlassTiltCard>
              </motion.div>
            );
          })}
        </div>
      </div>

      {error && (
        <div
          className="app-card rounded-2xl p-4 mb-6 text-sm font-medium flex flex-wrap items-center justify-between gap-3"
          style={{ borderColor: 'var(--neon-rose)', color: 'var(--neon-rose)' }}
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={loadData}
            className="px-3.5 py-1.5 rounded-full text-xs font-bold text-white"
            style={{ background: 'var(--neon-rose)' }}
          >
            Retry
          </button>
        </div>
      )}

      {/* Garage Section */}
      <div className="flex items-center justify-between mb-4 px-1">
        <h3 className="text-lg font-extrabold tracking-tight">Your Garage</h3>
        <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
          {vehicles.length} {vehicles.length === 1 ? 'vehicle' : 'vehicles'} registered
        </span>
      </div>

      {loading ? (
        <div className="app-card rounded-3xl py-10 flex items-center justify-center">
          <LoadingWave label="Loading garage..." />
        </div>
      ) : vehicles.length === 0 ? (
        <div className="app-card rounded-3xl p-12 text-center flex flex-col items-center">
          <h4 className="text-lg font-bold">No vehicles added yet</h4>
          <p className="text-sm mt-1.5 max-w-md" style={{ color: 'var(--text-muted)' }}>
            Add your first bike, scooter, car, or SUV to start recording fuel refills, mileage, service history, and traffic challans.
          </p>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="neon-btn mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-bold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Your First Vehicle
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {vehicles.map((vehicle, idx) => (
            <motion.div
              key={vehicle.id}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.06 * idx, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="h-full"
            >
              <VehicleCard
                vehicle={vehicle}
                onSelect={(id) => navigate(`/vehicles/${id}`)}
              />
            </motion.div>
          ))}
        </div>
      )}

      <AddVehicleModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleAddVehicle}
      />
    </div>
  );
}
