import React, { useEffect, useState } from 'react';
import { Wifi, WifiOff, User, Radio, Cpu, HardDrive, Check, AlertTriangle } from 'lucide-react';

function getSignalBars(rssi, online) {
  if (!online || !rssi) return 0;
  if (rssi >= -60) return 4;
  if (rssi >= -70) return 3;
  if (rssi >= -80) return 2;
  return 1;
}

export default function DevicePanel({
  deviceId,
  meta,
  telemetry,
  isDeviceOnline,
  onAction,
}) {
  const [usernameInput, setUsernameInput] = useState(meta.username || 'operator');
  const [confirmAP, setConfirmAP] = useState(false);

  useEffect(() => {
    if (meta.username) setUsernameInput(meta.username);
  }, [meta.username]);

  const bars = getSignalBars(meta.rssi, isDeviceOnline);
  const lastSeenText =
    meta.lastSeen && meta.lastSeen > 1700000000
      ? new Date(meta.lastSeen * 1000).toLocaleString('id-ID')
      : isDeviceOnline
      ? 'Baru saja (tanpa NTP)'
      : 'Belum pernah terhubung';

  const handleSaveUser = (e) => {
    e.preventDefault();
    const clean = usernameInput.trim();
    if (!clean) return;
    onAction('SET_USERNAME', 0, `Username diubah ke "${clean}"`, clean);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Kiri: Diagnostik Perangkat & Sinyal */}
      <div className="lg:col-span-7 space-y-5">
        <div className="brutal-card-yellow rounded-2xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <span className="bg-[#111111] text-[#FFC700] font-pixel text-[11px] px-2.5 py-1 rounded-md">
                HARDWARE TELEMETRY
              </span>
              <h2 className="font-pixel text-xl mt-2">
                {(meta.deviceName || 'AKURATIX-01').toUpperCase()}
              </h2>
            </div>

            {/* 4-Bar Signal Meter */}
            <div className="bg-white border-2 border-[#111111] rounded-xl px-3.5 py-2 shadow-brutal-sm flex items-center gap-3">
              <div className="flex items-end gap-1 h-5">
                {[1, 2, 3, 4].map((lvl) => (
                  <div
                    key={lvl}
                    style={{ height: `${lvl * 25}%` }}
                    className={`w-1.5 rounded-sm border border-[#111111] transition-colors ${
                      lvl <= bars ? 'bg-emerald-500' : 'bg-neutral-200'
                    }`}
                  />
                ))}
              </div>
              <div className="leading-tight">
                <div className="font-mono text-xs font-extrabold">
                  {isDeviceOnline && meta.rssi ? `${meta.rssi} dBm` : 'OFFLINE'}
                </div>
                <div className="text-[10px] text-neutral-500 font-bold">Wi-Fi RSSI</div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-white border-2 border-[#111111] rounded-xl p-3.5">
              <div className="text-[10px] font-extrabold uppercase text-neutral-500 flex items-center gap-1.5">
                {isDeviceOnline ? (
                  <Wifi className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <WifiOff className="w-3.5 h-3.5 text-rose-500" />
                )}
                ALAMAT IP LOKAL
              </div>
              <div className="font-mono text-base font-extrabold mt-1">
                {isDeviceOnline && meta.ip ? meta.ip : 'Terputus'}
              </div>
            </div>

            <div className="bg-white border-2 border-[#111111] rounded-xl p-3.5">
              <div className="text-[10px] font-extrabold uppercase text-neutral-500 flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5" /> ID PERANGKAT &amp; SENSOR
              </div>
              <div className="font-mono text-sm font-extrabold mt-1">
                {deviceId} • {telemetry.hxReady ? 'HX711 OK' : 'HX711 ERR'}
              </div>
            </div>

            <div className="bg-white border-2 border-[#111111] rounded-xl p-3.5 sm:col-span-2">
              <div className="text-[10px] font-extrabold uppercase text-neutral-500 flex items-center gap-1.5">
                <HardDrive className="w-3.5 h-3.5" /> HEARTBEAT TERAKHIR &amp; OFFLINE-FIRST
              </div>
              <div className="text-xs font-bold mt-1">{lastSeenText}</div>
              <p className="text-[11px] text-neutral-600 mt-1">
                Konfigurasi kalibrasi, deadzone, cutoff, dan target tersimpan permanen di NVS
                ESP32. Riwayat saat offline ditampung di LittleFS dan auto-sync saat online.
              </p>
            </div>
          </div>
        </div>

        {/* Panduan Tombol Fisik ESP32 */}
        <div className="brutal-card rounded-2xl p-5">
          <h3 className="font-pixel text-sm mb-3">PANDUAN TOMBOL FISIK DI MESIN</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            {[
              { btn: 'TARE (GPIO 25)', desc: 'Nolkan timbangan (Set 0) saat status STOP.' },
              { btn: 'UP / DOWN (GPIO 26/27)', desc: 'Tekan ±10 g atau tahan untuk ubah target cepat.' },
              { btn: 'START / STOP (GPIO 32)', desc: 'Mulai siklus otomatis atau Emergency Stop kapan saja.' },
              { btn: 'TAHAN TARE + DOWN (4 dtk)', desc: 'Paksa buka Hotspot SmartScale-Setup tanpa laptop.' },
            ].map((row) => (
              <div
                key={row.btn}
                className="bg-[#f8f8f6] border-2 border-[#111111] rounded-xl p-3"
              >
                <div className="font-mono font-extrabold text-[11px] text-[#111111]">
                  {row.btn}
                </div>
                <div className="text-neutral-600 mt-1">{row.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Kanan: Ubah Operator & Mode Hotspot AP */}
      <div className="lg:col-span-5 space-y-5">
        {/* Form Operator */}
        <div className="brutal-card rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-2">
            <User className="w-4 h-4" />
            <h3 className="font-pixel text-sm">OPERATOR AKTIF</h3>
          </div>
          <p className="text-xs text-neutral-600 mb-4">
            Nama ini disimpan ke NVS ESP32 dan otomatis tercatat di setiap baris riwayat
            penimbangan.
          </p>

          <form onSubmit={handleSaveUser} className="space-y-3">
            <input
              type="text"
              maxLength={30}
              value={usernameInput}
              onChange={(e) => setUsernameInput(e.target.value)}
              placeholder="Nama operator..."
              className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#111111] text-sm font-bold outline-none bg-[#f8f8f6]"
            />
            <button
              type="submit"
              className="w-full brutal-btn rounded-xl py-2.5 bg-[#111111] text-[#FFC700] text-xs font-extrabold flex items-center justify-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              Simpan Username ke ESP32
            </button>
          </form>
        </div>

        {/* Paksa Hotspot Captive Portal */}
        <div className="brutal-card rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-2">
            <Radio className="w-4 h-4 text-rose-600" />
            <h3 className="font-pixel text-sm">GANTI WI-FI / HOTSPOT AP</h3>
          </div>
          <p className="text-xs text-neutral-600 mb-4">
            Aktifkan mode Access Point <b>SmartScale-Setup</b> dari jarak jauh untuk mengganti
            jaringan Wi-Fi lewat halaman Captive Portal (<code>192.168.4.1</code>).
          </p>

          {!confirmAP ? (
            <button
              disabled={telemetry.running}
              onClick={() => setConfirmAP(true)}
              className="w-full brutal-btn rounded-xl py-2.5 bg-[#EA9498] text-[#111111] text-xs font-extrabold disabled:opacity-45"
            >
              Aktifkan Mode Hotspot AP
            </button>
          ) : (
            <div className="space-y-2.5 bg-rose-50 border-2 border-[#111111] rounded-xl p-3">
              <div className="flex items-start gap-2 text-xs text-rose-900 font-bold">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  ESP32 akan memutus Wi-Fi saat ini dan memancarkan hotspot{' '}
                  <b>SmartScale-Setup</b>. Lanjutkan?
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => {
                    onAction('START_AP', 0, 'Perintah Hotspot SmartScale-Setup dikirim');
                    setConfirmAP(false);
                  }}
                  className="brutal-btn rounded-lg py-2 bg-rose-600 text-white text-xs font-extrabold"
                >
                  Ya, Buka Hotspot
                </button>
                <button
                  onClick={() => setConfirmAP(false)}
                  className="rounded-lg py-2 border-2 border-[#111111] bg-white text-xs font-bold"
                >
                  Batal
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}