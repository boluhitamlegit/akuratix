import React, { useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence, useSpring } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Radio } from 'lucide-react';

// Animasi angka bergulir langsung di DOM tanpa memicu React re-render 60fps
const RollingWeight = React.memo(function RollingWeight({ value }) {
  const spanRef = useRef(null);
  const initialTextRef = useRef(value.toFixed(1));
  const spring = useSpring(value, { stiffness: 180, damping: 24, mass: 0.65 });

  useEffect(() => {
    spring.set(value);
  }, [value, spring]);

  useEffect(() => {
    return spring.on('change', (latest) => {
      if (spanRef.current) {
        spanRef.current.textContent = latest.toFixed(1);
      }
    });
  }, [spring]);

  return (
    <span
      ref={spanRef}
      className="font-pixel text-5xl sm:text-6xl xl:text-7xl tracking-tight text-[#111111] tabular-nums-strict leading-none"
    >
      {initialTextRef.current}
    </span>
  );
});

const ScaleStage = React.memo(function ScaleStage({
  deviceName,
  deviceId,
  weight,
  target,
  cutoffOffset,
  running,
  hxReady,
  tareDone,
  isDeviceOnline,
  showCelebration,
}) {
  const safeTarget = Math.max(10, Number(target) || 500);
  const safeWeight = Math.max(0, Number(weight) || 0);
  const safeCutoff = Math.max(0, Number(cutoffOffset) || 0);

  const ratio = Math.max(0, Math.min(1, safeWeight / safeTarget));
  const pct = Math.round(ratio * 100);
  const remaining = Math.max(0, safeTarget - safeWeight);

  const panCompression = Math.min(13, ratio * 13);
  const fillHeight = Math.max(0, ratio * 38);

  // Skala penggaris Vernier: 1 layer digeser GPU lewat translate3d
  const pxPerGram = 2.2;
  const baseWeight = Math.floor(safeWeight / 10) * 10;
  const subOffsetPx = (baseWeight - safeWeight) * pxPerGram;

  const visibleTicks = useMemo(() => {
    const minG = Math.max(0, baseWeight - 170);
    const maxG = baseWeight + 170;
    const list = [];
    for (let g = minG; g <= maxG; g += 10) {
      list.push(g);
    }
    return list;
  }, [baseWeight]);

  const targetOffsetPx = (safeTarget - safeWeight) * pxPerGram;
  const cutoffWidthPx = safeCutoff * pxPerGram;

  return (
    <div className="brutal-card-yellow rounded-2xl overflow-hidden relative flex flex-col justify-between h-full">
      {/* Strip Hazard Atas */}
      <div className={`h-3 border-b-2 border-[#111111] ${running ? 'hazard-bar-active' : 'hazard-bar'}`} />

      {/* Stempel Animasi TARGET TERCAPAI */}
      <AnimatePresence>
        {showCelebration && (
          <motion.div
            initial={{ scale: 2, opacity: 0, rotate: -14 }}
            animate={{ scale: 1, opacity: 1, rotate: -6 }}
            exit={{ scale: 0.85, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 20 }}
            className="absolute top-14 right-5 z-20 bg-[#111111] text-emerald-400 border-2 border-emerald-400 rounded-xl px-4 py-2 shadow-brutal flex items-center gap-2 pointer-events-none"
          >
            <CheckCircle2 className="w-5 h-5" />
            <span className="font-pixel text-xs sm:text-sm tracking-wider">
              TARGET TERCAPAI
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-5">
        {/* Header Kartu */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="bg-[#111111] text-[#FFC700] font-pixel text-[11px] px-2.5 py-1 rounded-md tracking-wider">
              {deviceName}
            </span>
            <span className="font-mono text-xs font-bold text-[#111111]/70">
              {deviceId}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {running && (
              <span className="inline-flex items-center gap-1.5 bg-emerald-400 text-[#111111] border-2 border-[#111111] rounded-full px-3 py-0.5 text-[11px] font-extrabold">
                <Radio className="w-3 h-3" />
                RELAY AKTIF
              </span>
            )}
            {!hxReady && isDeviceOnline && (
              <span className="inline-flex items-center gap-1 bg-rose-500 text-white border-2 border-[#111111] rounded-full px-3 py-0.5 text-[11px] font-extrabold">
                <AlertTriangle className="w-3 h-3" />
                HX711 ERROR
              </span>
            )}
            {hxReady && !tareDone && (
              <span className="bg-white text-[#111111] border-2 border-[#111111] rounded-full px-3 py-0.5 text-[11px] font-extrabold">
                BELUM TARE
              </span>
            )}
          </div>
        </div>

        {/* Angka Besar + Ilustrasi Piringan Timbangan (Transisi CSS ringan) */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
          <div className="md:col-span-8">
            <div className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#111111]/70 mb-1">
              BERAT TERUKUR REAL-TIME
            </div>
            <div className="flex items-baseline gap-2.5">
              <RollingWeight value={safeWeight} />
              <span className="font-pixel text-xl sm:text-2xl text-[#111111]/75">g</span>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-bold">
              <span className="bg-white border-2 border-[#111111] rounded-lg px-2.5 py-1 shadow-brutal-sm">
                TARGET: <span className="font-mono">{safeTarget} g</span>
              </span>
              <span className="bg-white/80 border-2 border-[#111111] rounded-lg px-2.5 py-1">
                SISA: <span className="font-mono">{remaining.toFixed(1)} g</span>
              </span>
              <span className="bg-[#111111] text-[#FFC700] rounded-lg px-2.5 py-1 font-mono">
                {pct}%
              </span>
            </div>
          </div>

          <div className="md:col-span-4 flex justify-center">
            <div className="w-40 h-32 bg-white border-2 border-[#111111] rounded-xl shadow-brutal-sm p-2 relative overflow-hidden">
              <svg viewBox="0 0 160 120" className="w-full h-full">
                {running && (
                  <g>
                    <rect x="73" y="0" width="14" height="14" rx="2" fill="#111111" />
                    <line
                      x1="80"
                      y1="14"
                      x2="80"
                      y2="70"
                      stroke="#111111"
                      strokeWidth="4"
                      strokeDasharray="6 6"
                    />
                  </g>
                )}

                <g
                  style={{
                    transform: `translate3d(0, ${panCompression.toFixed(1)}px, 0)`,
                    transition: 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                >
                  <rect
                    x="46"
                    y="26"
                    width="68"
                    height="44"
                    rx="6"
                    fill="#f8f8f6"
                    stroke="#111111"
                    strokeWidth="2.5"
                  />
                  <rect
                    x="49"
                    y={(67 - fillHeight).toFixed(1)}
                    width="62"
                    height={fillHeight.toFixed(1)}
                    rx="3"
                    fill={running ? '#22c55e' : '#FFC700'}
                    style={{ transition: 'height 160ms ease-out, y 160ms ease-out' }}
                  />
                  <rect x="28" y="70" width="104" height="9" rx="4" fill="#111111" />
                  <rect x="74" y="79" width="12" height="16" fill="#111111" />
                </g>

                <path d="M 22 106 L 34 94 H 126 L 138 106 Z" fill="#111111" />
                <rect x="64" y="98" width="32" height="4" rx="2" fill="#FFC700" />
              </svg>
            </div>
          </div>
        </div>

        {/* Penggaris Geser Presisi (Vernier Ruler - 1 Layer GPU Transform) */}
        <div className="bg-white border-2 border-[#111111] rounded-xl p-3 shadow-brutal-sm">
          <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-neutral-500 mb-1.5">
            <span>VERNIER PRECISION SCALE</span>
            <span>
              {safeCutoff > 0 ? `CUTOFF ZONE: -${safeCutoff.toFixed(1)} g` : 'MODE PRESISI LANGSUNG'}
            </span>
          </div>

          <div className="relative h-14 overflow-hidden rounded-lg bg-[#f8f8f6] border border-[#111111]/25">
            {/* Zona Cutoff & Bendera Target */}
            {safeCutoff > 0 && Math.abs(targetOffsetPx) < 260 && (
              <div
                className="absolute bottom-0 top-0 left-1/2 bg-rose-500/20 border-l border-dashed border-rose-600 pointer-events-none"
                style={{
                  width: `${Math.max(4, cutoffWidthPx)}px`,
                  transform: `translate3d(${(targetOffsetPx - cutoffWidthPx).toFixed(1)}px, 0, 0)`,
                }}
              />
            )}

            {Math.abs(targetOffsetPx) < 260 && (
              <div
                className="absolute bottom-0 top-0 left-1/2 z-10 pointer-events-none"
                style={{ transform: `translate3d(${targetOffsetPx.toFixed(1)}px, 0, 0)` }}
              >
                <div className="w-[2px] h-full bg-rose-600" />
                <span className="absolute top-0.5 -translate-x-1/2 bg-rose-600 text-white font-mono text-[9px] font-bold px-1 rounded">
                  T:{safeTarget}
                </span>
              </div>
            )}

            {/* Container tunggal semua garis skala yang digeser GPU */}
            <div
              className="absolute inset-y-0 left-1/2 pointer-events-none will-change-transform"
              style={{
                transform: `translate3d(${subOffsetPx.toFixed(1)}px, 0, 0)`,
                transition: 'transform 120ms linear',
              }}
            >
              {visibleTicks.map((g) => {
                const pos = (g - baseWeight) * pxPerGram;
                const isMajor = g % 50 === 0;
                return (
                  <div
                    key={g}
                    className="absolute bottom-0 flex flex-col items-center"
                    style={{ left: `${pos}px` }}
                  >
                    {isMajor && (
                      <span className="font-mono text-[9px] font-bold text-neutral-600 -translate-x-1/2 mb-0.5">
                        {g}
                      </span>
                    )}
                    <div
                      className={`-translate-x-1/2 ${
                        isMajor ? 'w-[2px] h-5 bg-[#111111]' : 'w-[1px] h-2.5 bg-neutral-400'
                      }`}
                    />
                  </div>
                );
              })}
            </div>

            {/* Jarum Tengah Presisi */}
            <div className="absolute left-1/2 top-0 bottom-0 -translate-x-1/2 z-20 flex flex-col items-center pointer-events-none">
              <div className="w-0 h-0 border-l-[6px] border-r-[6px] border-t-[8px] border-l-transparent border-r-transparent border-t-[#111111]" />
              <div className="w-[2px] flex-1 bg-[#111111]" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

export default ScaleStage;