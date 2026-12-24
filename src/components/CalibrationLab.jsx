import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  RotateCcw,
  CheckCircle2,
  Sliders,
  AlertTriangle,
  ArrowRight,
  ArrowLeft,
  Scale,
} from 'lucide-react';

export default function CalibrationLab({ telemetry, command, onAction }) {
  const [step, setStep] = useState(1);
  const [knownGram, setKnownGram] = useState('190');
  const [directCal, setDirectCal] = useState(String(Number(telemetry.calFactor || 77.92).toFixed(2)));
  const [deadzoneVal, setDeadzoneVal] = useState(Number(telemetry.deadzone ?? 2.5));
  const [cutoffVal, setCutoffVal] = useState(Number(telemetry.cutoffOffset ?? 0));

  useEffect(() => {
    setDirectCal(Number(telemetry.calFactor || 77.92).toFixed(2));
  }, [telemetry.calFactor]);

  useEffect(() => {
    setDeadzoneVal(Number(telemetry.deadzone ?? 2.5));
  }, [telemetry.deadzone]);

  useEffect(() => {
    setCutoffVal(Number(telemetry.cutoffOffset ?? 0));
  }, [telemetry.cutoffOffset]);

  const locked = Boolean(telemetry.running);
  const liveWeight = Number(telemetry.weight) || 0;
  const targetSample = Number(telemetry.target) || 500;
  const effectiveCut = Math.max(1, targetSample - cutoffVal);

  const handleCalibrate = () => {
    const val = parseFloat(knownGram);
    if (!Number.isFinite(val) || val < 1) return;
    onAction('CALIBRATE', val, `Mengkalibrasi beban referensi ${val} g...`);
    setStep(3);
  };

  const handleDirectCalSubmit = (e) => {
    e.preventDefault();
    const val = parseFloat(directCal);
    if (!Number.isFinite(val) || Math.abs(val) < 0.1) return;
    onAction('SET_CAL', val, `CALIBRATION_FACTOR diset ke ${val.toFixed(2)}`);
  };

  return (
    <div className="space-y-5">
      {locked && (
        <div className="brutal-card rounded-xl p-4 bg-rose-100 flex items-center gap-3 text-sm font-bold text-rose-900">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>
            Proses penimbangan sedang <b>RUN</b>. Hentikan relay (STOP) di Dashboard sebelum mengubah
            kalibrasi atau filter.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Kiri: Wizard Kalibrasi Visual 3 Langkah */}
        <div className="lg:col-span-7 brutal-card-yellow rounded-2xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <span className="bg-[#111111] text-[#FFC700] font-pixel text-[11px] px-2.5 py-1 rounded-md">
                CALIBRATION LAB
              </span>
              <h2 className="font-pixel text-lg sm:text-xl mt-2">
                WIZARD KALIBRASI 3 LANGKAH
              </h2>
            </div>

            <div className="bg-white border-2 border-[#111111] rounded-xl px-3 py-1.5 text-right shadow-brutal-sm">
              <div className="text-[9px] font-extrabold uppercase text-neutral-500">
                BERAT LIVE
              </div>
              <div className="font-pixel text-base tabular-nums-strict">
                {liveWeight.toFixed(1)} g
              </div>
            </div>
          </div>

          {/* Stepper Header */}
          <div className="grid grid-cols-3 gap-2 mb-5">
            {[
              { id: 1, title: '1. Kosong & Tare' },
              { id: 2, title: '2. Beban Uji' },
              { id: 3, title: '3. Verifikasi' },
            ].map((s) => (
              <button
                key={s.id}
                onClick={() => setStep(s.id)}
                className={`py-2 px-2 rounded-xl border-2 border-[#111111] text-xs font-extrabold transition-colors ${
                  step === s.id
                    ? 'bg-[#111111] text-[#FFC700]'
                    : 'bg-white/80 text-[#111111] hover:bg-white'
                }`}
              >
                {s.title}
              </button>
            ))}
          </div>

          {/* Stage Visual SVG Beranimasi sesuai Langkah */}
          <div className="bg-white border-2 border-[#111111] rounded-2xl p-5 shadow-brutal-sm">
            <div className="flex flex-col sm:flex-row items-center gap-5">
              {/* Ilustrasi Anak Timbangan & Piringan */}
              <div className="w-40 h-32 rounded-xl bg-[#f8f8f6] border-2 border-[#111111] shrink-0 p-2 overflow-hidden">
                <svg viewBox="0 0 160 120" className="w-full h-full">
                  {/* Anak timbangan turun di step 2 & 3 */}
                  <motion.g
                    initial={false}
                    animate={{
                      y: step === 1 ? -55 : 0,
                      opacity: step === 1 ? 0 : 1,
                    }}
                    transition={{ type: 'spring', stiffness: 200, damping: 18 }}
                  >
                    <path
                      d="M62 32 H98 L104 68 H56 Z"
                      fill="#111111"
                      stroke="#111111"
                      strokeWidth="2"
                    />
                    <circle cx="80" cy="25" r="7" fill="none" stroke="#111111" strokeWidth="3" />
                    <text
                      x="80"
                      y="55"
                      textAnchor="middle"
                      fill="#FFC700"
                      fontSize="11"
                      fontFamily="monospace"
                      fontWeight="bold"
                    >
                      {knownGram || '190'}g
                    </text>
                  </motion.g>

                  {/* Piringan memegas saat anak timbangan mendarat */}
                  <motion.g
                    animate={{ y: step === 1 ? 0 : 8 }}
                    transition={{ type: 'spring', stiffness: 240, damping: 15 }}
                  >
                    <rect x="26" y="68" width="108" height="9" rx="4" fill="#111111" />
                    <rect x="74" y="77" width="12" height="16" fill="#111111" />
                  </motion.g>

                  <path d="M22 106 L34 94 H126 L138 106 Z" fill="#111111" />
                  <rect
                    x="64"
                    y="98"
                    width="32"
                    height="4"
                    rx="2"
                    fill={step === 3 ? '#22c55e' : '#FFC700'}
                  />
                </svg>
              </div>

              {/* Konten Tiap Step */}
              <div className="flex-1 w-full">
                {step === 1 && (
                  <div className="space-y-3">
                    <h3 className="font-pixel text-sm">LANGKAH 1: KOSONGKAN PIRINGAN</h3>
                    <p className="text-xs text-neutral-600 leading-relaxed">
                      Pastikan tidak ada benda di atas timbangan, lalu tekan <b>TARE</b> untuk
                      mengunci titik nol dasar (rata-rata 15 sampel di ESP32).
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        disabled={locked}
                        onClick={() => onAction('TARE', 0, 'TARE (Set 0) dikirim ke ESP32')}
                        className="brutal-btn rounded-xl px-4 py-2 bg-[#FFC700] text-[#111111] font-extrabold text-xs flex items-center gap-1.5 disabled:opacity-45"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        TARE (SET 0)
                      </button>
                      <button
                        onClick={() => setStep(2)}
                        className="brutal-btn rounded-xl px-4 py-2 bg-[#111111] text-[#FFC700] font-extrabold text-xs flex items-center gap-1.5"
                      >
                        Lanjut Step 2 <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div className="space-y-3">
                    <h3 className="font-pixel text-sm">LANGKAH 2: TARUH BEBAN REFERENSI</h3>
                    <p className="text-xs text-neutral-600 leading-relaxed">
                      Taruh beban yang diketahui pasti beratnya di tengah piringan (tunggu ~2 detik
                      sampai diam), masukkan angka gramnya, lalu klik kalibrasi.
                    </p>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={1}
                        step="0.1"
                        value={knownGram}
                        onChange={(e) => setKnownGram(e.target.value)}
                        className="w-28 px-3 py-2 rounded-xl border-2 border-[#111111] font-mono text-sm font-extrabold outline-none"
                      />
                      <span className="text-xs font-bold">gram</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => setStep(1)}
                        className="brutal-btn rounded-xl px-3 py-2 bg-white text-[#111111] font-bold text-xs flex items-center gap-1"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" /> Kembali
                      </button>
                      <button
                        disabled={locked}
                        onClick={handleCalibrate}
                        className="brutal-btn rounded-xl px-4 py-2 bg-[#8EC5A2] text-[#111111] font-extrabold text-xs flex items-center gap-1.5 disabled:opacity-45"
                      >
                        <Scale className="w-3.5 h-3.5" />
                        KALIBRASI SEKARANG
                      </button>
                    </div>
                  </div>
                )}

                {step === 3 && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-emerald-700">
                      <CheckCircle2 className="w-5 h-5" />
                      <h3 className="font-pixel text-sm">LANGKAH 3: VERIFIKASI &amp; SIMPAN</h3>
                    </div>
                    <p className="text-xs text-neutral-600 leading-relaxed">
                      Nilai faktor otomatis tersimpan permanen di memori flash NVS ESP32. Coba
                      angkat beban lalu taruh ulang untuk memastikan kembali ke <b>0.0 g</b> dan
                      tepat di <b>{knownGram} g</b>.
                    </p>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                      <span className="px-2.5 py-1 rounded-lg bg-[#f8f8f6] border border-[#111111] font-bold">
                        Cal: {Number(telemetry.calFactor).toFixed(2)}
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-[#f8f8f6] border border-[#111111] font-bold">
                        Status: {command.status || 'IDLE'}
                      </span>
                    </div>
                    <button
                      onClick={() => setStep(1)}
                      className="brutal-btn rounded-xl px-4 py-2 bg-[#111111] text-[#FFC700] font-bold text-xs"
                    >
                      Ulangi Wizard dari Step 1
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Fine-Tune Faktor Kalibrasi (+/-) */}
          <div className="mt-5 bg-white border-2 border-[#111111] rounded-2xl p-4 shadow-brutal-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-neutral-500">
                  FINE-TUNE CALIBRATION FACTOR
                </div>
                <div className="text-xs text-neutral-600">
                  Kurangi faktor (<b>-</b>) agar angka berat naik, tambah (<b>+</b>) agar berat turun.
                </div>
              </div>
              <div className="font-pixel text-lg bg-[#FFC700] border-2 border-[#111111] px-3 py-1 rounded-lg">
                {Number(telemetry.calFactor).toFixed(2)}
              </div>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-3">
              {[
                { label: '-1.0', act: 'CAL_SUB', v: 1.0 },
                { label: '-0.5', act: 'CAL_SUB', v: 0.5 },
                { label: '-0.1', act: 'CAL_SUB', v: 0.1 },
                { label: '+0.1', act: 'CAL_ADD', v: 0.1 },
                { label: '+0.5', act: 'CAL_ADD', v: 0.5 },
                { label: '+1.0', act: 'CAL_ADD', v: 1.0 },
              ].map((b) => (
                <button
                  key={b.label}
                  disabled={locked}
                  onClick={() => onAction(b.act, b.v, `Faktor kalibrasi ${b.label}`)}
                  className="brutal-btn rounded-lg py-1.5 bg-[#f8f8f6] font-mono text-xs font-extrabold disabled:opacity-45"
                >
                  {b.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleDirectCalSubmit} className="flex flex-wrap items-center gap-2">
              <input
                type="number"
                step="0.01"
                value={directCal}
                onChange={(e) => setDirectCal(e.target.value)}
                disabled={locked}
                className="flex-1 min-w-[140px] px-3 py-2 rounded-xl border-2 border-[#111111] font-mono text-xs font-bold outline-none"
                placeholder="Nilai faktor langsung"
              />
              <button
                type="submit"
                disabled={locked}
                className="brutal-btn rounded-xl px-4 py-2 bg-[#111111] text-[#FFC700] text-xs font-bold disabled:opacity-45"
              >
                Set Langsung
              </button>
            </form>
          </div>
        </div>

        {/* Kanan: Filter Deadzone Nol & Anti-Overshoot (Cutoff Offset) */}
        <div className="lg:col-span-5 space-y-5">
          {/* Zero Deadzone */}
          <div className="brutal-card rounded-2xl p-5">
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4" />
                <h3 className="font-pixel text-sm">ZERO DEADZONE</h3>
              </div>
              <span className="font-mono text-sm font-extrabold px-2.5 py-0.5 rounded-lg bg-[#FFC700] border-2 border-[#111111]">
                ± {deadzoneVal.toFixed(1)} g
              </span>
            </div>
            <p className="text-xs text-neutral-600 mb-4">
              Menahan pembacaan tipis di sekitar nol saat piringan kosong agar layar selalu bersih di{' '}
              <b>0.0 g</b> dan tidak goyang karena noise kecil.
            </p>

            <input
              type="range"
              min={0}
              max={10}
              step={0.5}
              disabled={locked}
              value={deadzoneVal}
              onChange={(e) => setDeadzoneVal(parseFloat(e.target.value))}
              className="w-full accent-[#111111] cursor-pointer"
            />
            <div className="flex justify-between font-mono text-[10px] text-neutral-500 mt-1 mb-4">
              <span>0.0 g (Sensitif)</span>
              <span>2.5 g (Rekomendasi)</span>
              <span>10.0 g</span>
            </div>

            <button
              disabled={locked}
              onClick={() =>
                onAction('SET_DEADZONE', deadzoneVal, `Deadzone nol diset ke ${deadzoneVal.toFixed(1)} g`)
              }
              className="w-full brutal-btn rounded-xl py-2.5 bg-[#111111] text-[#FFC700] text-xs font-extrabold disabled:opacity-45"
            >
              Simpan Deadzone ke ESP32
            </button>
          </div>

          {/* Cutoff Offset (Anti-Overshoot) */}
          <div className="brutal-card rounded-2xl p-5">
            <div className="flex items-center justify-between gap-2 mb-2">
              <h3 className="font-pixel text-sm">ANTI-OVERSHOOT (CUTOFF)</h3>
              <span className="font-mono text-sm font-extrabold px-2.5 py-0.5 rounded-lg bg-rose-200 border-2 border-[#111111]">
                -{cutoffVal.toFixed(1)} g
              </span>
            </div>
            <p className="text-xs text-neutral-600 mb-3">
              Mematikan relay lebih awal untuk mengompensasi sisa cairan/bubuk yang masih jatuh di
              udara setelah pompa atau katup ditutup.
            </p>

            <div className="bg-[#f8f8f6] border-2 border-[#111111] rounded-xl p-3 text-xs mb-4">
              Simulasi target aktif <b>{targetSample} g</b>: relay otomatis mati di{' '}
              <b className="font-mono text-rose-700">{effectiveCut.toFixed(1)} g</b> agar berat
              akhir berhenti tepat di <b>{targetSample} g</b>.
            </div>

            <input
              type="range"
              min={0}
              max={50}
              step={0.5}
              disabled={locked}
              value={cutoffVal}
              onChange={(e) => setCutoffVal(parseFloat(e.target.value))}
              className="w-full accent-[#111111] cursor-pointer"
            />
            <div className="flex justify-between font-mono text-[10px] text-neutral-500 mt-1 mb-4">
              <span>0.0 g (Off)</span>
              <span>15.0 g</span>
              <span>50.0 g</span>
            </div>

            <button
              disabled={locked}
              onClick={() =>
                onAction('SET_CUTOFF', cutoffVal, `Cutoff anti-overshoot diset ke -${cutoffVal.toFixed(1)} g`)
              }
              className="w-full brutal-btn rounded-xl py-2.5 bg-[#FFC700] text-[#111111] text-xs font-extrabold disabled:opacity-45"
            >
              Simpan Cutoff Offset ke ESP32
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}