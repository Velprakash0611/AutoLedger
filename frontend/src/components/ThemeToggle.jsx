import { motion } from 'framer-motion';
import { Moon, Sun } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function ThemeToggle() {
  const { theme, toggleTheme } = useApp();
  const isDark = theme === 'dark';

  const ringColor = isDark ? '#14d890' : '#c97638';
  const glowShadow = isDark
    ? '0 0 9px rgba(20, 216, 144, 0.48), inset 0 1.5px 4px rgba(0, 0, 0, 0.65), inset 0 0 6px rgba(20, 216, 144, 0.16)'
    : '0 0 8px rgba(201, 118, 56, 0.36), inset 0 1.5px 4px rgba(84, 70, 50, 0.16), inset 0 0 5px rgba(201, 118, 56, 0.12)';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      className="relative flex items-center w-[48px] h-[26px] rounded-full p-[2px] cursor-pointer transition-all duration-300 shrink-0 focus:outline-none"
      style={{
        background: isDark ? '#131815' : '#e6e3da',
        border: `1.5px solid ${ringColor}`,
        boxShadow: glowShadow,
      }}
    >
      <motion.span
        layout
        transition={{ type: 'spring', stiffness: 460, damping: 28 }}
        className="w-[19px] h-[19px] rounded-full flex items-center justify-center relative"
        style={{
          marginLeft: isDark ? 'auto' : '0px',
          background: isDark
            ? 'linear-gradient(145deg, #27302b, #151a17)'
            : 'linear-gradient(145deg, #fffdf8, #e6dfd2)',
          boxShadow: isDark
            ? '0 2px 6px rgba(0,0,0,0.65), inset 0 1px 1px rgba(255,255,255,0.12)'
            : '0 2px 6px rgba(64,52,36,0.20), inset 0 1px 1px rgba(255,255,255,0.95)',
          color: ringColor,
        }}
      >
        {isDark ? (
          <Moon className="w-2.5 h-2.5" style={{ filter: 'drop-shadow(0 0 3px rgba(20, 216, 144, 0.7))' }} />
        ) : (
          <Sun className="w-2.5 h-2.5" style={{ filter: 'drop-shadow(0 0 3px rgba(201, 118, 56, 0.55))' }} />
        )}
      </motion.span>
    </button>
  );
}
