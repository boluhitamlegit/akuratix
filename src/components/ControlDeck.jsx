import React, { useMemo, useState } from 'react';
import { Play, Square, RotateCcw, Loader2, Check, Activity } from 'lucide-react';

const ControlDeck = React.memo(function ControlDeck({
  target,
  running,
  command,
  weightStream,
  isCommandPending,
  onAction,
}) {
  const [editingTarget, setEditingTarget] = useState(false);
  const [targetInput, setTargetInput] = useState('');

  const stability = useMemo(() => {
    if (!weightStream || weightStream.length < 3) {
      return { stable: true, tiltPx: 0, delta: 0 };
    }
    const recent = weightStream.slice(-5).map((p) => p.w);
    const min = Math.min(...recent);
    const max = Math.max(...recent);
    const delta = max - min;
    const trend = recent[recent.length - 1] - recent[0];
    const tiltPx = Math.max(-22, Math.min(22, trend * 4));
    return { stable: delta <= 0.6, tiltPx, delta };
  }, [weightStream]);

  const sparkPath = useMemo(() => {
    const pts = weightStream && weightStream.length >= 2 ? weightStream : [{ w: 0 }, { w: 0 }];
    const vals = pts.map((p) => p.w);
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const span = Math.max(5, max - min);
    const W = 280;
    const H = 64;

    return pts
      .map((p, i) => {
        const x = (i / (pts.length - 1)) * W;
        const norm = (p.w - min) / span;
        const y = H - 8 - norm * (H - 16);
        return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  }, [weightStream]);

  const submitCustomTarget = (e) => {
    e.preventDefault();
    const val = Math.round(Number(targetInput));
    if (val >= 10 && val <= 9990) {
      onAction('SET_TARGET', val, `Target manual ${val} g`, '');
    }
    setEditingTarget(false);
  };

  const shortAck = command.ackId ? String(command.ackId).slice(-4) : '0';

  return (
    <div className="brutal-card rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4 h-full min-w-0">
      <div className="flex items-center justify-between gap-2 min-w-0">
        <div className="min-w-0">
          <div className="font-pixel text-xs sm:text-sm tracking-wide truncate">CONTROL DECK</div>
          <div className="text-[11px] font-mono text-neutral-500 flex items-center gap-1 mt-0.5 truncate">
            {isCommandPending ? (
              <>
                <Loader2 className="w-3 h-3 animate-spin text-amber-600 shrink-0" />
                <span className="truncate">Mengirim...</span>
              </>
            ) : (
              <>
                <Check className="w-3 h-3 text-emerald-600 shrink-0" />
                <span className="truncate">
                  {command.status || 'SIAP'} #{shortAck}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-col items-end shrink-0">
          <div className="w-16 sm:w-20 h-5 rounded-full bg-[#f4f4f0] border-2 border-[#111111] relative flex items-center justify-center overflow-hidden">
            <div className="w-[1px] h-full bg-[#111111]/30 absolute left-1/3" />
            <div className="w-[1px] h-full bg-[#111111]/30 absolute right-1/3" />
            <div
              style={{
                transform: `translate3d(${stability.tiltPx.toFixed(1)}px, 0, 0)`,
                transition: 'transform 160ms ease-out',
              }}
              className={`w-3.5 sm:w-4 h-3 rounded-full border border-[#111111] ${
                stability.stable ? 'bg-emerald-400' : 'bg-[#FFC700]'
              }`}
            />
          </div>
          <span
            className={`text-[9px] sm:text-[10px] font-extrabold mt-1 tracking-wider ${
              stability.stable ? 'text-emerald-700' : 'text-amber-700'
            }`}
          >
            {stability.stable ? 'STABIL' : 'BERGERAK'}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
        <button
          onClick={() => onAction('START', 0, 'Relay START dikirim')}
          disabled={running}
          className="brutal-btn rounded-xl py-3 sm:py-3.5 bg-[#8EC5A2] text-[#111111] flex flex-col items-center justify-center gap-1 disabled:opacity-45"
        >
          <Play className="w-4 h-4 sm:w-5 sm:h-5 fill-current" />
          <span className="font-pixel text-[10px] sm:text-[11px] tracking-wider">START</span>
        </button>

        <button
          onClick={() => onAction('TARE', 0, 'Perintah TARE (Set 0) dikirim')}
          disabled={running}
          className="brutal-btn rounded-xl py-3 sm:py-3.5 bg-[#FFC700] text-[#111111] flex flex-col items-center justify-center gap-1 disabled:opacity-45"
        >
          <RotateCcw className="w-4 h-4 sm:w-5 sm:h-5" />
          <span className="font-pixel text-[10px] sm:text-[11px] tracking-wider">TARE</span>
        </button>

        <button
          onClick={() => onAction('STOP', 0, 'Emergency STOP dikirim')}
          className="brutal-btn rounded-xl py-3 sm:py-3.5 bg-[#EA9498] text-[#111111] flex flex-col items-center justify-center gap-1"
        >
          <Square className="w-4 h-4 sm:w-5 sm:h-5 fill-current" />
          <span className="font-pixel text-[10px] sm:text-[11px] tracking-wider">STOP</span>
        </button>
      </div>

      <div className="bg-[#f8f8f6] border-2 border-[#111111] rounded-xl p-3">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-500">
            SET POINT TARGET
          </span>
          {!editingTarget ? (
            <button
              disabled={running}
              onClick={() => {
                setTargetInput(String(target || 500));
                setEditingTarget(true);
              }}
              className="font-mono text-xs sm:text-sm font-extrabold underline decoration-2 decoration-[#FFC700] underline-offset-4 hover:text-neutral-600 disabled:opacity-50"
            >
              {target} g (Edit)
            </button>
          ) : (
            <form onSubmit={submitCustomTarget} className="flex items-center gap-1.5">
              <input
                type="number"
                min={10}
                max={9990}
                autoFocus
                value={targetInput}
                onChange={(e) => setTargetInput(e.target.value)}
                className="w-20 px-2 py-0.5 text-xs font-mono font-bold border-2 border-[#111111] rounded bg-white outline-none"
              />
              <button
                type="submit"
                className="px-2 py-0.5 text-[11px] font-bold bg-[#111111] text-[#FFC700] rounded"
              >
                OK
              </button>
            </form>
          )}
        </div>

        <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
          {[
            { label: '-100', delta: -100 },
            { label: '-10', delta: -10 },
            { label: '+10', delta: 10 },
            { label: '+100', delta: 100 },
          ].map((btn) => (
            <button
              key={btn.label}
              disabled={running}
              onClick={() => {
                const next = Math.max(10, Math.min(9990, (Number(target) || 500) + btn.delta));
                onAction('SET_TARGET', next, `Target diubah ke ${next} g`, '');
              }}
              className="brutal-btn rounded-lg py-1.5 bg-white font-mono text-xs font-extrabold disabled:opacity-45"
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border-2 border-[#111111] rounded-xl p-3">
        <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-neutral-500 mb-1.5">
          <span className="flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-[#111111]" />
            OSCILLOSCOPE
          </span>
          <span className="font-mono text-[#111111]">Δ {stability.delta.toFixed(1)} g</span>
        </div>
        <div className="h-14 sm:h-16 w-full rounded-lg bg-[#f8f8f6] border border-[#111111]/20 overflow-hidden px-1">
          <svg viewBox="0 0 280 64" className="w-full h-full" preserveAspectRatio="none">
            <line x1="0" y1="32" x2="280" y2="32" stroke="#111111" strokeOpacity="0.12" strokeDasharray="4 4" />
            <path
              d={sparkPath}
              fill="none"
              stroke="#111111"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>
    </div>
  );
});

export default ControlDeck;