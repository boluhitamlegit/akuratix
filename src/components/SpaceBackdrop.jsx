import React, { useMemo } from 'react';

export default function SpaceBackdrop() {
  const stars = useMemo(() => {
    // Koordinat deterministik agar tidak loncat saat re-render
    return Array.from({ length: 48 }, (_, i) => {
      const x = ((i * 37 + 13) % 97) + 1.5;
      const y = ((i * 53 + 7) % 94) + 2;
      const size = i % 7 === 0 ? 2.2 : i % 3 === 0 ? 1.5 : 1;
      const dur = 3.2 + (i % 5) * 1.1;
      const delay = (i % 6) * 0.7;
      return { id: i, x, y, size, dur, delay };
    });
  }, []);

  return (
    <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none select-none bg-[#050811]">
      {/* Lengkung horizon planet oranye-magenta di kiri atas */}
      <div
        className="absolute -top-44 -left-40 w-[680px] h-[520px] rounded-full blur-3xl opacity-40"
        style={{
          background:
            'radial-gradient(circle at 38% 42%, rgba(251,146,60,0.65) 0%, rgba(236,72,153,0.38) 38%, rgba(124,58,237,0.18) 65%, transparent 78%)',
        }}
      />

      {/* Nebula ungu di kanan atas */}
      <div
        className="absolute -top-24 right-[-120px] w-[540px] h-[540px] rounded-full blur-3xl opacity-30"
        style={{
          background:
            'radial-gradient(circle, rgba(139,92,246,0.55) 0%, rgba(56,189,248,0.18) 48%, transparent 72%)',
        }}
      />

      {/* Nebula biru-cyan halus di kanan bawah */}
      <div
        className="absolute -bottom-44 right-10 w-[560px] h-[420px] rounded-full blur-3xl opacity-25"
        style={{
          background:
            'radial-gradient(circle, rgba(34,211,238,0.35) 0%, rgba(99,102,241,0.2) 50%, transparent 75%)',
        }}
      />

      {/* Lengkungan orbit & horizon SVG tipis */}
      <svg
        className="absolute inset-0 w-full h-full opacity-45"
        viewBox="0 0 1440 900"
        fill="none"
        preserveAspectRatio="xMidYMin slice"
      >
        <defs>
          <linearGradient id="horizonGlow" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#fb923c" stopOpacity="0.85" />
            <stop offset="45%" stopColor="#ec4899" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="orbitCurve" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.7" />
            <stop offset="60%" stopColor="#c084fc" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
          </linearGradient>
        </defs>
        {/* Garis horizon melengkung */}
        <path
          d="M -60 360 Q 340 245 780 -40"
          stroke="url(#horizonGlow)"
          strokeWidth="2.5"
        />
        {/* Garis lintasan konstelasi */}
        <path
          d="M 54 900 L 54 430 Q 54 345 140 345 L 340 345 Q 430 345 455 245 L 485 115"
          stroke="url(#orbitCurve)"
          strokeWidth="1.5"
        />
        <circle cx="485" cy="115" r="4" fill="#e9d5ff" />
        <circle cx="485" cy="115" r="10" fill="#a855f7" fillOpacity="0.25" />
      </svg>

      {/* Bintang berkedip halus */}
      {stars.map((s) => (
        <span
          key={s.id}
          className="absolute rounded-full bg-white star-twinkle"
          style={{
            left: `${s.x}%`,
            top: `${s.y}%`,
            width: `${s.size}px`,
            height: `${s.size}px`,
            '--dur': `${s.dur}s`,
            '--delay': `${s.delay}s`,
          }}
        />
      ))}
    </div>
  );
}