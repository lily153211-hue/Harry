import { useMemo } from 'react';
import { useApp } from '../context/AppContext';

export function SeasonalAtmosphere({ variant = 'subtle' }: { variant?: 'hero' | 'subtle' }) {
  const { activeSeason } = useApp();

  const flakes = useMemo(() => {
    const count = variant === 'hero' ? 28 : 14;
    return Array.from({ length: count }, (_, i) => ({
      id: i,
      left: `${(i * 6.9 + (i % 4) * 4.5) % 97}%`,
      size: i % 3 === 0 ? 12 + (i % 3) * 3 : 4 + (i % 3) * 1.6,
      isCrystal: i % 3 === 0 && variant === 'hero',
      duration: `${10 + (i % 7) * 2.1}s`,
      delay: `${-(i * 1.15)}s`,
      drift: `${(i % 2 === 0 ? 1 : -1) * (20 + (i % 5) * 9)}px`,
      opacity: variant === 'hero' ? 0.52 + (i % 3) * 0.16 : 0.22 + (i % 3) * 0.08,
    }));
  }, [variant]);

  if (activeSeason === 'christmas') {
    const bulbs = Array.from({ length: 18 }, (_, idx) => {
      const palette = [
        { bg: '#fde047', glow: 'rgba(253,224,71,0.65)' },
        { bg: '#f87171', glow: 'rgba(248,113,113,0.65)' },
        { bg: '#4ade80', glow: 'rgba(74,222,128,0.65)' },
        { bg: '#fbbf24', glow: 'rgba(251,191,36,0.65)' },
      ];
      return { idx, ...palette[idx % palette.length] };
    });

    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden z-[2] no-print"
      >
        {/* Falling snow & delicate crystalline snowflakes */}
        {flakes.map((f) =>
          f.isCrystal ? (
            <svg
              key={f.id}
              viewBox="0 0 24 24"
              className="animate-snowfall absolute -top-6 text-white/90"
              style={
                {
                  left: f.left,
                  width: `${f.size}px`,
                  height: `${f.size}px`,
                  '--duration': f.duration,
                  '--delay': f.delay,
                  '--drift': f.drift,
                  '--flake-opacity': f.opacity,
                } as React.CSSProperties
              }
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            >
              <line x1="12" y1="2" x2="12" y2="22" />
              <line x1="2" y1="12" x2="22" y2="12" />
              <line x1="5" y1="5" x2="19" y2="19" />
              <line x1="19" y1="5" x2="5" y2="19" />
            </svg>
          ) : (
            <span
              key={f.id}
              className="animate-snowfall absolute -top-4 rounded-full bg-white dark:bg-slate-100"
              style={
                {
                  left: f.left,
                  width: `${f.size}px`,
                  height: `${f.size}px`,
                  '--duration': f.duration,
                  '--delay': f.delay,
                  '--drift': f.drift,
                  '--flake-opacity': f.opacity,
                } as React.CSSProperties
              }
            />
          )
        )}

        {/* Warm festive fairy-light garland across top edge of Hero */}
        {variant === 'hero' && (
          <div className="absolute top-0 inset-x-0 h-10 overflow-hidden">
            <svg
              viewBox="0 0 1440 40"
              preserveAspectRatio="none"
              className="w-full h-full stroke-white/25 fill-none"
              strokeWidth="1.5"
            >
              <path d="M0,4 Q120,28 240,6 T480,6 T720,6 T960,6 T1200,6 T1440,6" />
            </svg>
            <div className="absolute top-0 inset-x-0 flex justify-between px-4 sm:px-8 pt-2.5">
              {bulbs.map((b) => (
                <span
                  key={b.idx}
                  className="animate-fairy-twinkle w-2.5 h-2.5 rounded-full"
                  style={
                    {
                      backgroundColor: b.bg,
                      boxShadow: `0 0 10px 2px ${b.glow}`,
                      transform: `translateY(${b.idx % 2 === 0 ? 0 : 7}px)`,
                      '--duration': `${2.1 + (b.idx % 4) * 0.55}s`,
                      '--delay': `${(b.idx % 5) * 0.35}s`,
                    } as React.CSSProperties
                  }
                />
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Summer Festival atmosphere: rotating warm sun rays + golden shimmer + layered ocean waves
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden z-[2] no-print"
    >
      {variant === 'hero' && (
        <div
          className="animate-ray-spin absolute -top-48 -right-40 w-[560px] h-[560px] rounded-full opacity-20"
          style={{
            background:
              'conic-gradient(from 0deg, transparent 0deg 15deg, rgba(253,224,71,0.55) 15deg 26deg, transparent 26deg 50deg, rgba(251,146,60,0.45) 50deg 62deg, transparent 62deg 90deg)',
          }}
        />
      )}
      <div
        className="animate-sun-shimmer absolute -top-24 -right-20 w-80 h-80 rounded-full"
        style={{
          background:
            variant === 'hero'
              ? 'radial-gradient(circle, rgba(253,224,71,0.48) 0%, rgba(251,146,60,0.22) 45%, transparent 72%)'
              : 'radial-gradient(circle, rgba(250,204,21,0.2) 0%, rgba(56,189,248,0.08) 50%, transparent 72%)',
        }}
      />
      {variant === 'hero' && (
        <div className="absolute bottom-0 inset-x-0 h-20 opacity-60 overflow-hidden">
          <svg
            viewBox="0 0 1440 120"
            preserveAspectRatio="none"
            className="animate-wave-drift absolute bottom-0 w-[112%] -left-[6%] h-full fill-sky-300/35"
          >
            <path d="M0,58 C220,10 460,106 720,58 C980,10 1220,102 1440,54 L1440,120 L0,120 Z" />
          </svg>
          <svg
            viewBox="0 0 1440 120"
            preserveAspectRatio="none"
            className="animate-wave-drift-slow absolute bottom-0 w-[114%] -left-[7%] h-14 fill-cyan-100/28"
          >
            <path d="M0,48 C280,96 520,8 780,52 C1040,96 1260,16 1440,48 L1440,120 L0,120 Z" />
          </svg>
          <svg
            viewBox="0 0 1440 120"
            preserveAspectRatio="none"
            className="animate-wave-drift absolute bottom-0 w-[108%] -left-[4%] h-7 fill-white/30"
          >
            <path d="M0,64 C320,28 640,96 960,52 C1180,26 1320,70 1440,56 L1440,120 L0,120 Z" />
          </svg>
        </div>
      )}
    </div>
  );
}
