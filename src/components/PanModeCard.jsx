import React, { useEffect, useState } from 'react';
import { Layers, RotateCcw, Sparkles, AlertTriangle, CheckCircle2 } from 'lucide-react';

const STATE_INFO = {
  IDLE:        { label: 'MODE NORMAL',             cls: 'bg-neutral-100 text-[#111111]' },
  WAIT_PAN:    { label: 'TARUH LOYANG KOSONG',     cls: 'bg-[#FFC700] text-[#111111]' },
  STABILIZING: { label: 'MENSTABILKAN...',         cls: 'bg-amber-200 text-[#111111]' },
  COUNTDOWN:   { label: 'AUTO-START RELAY...',     cls: 'bg-emerald-200 text-[#111111]' },
  FILLING:     { label: '0.0g — TUANG ADONAN',     cls: 'bg-emerald-400 text-[#111111]' },
  WAIT_REMOVE: { label: 'SELESAI — ANGKAT LOYANG', cls: 'bg-[#111111] text-[#FFC700]' },
  OVERWEIGHT:  { label: 'LOYANG SUDAH TERISI!',    cls: 'bg-rose-500 text-white' },
};

const PanModeCard = React.memo(function PanModeCard({ telemetry, onAction }) {
  const [manualPan, setManualPan] = useState('');
  const [editingPan, setEditingPan] = useState(false);
  const [tolInput, setTolInput] = useState(Number(telemetry.panTolerance) || 35);

  useEffect(() => {
    setTolInput(Number(telemetry.panTolerance) || 35);
  }, [telemetry.panTolerance]);

  const panMode = Boolean(telemetry.panMode);
  const panAutoRelay = Boolean(telemetry.panAutoRelay);
  const panWeight = Number(telemetry.panWeight) || 160;
  const panTol = Number(telemetry.panTolerance) || 35;
  const batchCount = Number(telemetry.batchCount) || 0;
  const stateKey = panMode ? (telemetry.panState || 'WAIT_PAN') : 'IDLE';
  const badge = STATE_INFO[stateKey] || STATE_INFO.IDLE;
  const locked = Boolean(telemetry.running);

  const minG = Math.max(0, Math.round(panWeight - panTol));
  const maxG = Math.round(panWeight + panTol);

  const submitManualPan = (e) => {
    e.preventDefault();
    const val = parseFloat(manualPan);
    if (Number.isFinite(val) && val >= 10 && val <= 5000) {
      onAction('LEARN_PAN', val, `Berat loyang diset ke ${val.toFixed(0)} g`);
    }
    setEditingPan(false);
  };

  const submitTol = (e) => {
    e.preventDefault();
    const val = parseFloat(tolInput);
    if (Number.isFinite(val) && val >= 5 && val <= 500) {
      onAction('SET_PAN_TOL', val, `Toleransi loyang diset ke ±${val.toFixed(0)} g`);
    }
  };

  return (
    <div className={`rounded-2xl p-4 sm:p-5 border-2 border-[#111111] shadow-brutal ${panMode ? 'bg-[#FFFDF0]' : 'bg-white'}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className={`w-9 h-9 rounded-xl border-2 border-[#111111] flex items-center justify-center ${panMode ? 'bg-[#FFC700]' : 'bg-[#f4f4f0]'}`}>
            <Layers className="w-4 h-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-pixel text-xs sm:text-sm tracking-wide">MODE LOYANG</span>
              <span className={`px-2 py-0.5 rounded border border-[#111111] text-[10px] font-extrabold ${badge.cls}`}>
                {badge.label}
              </span>
            </div>
            <p className="text-[11px] text-neutral-600 mt-0.5">
              Rentang loyang kosong: {minG}–{maxG} g &rarr; otomatis nol &rarr; isi target &rarr; angkat loyang.
            </p>
          </div>
        </div>

        <button
          disabled={locked}
          onClick={() => onAction('SET_PAN_MODE', panMode ? 0 : 1, panMode ? 'Pindah ke Mode Normal' : 'Mode Loyang Auto-Tare Aktif')}
          className={`brutal-btn rounded-xl px-4 py-2 font-pixel text-[11px] tracking-wider disabled:opacity-45 ${
            panMode ? 'bg-[#111111] text-[#FFC700]' : 'bg-[#FFC700] text-[#111111]'
          }`}
        >
          {panMode ? 'AKTIF (ON)' : 'AKTIFKAN'}
        </button>
      </div>

      {panMode && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 mt-4 pt-4 border-t-2 border-[#111111]/15 items-stretch">
          <div className="md:col-span-4 bg-white border-2 border-[#111111] rounded-xl p-3 flex flex-col justify-between gap-2">
            <div className="text-[10px] font-extrabold uppercase text-neutral-500">
              METODE PENGISIAN
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                disabled={locked}
                onClick={() => onAction('SET_PAN_AUTO', 0, 'Mode Tuang Manual')}
                className={`py-1.5 rounded-lg border-2 border-[#111111] text-[11px] font-extrabold ${
                  !panAutoRelay ? 'bg-[#111111] text-[#FFC700]' : 'bg-[#f8f8f6] text-[#111111]'
                }`}
              >
                Tuang Manual
              </button>
              <button
                disabled={locked}
                onClick={() => onAction('SET_PAN_AUTO', 1, 'Mode Auto-Relay')}
                className={`py-1.5 rounded-lg border-2 border-[#111111] text-[11px] font-extrabold ${
                  panAutoRelay ? 'bg-emerald-400 text-[#111111]' : 'bg-[#f8f8f6] text-[#111111]'
                }`}
              >
                Auto-Relay
              </button>
            </div>
          </div>

          <div className="md:col-span-5 bg-white border-2 border-[#111111] rounded-xl p-3 flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[10px] font-extrabold uppercase text-neutral-500">
                  BERAT LOYANG KOSONG
                </div>
                {!editingPan ? (
                  <button
                    onClick={() => {
                      setManualPan(String(Math.round(panWeight)));
                      setEditingPan(true);
                    }}
                    className="font-mono text-sm font-extrabold underline decoration-[#FFC700] decoration-2 underline-offset-4 mt-0.5"
                  >
                    {panWeight.toFixed(0)} g (±{panTol.toFixed(0)} g)
                  </button>
                ) : (
                  <form onSubmit={submitManualPan} className="flex items-center gap-1 mt-1">
                    <input
                      type="number"
                      min={10}
                      max={5000}
                      autoFocus
                      value={manualPan}
                      onChange={(e) => setManualPan(e.target.value)}
                      className="w-20 px-2 py-0.5 border-2 border-[#111111] rounded font-mono text-xs font-bold"
                    />
                    <button type="submit" className="px-2 py-0.5 bg-[#111111] text-[#FFC700] text-[10px] font-bold rounded">
                      OK
                    </button>
                  </form>
                )}
              </div>

              <button
                disabled={locked}
                onClick={() => onAction('LEARN_PAN', 0, 'Membaca berat loyang kosong di piringan...')}
                className="brutal-btn rounded-xl px-3 py-2 bg-[#FFC700] text-[#111111] text-[11px] font-extrabold flex items-center gap-1.5 disabled:opacity-45"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Kenali Loyang
              </button>
            </div>

            <form onSubmit={submitTol} className="flex items-center gap-2 pt-2 border-t border-neutral-200">
              <span className="text-[10px] font-extrabold uppercase text-neutral-500 whitespace-nowrap">
                TOLERANSI ±
              </span>
              <input
                type="number"
                min={5}
                max={500}
                step={5}
                disabled={locked}
                value={tolInput}
                onChange={(e) => setTolInput(e.target.value)}
                className="w-16 px-2 py-1 border-2 border-[#111111] rounded-lg font-mono text-xs font-bold bg-[#f8f8f6]"
              />
              <span className="text-[11px] font-bold">g</span>
              <button
                type="submit"
                disabled={locked}
                className="ml-auto px-2.5 py-1 rounded-lg border-2 border-[#111111] bg-[#111111] text-[#FFC700] text-[10px] font-extrabold disabled:opacity-45"
              >
                Simpan
              </button>
            </form>
          </div>

          <div className="md:col-span-3 bg-[#111111] text-[#FFC700] border-2 border-[#111111] rounded-xl p-3 flex items-center justify-between">
            <div>
              <div className="text-[10px] font-bold uppercase opacity-75">LOYANG SELESAI</div>
              <div className="font-pixel text-2xl leading-tight">{batchCount}</div>
            </div>
            <button
              onClick={() => onAction('RESET_BATCH', 0, 'Penghitung loyang di-reset ke 0')}
              title="Reset penghitung loyang"
              className="w-8 h-8 rounded-lg bg-[#FFC700] text-[#111111] flex items-center justify-center hover:brightness-95"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          {stateKey === 'OVERWEIGHT' && (
            <div className="md:col-span-12 bg-rose-100 border-2 border-[#111111] rounded-xl px-3.5 py-2 flex items-center gap-2 text-xs font-bold text-rose-900">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Beban melebihi rentang loyang kosong ({maxG} g). Angkat loyang terlebih dahulu.</span>
            </div>
          )}

          {stateKey === 'WAIT_REMOVE' && (
            <div className="md:col-span-12 bg-emerald-100 border-2 border-[#111111] rounded-xl px-3.5 py-2 flex items-center gap-2 text-xs font-bold text-emerald-900">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Target tercapai! Angkat loyang buat lanjut ke loyang kosong berikutnya.</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
});

export default PanModeCard;