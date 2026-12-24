import { ArrowUpRight, Fuel, Gauge, ShieldAlert, User } from 'lucide-react';
import { useApp } from '../context/AppContext';
import GlassTiltCard from './GlassTiltCard';
import VehicleIllustration from './VehicleIllustration';

export default function VehicleCard({ vehicle, onSelect }) {
  const { config, formatCompactMoney } = useApp();

  return (
    <GlassTiltCard
      as="button"
      onClick={() => onSelect(vehicle.id)}
      maxTilt={5.5}
      glowColor="rgba(20, 216, 144, 0.22)"
      className="group w-full text-left rounded-3xl p-5 flex flex-col justify-between h-full cursor-pointer"
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                style={{
                  background: 'var(--badge-bg)',
                  color: 'var(--neon-cyan)',
                  border: '1px solid var(--border-strong)',
                }}
              >
                {vehicle.vehicle_type}
              </span>
              <span
                className="px-2 py-0.5 rounded-full text-[11px] font-medium"
                style={{
                  background: 'var(--surface-input)',
                  color: 'var(--text-muted)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                {vehicle.fuel_type}
              </span>
            </div>
            <h3 className="text-lg font-extrabold mt-2.5 truncate tracking-tight">
              {vehicle.name}
            </h3>
            <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
              {vehicle.registration_number || 'Unregistered'}
              {vehicle.year ? ` • ${vehicle.year}` : ''}
            </p>
          </div>

          {vehicle.pending_challans > 0 ? (
            <span
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0"
              style={{
                background: 'rgba(255, 77, 125, 0.16)',
                color: 'var(--neon-rose)',
                border: '1px solid rgba(255, 77, 125, 0.35)',
              }}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              {vehicle.pending_challans}
            </span>
          ) : (
            <span
              className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:rotate-12 group-hover:scale-110"
              style={{
                background: 'var(--badge-bg)',
                color: 'var(--neon-cyan)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <ArrowUpRight className="w-4 h-4" />
            </span>
          )}
        </div>

        <div className="my-4 overflow-hidden rounded-2xl h-32">
          <VehicleIllustration type={vehicle.vehicle_type} className="w-full h-full" />
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div
            className="rounded-2xl p-2.5"
            style={{ background: 'var(--surface-input)', border: '1px solid var(--border-subtle)' }}
          >
            <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              <Gauge className="w-3 h-3" style={{ color: 'var(--neon-cyan)' }} />
              Odo
            </div>
            <div className="text-xs sm:text-sm font-bold tabular-nums mt-1 truncate">
              {Number(vehicle.latest_odometer || 0).toLocaleString('en-IN')} {config.locale.distance_unit}
            </div>
          </div>

          <div
            className="rounded-2xl p-2.5"
            style={{ background: 'var(--surface-input)', border: '1px solid var(--border-subtle)' }}
          >
            <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              <Fuel className="w-3 h-3" style={{ color: 'var(--neon-emerald)' }} />
              Avg
            </div>
            <div
              className="text-xs sm:text-sm font-bold tabular-nums mt-1 truncate"
              style={{ color: 'var(--neon-emerald)' }}
            >
              {vehicle.average_mileage != null ? `${vehicle.average_mileage} ${config.locale.mileage_unit}` : '—'}
            </div>
          </div>

          <div
            className="rounded-2xl p-2.5"
            style={{ background: 'var(--surface-input)', border: '1px solid var(--border-subtle)' }}
          >
            <div className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              Spent
            </div>
            <div className="text-xs sm:text-sm font-bold tabular-nums mt-1 truncate">
              {formatCompactMoney(vehicle.total_expenses)}
            </div>
          </div>
        </div>
      </div>

      <div
        className="mt-4 pt-3 border-t flex items-center justify-between text-xs font-medium"
        style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
      >
        <span className="inline-flex items-center gap-1.5 truncate">
          <User className="w-3.5 h-3.5" />
          {vehicle.owner_name || 'Owner not set'}
        </span>
        <span className="text-[11px] font-semibold" style={{ color: 'var(--neon-cyan)' }}>
          Open Garage
        </span>
      </div>
    </GlassTiltCard>
  );
}
