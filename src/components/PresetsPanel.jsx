import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Trash2, Pin, PinOff, Edit3, Check, X, Play, Sparkles } from 'lucide-react';
import { savePresetItem, togglePresetPin, deletePresetItem } from '../lib/firebase';

const STARTER_PRESETS = [
  { code: 'P1', name: 'Kemasan Kecil', target: 190, pinned: true },
  { code: 'P2', name: 'Kemasan Sedang', target: 250, pinned: true },
  { code: 'P3', name: 'Standar 500g', target: 500, pinned: true },
  { code: 'P4', name: 'Kemasan Besar', target: 1000, pinned: false },
];

export default function PresetsPanel({
  deviceId,
  presets,
  telemetry,
  onAction,
  onNotify,
  onGoMonitor,
}) {
  const [editingId, setEditingId] = useState(null);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [target, setTarget] = useState('500');
  const [pinned, setPinned] = useState(true);
  const [saving, setSaving] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setCode(`P${presets.length + 1}`);
    setName('');
    setTarget('500');
    setPinned(true);
  };

  const startEdit = (item) => {
    setEditingId(item.id);
    setCode(item.code || 'P1');
    setName(item.name || '');
    setTarget(String(item.target || 500));
    setPinned(Boolean(item.pinned));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const numTarget = Math.round(Number(target));
    if (!name.trim()) {
      onNotify('Nama preset wajib diisi.');
      return;
    }
    if (!Number.isFinite(numTarget) || numTarget < 10 || numTarget > 9990) {
      onNotify('Target berat harus di antara 10 - 9990 gram.');
      return;
    }

    setSaving(true);
    try {
      await savePresetItem(
        deviceId,
        {
          code: code.trim() || `P${presets.length + 1}`,
          name: name.trim(),
          target: numTarget,
          pinned,
        },
        editingId
      );
      onNotify(editingId ? 'Preset diperbarui.' : 'Preset baru tersimpan di Firebase.');
      resetForm();
    } catch (err) {
      console.error(err);
      onNotify('Gagal menyimpan preset.');
    } finally {
      setSaving(false);
    }
  };

  const handleSeedDefaults = async () => {
    setSaving(true);
    try {
      for (const item of STARTER_PRESETS) {
        await savePresetItem(deviceId, item);
      }
      onNotify('4 preset bawaan berhasil dimuat ke Firebase.');
    } catch (err) {
      console.error(err);
      onNotify('Gagal memuat preset bawaan.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id, label) => {
    try {
      await deletePresetItem(deviceId, id);
      if (editingId === id) resetForm();
      onNotify(`Preset "${label}" dihapus.`);
    } catch (err) {
      console.error(err);
      onNotify('Gagal menghapus preset.');
    }
  };

  const handleTogglePin = async (item) => {
    try {
      await togglePresetPin(deviceId, item.id, !item.pinned);
    } catch (err) {
      console.error(err);
      onNotify('Gagal mengubah status PIN.');
    }
  };

  const sortedPresets = [...presets].sort((a, b) => {
    if (Boolean(b.pinned) !== Boolean(a.pinned)) return b.pinned ? 1 : -1;
    return (Number(a.target) || 0) - (Number(b.target) || 0);
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Kiri: Form Tambah / Edit Preset */}
      <div className="lg:col-span-4 brutal-card-yellow rounded-2xl p-5">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div>
            <span className="bg-[#111111] text-[#FFC700] font-pixel text-[11px] px-2.5 py-1 rounded-md">
              {editingId ? 'EDIT PRESET' : 'PRESET BARU'}
            </span>
            <h2 className="font-pixel text-lg mt-2">SLOT TARGET</h2>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="w-8 h-8 rounded-lg bg-white border-2 border-[#111111] flex items-center justify-center"
              title="Batal edit"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[10px] font-extrabold uppercase tracking-wider mb-1">
                KODE
              </label>
              <input
                type="text"
                maxLength={6}
                placeholder={`P${presets.length + 1}`}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border-2 border-[#111111] font-mono text-sm font-bold uppercase outline-none"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-[10px] font-extrabold uppercase tracking-wider mb-1">
                TARGET (GRAM)
              </label>
              <input
                type="number"
                min={10}
                max={9990}
                step={1}
                required
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border-2 border-[#111111] font-mono text-sm font-bold outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-extrabold uppercase tracking-wider mb-1">
              NAMA SLOT / PRODUK
            </label>
            <input
              type="text"
              maxLength={32}
              required
              placeholder="Contoh: Adonan Kue 250g"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white border-2 border-[#111111] text-sm font-bold outline-none"
            />
          </div>

          <label className="flex items-center gap-2.5 bg-white/85 border-2 border-[#111111] rounded-xl px-3 py-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={pinned}
              onChange={(e) => setPinned(e.target.checked)}
              className="w-4 h-4 accent-[#111111]"
            />
            <span className="text-xs font-bold">Sematkan (PIN) di bar cepat Kokpit</span>
          </label>

          <button
            type="submit"
            disabled={saving}
            className="w-full brutal-btn rounded-xl py-2.5 bg-[#111111] text-[#FFC700] font-pixel text-xs tracking-wider flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {editingId ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {saving ? 'MENYIMPAN...' : editingId ? 'SIMPAN PERUBAHAN' : 'TAMBAH PRESET'}
          </button>
        </form>
      </div>

      {/* Kanan: Daftar Slot Tersimpan di Firebase */}
      <div className="lg:col-span-8 brutal-card rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="font-pixel text-sm sm:text-base tracking-wide">
              DAFTAR PRESET CLOUD ({sortedPresets.length})
            </h3>
            <p className="text-xs text-neutral-500 mt-0.5">
              Sinkron otomatis antara HP dan laptop via Firebase. Target aktif saat ini:{' '}
              <b className="text-[#111111] font-mono">{telemetry.target} g</b>
            </p>
          </div>

          {sortedPresets.length === 0 && (
            <button
              onClick={handleSeedDefaults}
              disabled={saving}
              className="brutal-btn rounded-xl px-3.5 py-2 bg-[#FFC700] text-[#111111] text-xs font-extrabold flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Muat 4 Preset Awal
            </button>
          )}
        </div>

        {sortedPresets.length === 0 ? (
          <div className="border-2 border-dashed border-neutral-300 rounded-xl p-8 text-center">
            <p className="text-sm font-bold text-neutral-600">
              Belum ada preset tersimpan di Firebase.
            </p>
            <p className="text-xs text-neutral-500 mt-1">
              Tambahkan lewat form di samping atau klik <b>Muat 4 Preset Awal</b> untuk memulai cepat.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {sortedPresets.map((item) => {
              const isActive = Number(telemetry.target) === Number(item.target);
              return (
                <motion.div
                  key={item.id}
                  layout
                  className={`rounded-xl p-4 border-2 border-[#111111] transition-colors flex flex-col justify-between gap-3 ${
                    isActive
                      ? 'bg-[#111111] text-[#FFC700]'
                      : 'bg-[#f8f8f6] text-[#111111] shadow-brutal-sm'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-mono text-[11px] font-extrabold px-2 py-0.5 rounded border ${
                            isActive
                              ? 'bg-[#FFC700] text-[#111111] border-[#FFC700]'
                              : 'bg-white text-[#111111] border-[#111111]'
                          }`}
                        >
                          {item.code || 'P'}
                        </span>
                        {item.pinned && (
                          <span className="text-[10px] font-extrabold uppercase tracking-wider opacity-80">
                            • PIN
                          </span>
                        )}
                      </div>
                      <div className="text-sm font-extrabold mt-2 truncate">{item.name}</div>
                      <div className="font-pixel text-xl mt-0.5">{item.target} g</div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => handleTogglePin(item)}
                        title={item.pinned ? 'Lepas PIN' : 'Sematkan PIN'}
                        className="w-8 h-8 rounded-lg border-2 border-[#111111] bg-white text-[#111111] flex items-center justify-center hover:bg-[#FFC700]"
                      >
                        {item.pinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        onClick={() => startEdit(item)}
                        title="Edit preset"
                        className="w-8 h-8 rounded-lg border-2 border-[#111111] bg-white text-[#111111] flex items-center justify-center hover:bg-[#FFC700]"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(item.id, item.name)}
                        title="Hapus preset"
                        className="w-8 h-8 rounded-lg border-2 border-[#111111] bg-rose-100 text-rose-700 flex items-center justify-center hover:bg-rose-200"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <button
                    disabled={telemetry.running}
                    onClick={async () => {
                      await onAction('SET_TARGET', item.target, `Target diset ke ${item.target} g (${item.name})`);
                      onGoMonitor();
                    }}
                    className={`w-full rounded-lg py-2 px-3 border-2 border-[#111111] text-xs font-extrabold flex items-center justify-center gap-1.5 disabled:opacity-45 ${
                      isActive
                        ? 'bg-[#FFC700] text-[#111111]'
                        : 'bg-[#8EC5A2] text-[#111111] hover:brightness-95'
                    }`}
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    {isActive ? 'SEDANG AKTIF (BUKA KOKPIT)' : 'PAKAI TARGET INI'}
                  </button>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}