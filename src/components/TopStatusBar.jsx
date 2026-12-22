import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Volume2, VolumeX, Wifi, WifiOff } from 'lucide-react';
import AkuraTixLogo from './AkuraTixLogo';

const NAV_ITEMS = [
  { id: 'monitor', label: 'Dashboard' },
  { id: 'presets', label: 'Preset' },
  { id: 'calibration', label: 'Kalibrasi' },
  { id: 'history', label: 'Riwayat' },
  { id: 'device', label: 'Perangkat' },
];

// Komponen jam terisolasi: hanya span kecil ini yang re-render setiap detik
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
    <span className="hidden xl:inline-block font-mono text-xs font-bold px-2.5 py-1.5 rounded-lg bg-[#f4f4f0] border border-[#111111] tabular-nums-strict">
      {text} WIB
    </span>
  );
}

const TopStatusBar = React.memo(function TopStatusBar({
  rssi,
  running,
  isDeviceOnline,
  activeTab,
  onTabChange,
  soundOn,
  onToggleSound,
}) {
  return (
    <header className="sticky top-0 z-40 bg-white border-b-2 border-[#111111]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
        {/* Kiri: Logo AX & Nama Brand */}
        <div className="flex items-center gap-3">
          <AkuraTixLogo running={running} online={isDeviceOnline} />
          <div className="leading-tight">
            <div className="flex items-center gap-2">
              <span className="font-pixel text-base sm:text-lg font-bold tracking-wide text-[#111111]">
                AKURATIX
              </span>
              <span className="hidden sm:inline-block text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-[#FFC700] border border-[#111111]">
                IoT
              </span>
            </div>
            <div className="text-[10px] font-bold tracking-[0.14em] uppercase text-neutral-500">
              PRECISION DIGITAL SCALE
            </div>
          </div>
        </div>

        {/* Tengah: Navigasi Morphing Pill */}
        <nav className="order-3 lg:order-2 w-full lg:w-auto flex items-center gap-1 p-1 rounded-xl bg-[#f4f4f0] border-2 border-[#111111] overflow-x-auto">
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

        {/* Kanan: Jam, Suara, RSSI, Status Online */}
        <div className="order-2 lg:order-3 flex items-center gap-2">
          <LiveClock />

          <button
            onClick={onToggleSound}
            title={soundOn ? 'Matikan suara web' : 'Nyalakan suara web'}
            className={`w-9 h-9 rounded-lg border-2 border-[#111111] flex items-center justify-center transition-colors ${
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

          <div className="bg-[#111111] rounded-full px-3.5 py-1.5 flex items-center gap-2">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                isDeviceOnline ? 'bg-emerald-400' : 'bg-rose-500'
              }`}
            />
            <span
              className={`font-pixel text-[11px] tracking-wider ${
                isDeviceOnline ? 'text-[#FFC700]' : 'text-rose-400'
              }`}
            >
              {isDeviceOnline ? (running ? 'RUN' : 'ONLINE') : 'OFFLINE'}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
});

export default TopStatusBar;
