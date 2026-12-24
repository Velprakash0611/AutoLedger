import { CarFront, Truck } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function VehicleIllustration({
  type = 'Bike',
  className = 'w-full h-full',
  hero = false,
}) {
  const { theme } = useApp();
  const normalized = String(type || 'Bike').toLowerCase();
  const isDark = theme === 'dark';

  const lightBlendStyle = isDark
    ? undefined
    : {
        mixBlendMode: 'multiply',
        filter: 'brightness(1.06) contrast(1.06) saturate(0.96)',
        maskImage:
          'radial-gradient(ellipse 92% 88% at 50% 54%, black 62%, transparent 100%)',
        WebkitMaskImage:
          'radial-gradient(ellipse 92% 88% at 50% 54%, black 62%, transparent 100%)',
      };

  // Dedicated Scooter dark/light Copper & Jade renders
  if (!hero && normalized === 'scooter') {
    return (
      <div
        className={`relative flex items-center justify-center overflow-hidden rounded-2xl ${className}`}
        style={{ background: isDark ? '#0b0e0c' : 'transparent' }}
      >
        <img
          src={isDark ? '/images/hero-scooter-dark.jpg' : '/images/hero-scooter-light.jpg'}
          alt={`${type} showroom`}
          className="w-full h-full object-cover object-[50%_54%] select-none transition-all duration-300"
          style={lightBlendStyle}
        />
      </div>
    );
  }

  // Sportbike render for hero & Bike vehicles
  if (hero || normalized === 'bike') {
    return (
      <div
        className={`relative flex items-center justify-center overflow-hidden rounded-2xl ${className}`}
        style={{ background: isDark ? '#0b0e0c' : 'transparent' }}
      >
        <img
          src={isDark ? '/images/hero-bike-dark.jpg' : '/images/hero-bike-light.jpg'}
          alt={`${type} showroom`}
          className="w-full h-full object-cover object-[50%_56%] select-none transition-all duration-300"
          style={lightBlendStyle}
        />
      </div>
    );
  }

  // Car / SUV render
  if (normalized === 'car' || normalized === 'suv') {
    return (
      <div className={`relative flex items-center justify-center overflow-hidden rounded-2xl bg-[#0b0e0c] ${className}`}>
        <img
          src="/images/hero-car.jpg"
          alt={`${type} showroom`}
          className="w-full h-full object-cover object-[50%_58%] select-none"
        />
      </div>
    );
  }

  const Icon = normalized === 'truck' ? Truck : CarFront;
  return (
    <div
      className={`relative flex flex-col items-center justify-center rounded-2xl overflow-hidden ${className}`}
      style={{
        background: isDark
          ? 'radial-gradient(ellipse at 50% 60%, rgba(20, 216, 144, 0.16), #0d120f 78%)'
          : 'radial-gradient(ellipse at 50% 60%, rgba(15, 138, 95, 0.10), #efeee8 78%)',
        border: '1px solid var(--border-subtle)',
      }}
    >
      <div
        className="w-14 h-14 rounded-2xl flex items-center justify-center"
        style={{
          background: 'var(--badge-bg)',
          border: '1px solid var(--border-strong)',
          color: 'var(--accent-primary)',
        }}
      >
        <Icon className="w-7 h-7" />
      </div>
      <span className="mt-2 text-[11px] font-semibold tracking-wider uppercase" style={{ color: 'var(--text-muted)' }}>
        {type}
      </span>
    </div>
  );
}
