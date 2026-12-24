import React, { useEffect, useState, useMemo, useRef, useCallback, lazy, Suspense } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import TopStatusBar from './components/TopStatusBar';
import ScaleStage from './components/ScaleStage';
import ControlDeck from './components/ControlDeck';
import PanModeCard from './components/PanModeCard';
import { useScaleDevice, useDevicesList } from './hooks/useScaleDevice';
import { useDynamicTab } from './hooks/useDynamicTab';
import { DEFAULT_DEVICE_ID, registerDeviceEntry } from './lib/firebase';
import { playClickSound, playTargetReachedSound } from './lib/sound';
import { ArrowRight, Bookmark, Sliders, Cpu, Zap } from 'lucide-react';

const PresetsPanel = lazy(() => import('./components/PresetsPanel'));
const CalibrationLab = lazy(() => import('./components/CalibrationLab'));
const HistoryPanel = lazy(() => import('./components/HistoryPanel'));
const DevicePanel = lazy(() => import('./components/DevicePanel'));

const DAYS_ID = ['MIN', 'SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB'];

const DEFAULT_SLOTS = [
  { id: 's1', code: 'P1', name: 'Kemasan Kecil', target: 190, pinned: true },
  { id: 's2', code: 'P2', name: 'Kemasan Sedang', target: 250, pinned: true },
  { id: 's3', code: 'P3', name: 'Standar 500g', target: 500, pinned: true },
  { id: 's4', code: 'P4', name: 'Kemasan Besar', target: 1000, pinned: false },
];

function formatHistoryTime(epochSec) {
  if (!epochSec || epochSec < 1700000000) return '-- --:--';
  const d = new Date(epochSec * 1000);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${DAYS_ID[d.getDay()]} ${hh}:${mm}`;
}

function mapResultBadge(result) {
  if (result === 'TARGET_REACHED')
    return { text: 'SELESAI', cls: 'bg-emerald-200 text-[#111111]' };
  if (result === 'MANUAL_STOP')
    return { text: 'STOP MANUAL', cls: 'bg-amber-200 text-[#111111]' };
  return { text: result || 'SAFETY', cls: 'bg-rose-200 text-[#111111]' };
}

function TabFallback() {
  return (
    <div className="brutal-card rounded-2xl p-8 text-center font-pixel text-xs text-neutral-500">
      MEMUAT MODUL...
    </div>
  );
}

export default function App() {
  const devicesList = useDevicesList();
  const [deviceId, setDeviceId] = useState(() => {
    try {
      return localStorage.getItem('akuratix_device_id') || DEFAULT_DEVICE_ID;
    } catch {
      return DEFAULT_DEVICE_ID;
    }
  });

  const {
    meta,
    telemetry,
    command,
    presets,
    history,
    weightStream,
    isDeviceOnline,
    isCommandPending,
    dispatchCommand,
  } = useScaleDevice(deviceId);

  const [activeTab, setActiveTab] = useState('monitor');
  const [soundOn, setSoundOn] = useState(true);
  const [toast, setToast] = useState('');
  const [showCelebration, setShowCelebration] = useState(false);

  const prevRunningRef = useRef(false);
  const prevPanStateRef = useRef('IDLE');
  const toastTimerRef = useRef(null);
  const celebrationTimerRef = useRef(null);
  const lastCelebrationAtRef = useRef(0);

  useDynamicTab({
    weight: telemetry.weight,
    running: telemetry.running,
    hxReady: telemetry.hxReady,
    isDeviceOnline,
  });

  const showToast = useCallback((msg) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(''), 2400);
  }, []);

  const handleSelectDevice = useCallback((id) => {
    setDeviceId(id);
    try {
      localStorage.setItem('akuratix_device_id', id);
    } catch {}
    showToast(`Beralih ke perangkat ${id}`);
  }, [showToast]);

  const handleAddDevice = useCallback(async (rawId) => {
    try {
      const saved = await registerDeviceEntry(rawId, rawId);
      if (saved) {
        handleSelectDevice(saved);
        showToast(`Perangkat ${saved} ditambahkan`);
      }
    } catch {
      showToast('Gagal menambahkan perangkat');
    }
  }, [handleSelectDevice, showToast]);

  const triggerCelebration = useCallback(() => {
    const now = Date.now();
    if (now - lastCelebrationAtRef.current < 1500) return;
    lastCelebrationAtRef.current = now;
    playTargetReachedSound(soundOn);
    setShowCelebration(true);
    if (celebrationTimerRef.current) clearTimeout(celebrationTimerRef.current);
    celebrationTimerRef.current = setTimeout(() => setShowCelebration(false), 2600);
  }, [soundOn]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (celebrationTimerRef.current) clearTimeout(celebrationTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const wasRunning = prevRunningRef.current;
    prevRunningRef.current = Boolean(telemetry.running);

    const effTarget = (Number(telemetry.target) || 500) - (Number(telemetry.cutoffOffset) || 0);
    if (wasRunning && !telemetry.running && Number(telemetry.weight) >= effTarget - 5) {
      triggerCelebration();
    }
  }, [telemetry.running, telemetry.weight, telemetry.target, telemetry.cutoffOffset, triggerCelebration]);

  useEffect(() => {
    const prev = prevPanStateRef.current;
    const curr = telemetry.panState || 'IDLE';
    prevPanStateRef.current = curr;

    if (prev === 'FILLING' && curr === 'WAIT_REMOVE') {
      triggerCelebration();
    }
  }, [telemetry.panState, triggerCelebration]);

  const handleAction = useCallback(
    async (action, value = 0, label = '', text = '') => {
      playClickSound(soundOn);
      try {
        await dispatchCommand(action, value, text);
        if (label) showToast(label);
      } catch (err) {
        console.error(err);
        showToast('Gagal mengirim perintah ke Firebase');
      }
    },
    [dispatchCommand, soundOn, showToast]
  );

  const handleTabChange = useCallback(
    (tab) => {
      playClickSound(soundOn);
      setActiveTab(tab);
    },
    [soundOn]
  );

  const handleToggleSound = useCallback(() => {
    setSoundOn((s) => !s);
  }, []);

  const quickSlots = useMemo(() => {
    if (presets.length > 0) {
      const mapped = presets.map((p, i) => ({
        id: p.id,
        code: p.code || `P${i + 1}`,
        name: p.name || `Target ${p.target}g`,
        target: Number(p.target) || 500,
        pinned: p.pinned !== false,
      }));
      return mapped.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
    }
    return DEFAULT_SLOTS;
  }, [presets]);

  const todayStats = useMemo(() => {
    const todayStr = new Date().toDateString();
    const todayItems = history.filter((item) => {
      if (!item.timestamp || item.timestamp < 1700000000) return false;
      return new Date(item.timestamp * 1000).toDateString() === todayStr;
    });
    const totalGram = todayItems.reduce((sum, x) => sum + (Number(x.actual) || 0), 0);
    return {
      count: todayItems.length,
      totalKg: (totalGram / 1000).toFixed(2),
    };
  }, [history]);

  const displayName = (meta.deviceName || deviceId || 'AKURATIX-01').toUpperCase();

  return (
    <div className="min-h-screen tech-dot-grid text-[#111111] flex flex-col">
      <TopStatusBar
        deviceId={deviceId}
        devicesList={devicesList}
        onSelectDevice={handleSelectDevice}
        onAddDevice={handleAddDevice}
        rssi={meta.rssi}
        running={telemetry.running}
        isDeviceOnline={isDeviceOnline}
        activeTab={activeTab}
        onTabChange={handleTabChange}
        soundOn={soundOn}
        onToggleSound={handleToggleSound}
      />

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.16 }}
            className="fixed bottom-20 md:bottom-5 right-3 sm:right-5 left-3 sm:left-auto z-50 bg-[#111111] text-[#FFC700] border-2 border-[#FFC700] rounded-xl px-4 py-2.5 shadow-brutal text-xs font-bold text-center sm:text-left no-print"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      <main className="max-w-7xl w-full mx-auto px-3 sm:px-6 pt-4 sm:pt-6 pb-24 md:pb-8 flex-1 min-w-0">
        {activeTab === 'monitor' && (
          <div className="space-y-4 sm:space-y-5 min-w-0">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch min-w-0">
              <div className="lg:col-span-7 min-w-0">
                <ScaleStage
                  deviceName={displayName}
                  deviceId={deviceId}
                  weight={telemetry.weight}
                  target={telemetry.target}
                  presetName={telemetry.presetName}
                  cutoffOffset={telemetry.cutoffOffset}
                  running={telemetry.running}
                  hxReady={telemetry.hxReady}
                  tareDone={telemetry.tareDone}
                  isDeviceOnline={isDeviceOnline}
                  showCelebration={showCelebration}
                />
              </div>
              <div className="lg:col-span-5 min-w-0">
                <ControlDeck
                  target={telemetry.target}
                  running={telemetry.running}
                  command={command}
                  weightStream={weightStream}
                  isCommandPending={isCommandPending}
                  onAction={handleAction}
                />
              </div>
            </div>

            <PanModeCard telemetry={telemetry} onAction={handleAction} />

            <div className="brutal-card rounded-2xl p-4 sm:p-5 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2 min-w-0">
                  <Bookmark className="w-4 h-4 fill-[#FFC700] shrink-0" />
                  <span className="font-pixel text-xs sm:text-sm tracking-wide truncate">
                    PILIH CEPAT TEMPLATE
                  </span>
                </div>
                <button
                  onClick={() => handleTabChange('presets')}
                  className="text-xs font-bold flex items-center gap-1 hover:underline underline-offset-4 shrink-0"
                >
                  Kelola <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex gap-2.5 sm:gap-3 overflow-x-auto pb-1.5 akuratix-scroll">
                {quickSlots.map((slot) => {
                  const active =
                    Number(telemetry.target) === slot.target &&
                    (!telemetry.presetName || telemetry.presetName === slot.name);
                  return (
                    <button
                      key={slot.id}
                      disabled={telemetry.running}
                      onClick={() =>
                        handleAction(
                          'SET_TARGET',
                          slot.target,
                          `Template ${slot.name} (${slot.target} g)`,
                          slot.name
                        )
                      }
                      className={`min-w-[148px] sm:min-w-[165px] text-left rounded-xl p-2.5 sm:p-3 border-2 border-[#111111] transition-transform duration-100 hover:-translate-y-0.5 active:scale-[0.98] shrink-0 disabled:opacity-50 ${
                        active
                          ? 'bg-[#111111] text-[#FFC700]'
                          : 'bg-white text-[#111111] shadow-brutal-sm hover:bg-[#FFF9DB]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-mono text-[10px] sm:text-[11px] font-bold opacity-75">
                          {slot.code}
                        </span>
                        {slot.pinned && (
                          <span className="bg-[#FFC700] text-[#111111] border border-[#111111] text-[9px] font-extrabold px-1.5 rounded">
                            PIN
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-bold truncate">{slot.name}</div>
                      <div className="font-pixel text-sm mt-1">{slot.target} g</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="brutal-card rounded-xl p-3.5 sm:p-4 min-w-0">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-500 flex items-center gap-1 truncate">
                  <Zap className="w-3.5 h-3.5 text-[#111111] shrink-0" /> SIKLUS HARI INI
                </div>
                <div className="font-pixel text-xl sm:text-2xl mt-1.5">{todayStats.count}</div>
              </div>

              <div className="brutal-card rounded-xl p-3.5 sm:p-4 min-w-0">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-500 truncate">
                  TERTIMBANG HARI INI
                </div>
                <div className="font-pixel text-xl sm:text-2xl mt-1.5">
                  {todayStats.totalKg} <span className="text-xs font-sans font-bold">kg</span>
                </div>
              </div>

              <div className="brutal-card rounded-xl p-3.5 sm:p-4 min-w-0">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-500 flex items-center gap-1 truncate">
                  <Sliders className="w-3.5 h-3.5 text-[#111111] shrink-0" /> KALIBRASI / DZ
                </div>
                <div className="font-mono text-sm sm:text-lg font-extrabold mt-1.5 truncate">
                  {Number(telemetry.calFactor).toFixed(2)}{' '}
                  <span className="text-[11px] sm:text-xs text-neutral-500">
                    / {Number(telemetry.deadzone).toFixed(1)}g
                  </span>
                </div>
              </div>

              <div className="brutal-card rounded-xl p-3.5 sm:p-4 min-w-0">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-500 flex items-center gap-1 truncate">
                  <Cpu className="w-3.5 h-3.5 text-[#111111] shrink-0" /> OPERATOR &amp; IP
                </div>
                <div className="text-xs sm:text-sm font-extrabold mt-1.5 truncate">
                  {meta.username || 'operator'}
                </div>
                <div className="font-mono text-[10px] sm:text-[11px] text-neutral-500 truncate">
                  {isDeviceOnline ? meta.ip : 'Offline'}
                </div>
              </div>
            </div>

            <div className="brutal-card rounded-2xl p-4 sm:p-5 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h3 className="font-pixel text-xs sm:text-sm tracking-wide">
                  RIWAYAT TERAKHIR
                </h3>
                <button
                  onClick={() => handleTabChange('history')}
                  className="text-xs font-bold underline underline-offset-4 hover:text-neutral-600"
                >
                  Buka Rekap &amp; Export &rarr;
                </button>
              </div>

              {history.length === 0 ? (
                <div className="py-6 text-center text-neutral-400 text-xs">
                  Belum ada siklus selesai pada perangkat ini.
                </div>
              ) : (
                <>
                  <div className="space-y-2 md:hidden">
                    {history.slice(0, 5).map((item) => {
                      const badge = mapResultBadge(item.result);
                      return (
                        <div
                          key={item.id}
                          className="p-3 rounded-xl bg-[#f8f8f6] border-2 border-[#111111] flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-extrabold truncate">
                              {item.presetName || `Target ${item.target} g`}
                            </div>
                            <div className="text-[11px] text-neutral-500 mt-0.5">
                              {formatHistoryTime(item.timestamp)} &bull; {item.username || '-'}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="font-mono text-sm font-extrabold">
                              {Number(item.actual).toFixed(1)} g
                            </div>
                            <span
                              className={`inline-block mt-0.5 px-1.5 py-0.5 rounded border border-[#111111] text-[9px] font-extrabold ${badge.cls}`}
                            >
                              {badge.text}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                      <thead>
                        <tr className="border-b-2 border-[#111111] text-[10px] font-extrabold uppercase tracking-wider text-neutral-500">
                          <th className="py-2 pr-3">WAKTU</th>
                          <th className="py-2 pr-3">TEMPLATE</th>
                          <th className="py-2 pr-3">OPERATOR</th>
                          <th className="py-2 pr-3">TARGET</th>
                          <th className="py-2 pr-3">AKTUAL</th>
                          <th className="py-2">STATUS</th>
                        </tr>
                      </thead>
                      <tbody>
                        {history.slice(0, 5).map((item) => {
                          const badge = mapResultBadge(item.result);
                          return (
                            <tr key={item.id} className="border-b border-neutral-200 last:border-0">
                              <td className="py-2.5 pr-3 font-medium whitespace-nowrap">
                                {formatHistoryTime(item.timestamp)}
                              </td>
                              <td className="py-2.5 pr-3 font-bold">
                                {item.presetName || `Manual (${item.target}g)`}
                              </td>
                              <td className="py-2.5 pr-3 font-semibold">{item.username || '-'}</td>
                              <td className="py-2.5 pr-3 font-mono">{item.target} g</td>
                              <td className="py-2.5 pr-3 font-mono font-bold">
                                {Number(item.actual).toFixed(1)} g
                              </td>
                              <td className="py-2.5">
                                <span
                                  className={`px-2 py-0.5 rounded border border-[#111111] text-[10px] font-extrabold ${badge.cls}`}
                                >
                                  {badge.text}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {activeTab !== 'monitor' && (
          <Suspense fallback={<TabFallback />}>
            {activeTab === 'presets' && (
              <PresetsPanel
                deviceId={deviceId}
                presets={presets}
                telemetry={telemetry}
                onAction={handleAction}
                onNotify={showToast}
                onGoMonitor={() => handleTabChange('monitor')}
              />
            )}

            {activeTab === 'calibration' && (
              <CalibrationLab
                telemetry={telemetry}
                command={command}
                onAction={handleAction}
              />
            )}

            {activeTab === 'history' && (
              <HistoryPanel
                deviceId={deviceId}
                devicesList={devicesList}
                history={history}
                onNotify={showToast}
              />
            )}

            {activeTab === 'device' && (
              <DevicePanel
                deviceId={deviceId}
                meta={meta}
                telemetry={telemetry}
                isDeviceOnline={isDeviceOnline}
                onAction={handleAction}
              />
            )}
          </Suspense>
        )}
      </main>
    </div>
  );
}