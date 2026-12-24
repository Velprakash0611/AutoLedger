import { useRef, useState } from 'react';
import { motion } from 'framer-motion';

export default function GlassTiltCard({
  children,
  className = '',
  style = {},
  maxTilt = 6,
  glowColor = 'rgba(20, 216, 144, 0.22)',
  onClick,
  as = 'div',
}) {
  const ref = useRef(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [glare, setGlare] = useState({ x: 50, y: 50, opacity: 0 });

  const handleMove = (e) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * maxTilt * 2,
      ry: (px - 0.5) * maxTilt * 2,
    });
    setGlare({ x: px * 100, y: py * 100, opacity: 1 });
  };

  const handleLeave = () => {
    setTilt({ rx: 0, ry: 0 });
    setGlare((prev) => ({ ...prev, opacity: 0 }));
  };

  const Component = as === 'button' ? motion.button : motion.div;

  return (
    <Component
      ref={ref}
      type={as === 'button' ? 'button' : undefined}
      onClick={onClick}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      animate={{
        rotateX: tilt.rx,
        rotateY: tilt.ry,
      }}
      transition={{ type: 'spring', stiffness: 260, damping: 24, mass: 0.6 }}
      style={{
        transformStyle: 'preserve-3d',
        ...style,
      }}
      className={`app-card relative overflow-hidden ${className}`}
    >
      {/* Dynamic specular neon glare */}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-300 z-0"
        style={{
          opacity: glare.opacity,
          background: `radial-gradient(320px circle at ${glare.x}% ${glare.y}%, ${glowColor}, transparent 70%)`,
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </Component>
  );
}
