import React, { useState, useMemo } from 'react';
import {
  Plus,
  Trash2,
  Pin,
  PinOff,
  Edit3,
  Check,
  X,
  Play,
  Sparkles,
  Tag,
} from 'lucide-react';
import { savePresetItem, togglePresetPin, deletePresetItem } from '../lib/firebase';

const STARTER_PRESETS = [
  { code: 'P1', name: 'Kemasan Kecil', target: 190, pinned: true },
  { code: 'P2', name: 'Kemasan Sedang', target: 250, pinned: true },
  { code: 'P3', name: 'Standar 500g', target: 500, pinned: true },
  { code: 'P4', name: 'Kemasan Besar', target: 1000, pinned: false },
];

export default function PresetsPanel({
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
    setCode('');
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
    if (window.innerWidth < 1024) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const numTarget = Math.round(Number(target));
    if (!name.trim()) {
      onNotify('Nama template wajib diisi.');
      return;
    }
    if (!Number.isFinite(numTarget) || numTarget < 10 || numTarget > 9990) {
      onNotify('Target berat harus antara 10 - 9990 gram.');
      return;
    }

    setSaving(true);
    try {
      await savePresetItem(
        {
          code: code.trim() || `P${presets.length + 1}`,
          name: name.trim(),
          target: numTarget,
          pinned,
        },
        editingId
      );
      onNotify(editingId ? 'Template diperbarui.' : 'Template global tersimpan.');
      resetForm();
    } catch (err) {
      console.error(err);
      onNotify('Gagal menyimpan template.');
    } finally {
      setSaving(false);
    }
  };

  const handleSeedDefaults = async () => {
    setSaving(true);
    try {
      for (const item of STARTER_PRESETS) {
        await savePresetItem(item);
      }
      onNotify('4 template awal berhasil dimuat.');
    } catch (err) {
      console.error(err);
      onNotify('Gagal memuat template awal.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id, label) => {
    try {
      await deletePresetItem(id);
      if (editingId === id) resetForm();
      onNotify(`Template "${label}" dihapus.`);
    } catch (err) {
      console.error(err);
      onNotify('Gagal menghapus template.');
    }
  };

  const handleTogglePin = async (item) => {
    try {
      await togglePresetPin(item.id, !item.pinned);
    } catch (err) {
      console.error(err);
      onNotify('Gagal mengubah status PIN.');
    }
  };

  const sortedPresets = useMemo(() => {
    return [...presets].sort((a, b) => {
      if (Boolean(b.pinned) !== Boolean(a.pinned)) return b.pinned ? 1 : -1;
      return (Number(a.target) || 0) - (Number(b.target) || 0);
    });
  }, [presets]);

  const activePresetName = telemetry.presetName || '';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start min-w-0">
      <div className="lg:col-span-4 brutal-card-yellow rounded-2xl p-4 sm:p-5 min-w-0">
        <div className="flex items-start justify-between gap-2 mb-4">
          <div className="min-w-0">
            <span className="inline-block bg-[#111111] text-[#FFC700] font-pixel text-[10px] sm:text-[11px] px-2.5 py-1 rounded-md">
              {editingId ? 'EDIT TEMPLATE' : 'TEMPLATE BARU'}
            </span>
            <h2 className="font-pixel text-base sm:text-lg mt-2 truncate">
              SLOT ADONAN
            </h2>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="w-8 h-8 rounded-lg bg-white border-2 border-[#111111] flex items-center justify-center shrink-0"
              title="Batal edit"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            <div className="min-w-0">
              <label className="block text-[10px] font-extrabold uppercase tracking-wider mb-1">
                KODE
              </label>
              <input
                type="text"
                maxLength={6}
                placeholder={`P${presets.length + 1}`}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl bg-white border-2 border-[#111111] font-mono text-xs sm:text-sm font-bold uppercase outline-none"
              />
            </div>
            <div className="col-span-2 min-w-0">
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
                className="w-full px-3 py-2 rounded-xl bg-white border-2 border-[#111111] font-mono text-xs sm:text-sm font-bold outline-none"
              />
            </div>
          </div>

          <div className="min-w-0">
            <label className="block text-[10px] font-extrabold uppercase tracking-wider mb-1">
              NAMA TEMPLATE / ADONAN
            </label>
            <input
              type="text"
              maxLength={32}
              required
              placeholder="Contoh: Bolu Ketan 250g"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white border-2 border-[#111111] text-xs sm:text-sm font-bold outline-none"
            />
          </div>

          <label className="flex items-center gap-2.5 bg-white/85 border-2 border-[#111111] rounded-xl px-3 py-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={pinned}
              onChange={(e) => setPinned(e.target.checked)}
              className="w-4 h-4 accent-[#111111] shrink-0"
            />
            <span className="text-xs font-bold leading-snug">
              Sematkan (PIN) di bar cepat Dashboard
            </span>
          </label>

          <button
            type="submit"
            disabled={saving}
            className="w-full brutal-btn rounded-xl py-2.5 bg-[#111111] text-[#FFC700] font-pixel text-[11px] sm:text-xs tracking-wider flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {editingId ? <Check className="w-4 h-4 shrink-0" /> : <Plus className="w-4 h-4 shrink-0" />}
            <span>{saving ? 'MENYIMPAN...' : editingId ? 'SIMPAN PERUBAHAN' : 'TAMBAH TEMPLATE'}</span>
          </button>
        </form>
      </div>

      <div className="lg:col-span-8 brutal-card rounded-2xl p-4 sm:p-5 min-w-0">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-pixel text-xs sm:text-base tracking-wide">
                TEMPLATE GLOBAL ({sortedPresets.length})
              </h3>
              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-[#FFC700] border border-[#111111]">
                SEMUA ALAT
              </span>
            </div>
            <p className="text-[11px] sm:text-xs text-neutral-500 mt-1 leading-relaxed">
              Target aktif:{' '}
              <b className="text-[#111111] font-mono">{telemetry.target} g</b>
              {activePresetName && (
                <>
                  {' '}
                  &bull; Template:{' '}
                  <b className="text-[#111111]">{activePresetName}</b>
                </>
              )}
            </p>
          </div>

          {sortedPresets.length === 0 && (
            <button
              onClick={handleSeedDefaults}
              disabled={saving}
              className="brutal-btn rounded-xl px-3.5 py-2 bg-[#FFC700] text-[#111111] text-xs font-extrabold flex items-center gap-1.5 shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Muat 4 Template Awal
            </button>
          )}
        </div>

        {sortedPresets.length === 0 ? (
          <div className="border-2 border-dashed border-neutral-300 rounded-xl p-6 sm:p-8 text-center">
            <p className="text-xs sm:text-sm font-bold text-neutral-600">
              Belum ada template global tersimpan.
            </p>
            <p className="text-[11px] sm:text-xs text-neutral-500 mt-1">
              Buat nama adonan lewat form agar riwayat dan rekap antar alat otomatis terkelompok rapi.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {sortedPresets.map((item) => {
              const isActive =
                Number(telemetry.target) === Number(item.target) &&
                (!activePresetName || activePresetName === item.name);

              return (
                <div
                  key={item.id}
                  className={`rounded-xl p-3.5 sm:p-4 border-2 border-[#111111] transition-colors flex flex-col justify-between gap-3 min-w-0 ${
                    isActive
                      ? 'bg-[#111111] text-[#FFC700]'
                      : 'bg-[#f8f8f6] text-[#111111] shadow-brutal-sm'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 min-w-0">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`font-mono text-[10px] sm:text-[11px] font-extrabold px-2 py-0.5 rounded border ${
                            isActive
                              ? 'bg-[#FFC700] text-[#111111] border-[#FFC700]'
                              : 'bg-white text-[#111111] border-[#111111]'
                          }`}
                        >
                          {item.code || 'P'}
                        </span>
                        {item.pinned && (
                          <span className="text-[10px] font-extrabold uppercase tracking-wider opacity-80">
                            &bull; PIN
                          </span>
                        )}
                      </div>
                      <div className="text-xs sm:text-sm font-extrabold mt-2 flex items-center gap-1.5 min-w-0">
                        <Tag className="w-3.5 h-3.5 shrink-0 opacity-75" />
                        <span className="truncate">{item.name}</span>
                      </div>
                      <div className="font-pixel text-lg sm:text-xl mt-1">
                        {item.target} g
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleTogglePin(item)}
                        title={item.pinned ? 'Lepas PIN' : 'Sematkan PIN'}
                        className="w-8 h-8 rounded-lg border-2 border-[#111111] bg-white text-[#111111] flex items-center justify-center hover:bg-[#FFC700]"
                      >
                        {item.pinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        title="Edit template"
                        className="w-8 h-8 rounded-lg border-2 border-[#111111] bg-white text-[#111111] flex items-center justify-center hover:bg-[#FFC700]"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id, item.name)}
                        title="Hapus template"
                        className="w-8 h-8 rounded-lg border-2 border-[#111111] bg-rose-100 text-rose-700 flex items-center justify-center hover:bg-rose-200"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={telemetry.running}
                    onClick={async () => {
                      await onAction(
                        'SET_TARGET',
                        item.target,
                        `Template ${item.name} (${item.target} g)`,
                        item.name
                      );
                      onGoMonitor();
                    }}
                    className={`w-full rounded-lg py-2 px-3 border-2 border-[#111111] text-[11px] sm:text-xs font-extrabold flex items-center justify-center gap-1.5 disabled:opacity-45 ${
                      isActive
                        ? 'bg-[#FFC700] text-[#111111]'
                        : 'bg-[#8EC5A2] text-[#111111] hover:brightness-95'
                    }`}
                  >
                    <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                    <span className="truncate">
                      {isActive ? 'AKTIF (BUKA DASHBOARD)' : 'PAKAI TEMPLATE INI'}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}