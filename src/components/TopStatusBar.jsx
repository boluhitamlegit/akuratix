import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  Gauge,
  Bookmark,
  Sliders,
  History,
  Cpu,
  Plus,
} from 'lucide-react';
import AkuraTixLogo from './AkuraTixLogo';

const NAV_ITEMS = [
  { id: 'monitor', label: 'Dashboard', shortLabel: 'Dashboard', icon: Gauge },
  { id: 'presets', label: 'Preset', shortLabel: 'Preset', icon: Bookmark },
  { id: 'calibration', label: 'Kalibrasi', shortLabel: 'Kalibrasi', icon: Sliders },
  { id: 'history', label: 'Riwayat', shortLabel: 'Rekap', icon: History },
  { id: 'device', label: 'Perangkat', shortLabel: 'Alat', icon: Cpu },
];

function LiveClock() {
  const [text, setText] = useState(() => {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
  });

  useEffect(() => {
    const id = setInterval(() => {
      const d = new Date();
      setText(
        `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`
      );
    }, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <span className="hidden xl:inline-block font-mono text-xs font-bold px-2.5 py-1.5 rounded-lg bg-[#f4f4f0] border border-[#111111] tabular-nums-strict whitespace-nowrap">
      {text} WIB
    </span>
  );
}

const TopStatusBar = React.memo(function TopStatusBar({
  deviceId,
  devicesList,
  onSelectDevice,
  onAddDevice,
  rssi,
  running,
  isDeviceOnline,
  activeTab,
  onTabChange,
  soundOn,
  onToggleSound,
}) {
  const handleDeviceChange = (e) => {
    const val = e.target.value;
    if (val === '__ADD__') {
      const newId = window.prompt('Masukkan ID perangkat baru (contoh: scale_02):', 'scale_02');
      if (newId && newId.trim()) {
        onAddDevice(newId.trim());
      }
      return;
    }
    onSelectDevice(val);
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-white border-b-2 border-[#111111] no-print">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2 sm:py-2.5 flex flex-wrap items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <AkuraTixLogo running={running} online={isDeviceOnline} />
            <div className="leading-tight min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-pixel text-sm sm:text-lg font-bold tracking-wide text-[#111111] truncate">
                  AKURATIX
                </span>
                <span className="hidden sm:inline-block text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-[#FFC700] border border-[#111111]">
                  IoT
                </span>
              </div>
              <div className="hidden sm:block text-[10px] font-bold tracking-[0.12em] uppercase text-neutral-500">
                PRECISION DIGITAL SCALE
              </div>
            </div>

            <div className="ml-1 sm:ml-2">
              <select
                aria-label="Pilih Perangkat"
                value={deviceId}
                onChange={handleDeviceChange}
                className="max-w-[125px] sm:max-w-[165px] px-2 sm:px-2.5 py-1.5 rounded-lg border-2 border-[#111111] bg-[#f8f8f6] text-[11px] sm:text-xs font-extrabold text-[#111111] outline-none cursor-pointer truncate"
              >
                {devicesList.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name || d.id}
                  </option>
                ))}
                <option value="__ADD__">+ Tambah Alat</option>
              </select>
            </div>
          </div>

          <nav className="hidden md:flex order-3 lg:order-2 w-full lg:w-auto items-center justify-center gap-1 p-1 rounded-xl bg-[#f4f4f0] border-2 border-[#111111]">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onTabChange(item.id)}
                  className={`relative px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold whitespace-nowrap transition-colors ${
                    active ? 'text-[#FFC700]' : 'text-[#111111] hover:bg-black/5'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="akuratixNavPill"
                      transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                      className="absolute inset-0 bg-[#111111] rounded-lg -z-0"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="order-2 lg:order-3 flex items-center gap-1.5 sm:gap-2 shrink-0">
            <LiveClock />

            <button
              onClick={onToggleSound}
              title={soundOn ? 'Matikan suara web' : 'Nyalakan suara web'}
              className={`w-8 h-8 sm:w-9 sm:h-9 rounded-lg border-2 border-[#111111] flex items-center justify-center transition-colors ${
                soundOn ? 'bg-[#FFC700]' : 'bg-white text-neutral-400'
              }`}
            >
              {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            <div
              title={isDeviceOnline ? `Wi-Fi: ${rssi} dBm` : 'ESP32 Offline'}
              className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border-2 border-[#111111] bg-white text-xs font-mono font-bold"
            >
              {isDeviceOnline ? (
                <Wifi className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <WifiOff className="w-3.5 h-3.5 text-rose-500" />
              )}
              <span>{isDeviceOnline && rssi ? `${rssi}dBm` : '--'}</span>
            </div>

            <div className="bg-[#111111] rounded-full px-2.5 sm:px-3.5 py-1.5 flex items-center gap-1.5 sm:gap-2">
              <span
                className={`w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full shrink-0 ${
                  isDeviceOnline ? 'bg-emerald-400' : 'bg-rose-500'
                }`}
              />
              <span
                className={`font-pixel text-[10px] sm:text-[11px] tracking-wider ${
                  isDeviceOnline ? 'text-[#FFC700]' : 'text-rose-400'
                }`}
              >
                {isDeviceOnline ? (running ? 'RUN' : 'ON') : 'OFF'}
              </span>
            </div>
          </div>
        </div>
      </header>

      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t-2 border-[#111111] px-1.5 pt-1.5 safe-bottom no-print">
        <div className="grid grid-cols-5 gap-1 max-w-md mx-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-colors ${
                  active
                    ? 'bg-[#111111] text-[#FFC700]'
                    : 'text-[#111111]/75 hover:bg-neutral-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="text-[10px] font-extrabold mt-0.5 leading-none truncate max-w-full">
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
});

export default TopStatusBar;