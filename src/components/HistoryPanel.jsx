import React, { useEffect, useMemo, useState } from 'react';
import { ref, onValue, query, limitToLast } from 'firebase/database';
import {
  Download,
  Search,
  Trash2,
  Copy,
  Printer,
  ChevronDown,
  ChevronUp,
  Layers,
  List,
  Clock,
  Scale,
  TrendingUp,
  CheckCircle2,
  Cpu,
  User,
  CheckSquare,
  Square,
  X,
} from 'lucide-react';
import { db, deleteHistoryItem, deleteHistoryBatch } from '../lib/firebase';

const PERIOD_OPTIONS = [
  { id: 'TODAY', label: 'Hari Ini' },
  { id: 'YESTERDAY', label: 'Kemarin' },
  { id: '7D', label: '7 Hari' },
  { id: 'MONTH', label: 'Bulan Ini' },
  { id: 'ALL', label: 'Semua' },
  { id: 'CUSTOM', label: 'Tanggal' },
];

function toDateInputValue(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatFullDateTime(epochSec) {
  if (!epochSec || epochSec < 1700000000) return 'Offline (tanpa NTP)';
  return new Date(epochSec * 1000).toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDuration(totalSec) {
  const sec = Math.max(0, Math.round(Number(totalSec) || 0));
  if (sec < 60) return `${sec} dtk`;
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) return `${h}j ${m}m`;
  return s > 0 ? `${m}m ${s}d` : `${m}m`;
}

function formatDurationShort(totalSec) {
  const sec = Math.max(0, Math.round(Number(totalSec) || 0));
  if (sec < 60) return `${sec} dtk`;
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (h > 0) return `${h} jam ${m} mnt`;
  return `${m} mnt`;
}

function mapStatusBadge(result) {
  if (result === 'TARGET_REACHED') {
    return { text: 'SELESAI', cls: 'bg-emerald-200 text-[#111111]' };
  }
  if (result === 'MANUAL_STOP') {
    return { text: 'STOP MANUAL', cls: 'bg-amber-200 text-[#111111]' };
  }
  return { text: result || 'SAFETY', cls: 'bg-rose-200 text-[#111111]' };
}

function resolveTemplateName(item) {
  const raw = String(item.presetName || '').trim();
  if (raw) return raw;
  return `Manual (${Number(item.target) || 0}g)`;
}

export default function HistoryPanel({ deviceId, devicesList = [], history = [], onNotify }) {
  const normalizedDevices = useMemo(() => {
    if (devicesList.length > 0) return devicesList;
    return [{ id: deviceId, name: deviceId }];
  }, [devicesList, deviceId]);

  const deviceNameMap = useMemo(() => {
    const map = {};
    normalizedDevices.forEach((d) => {
      map[d.id] = d.name || d.id;
    });
    return map;
  }, [normalizedDevices]);

  const [historyByDevice, setHistoryByDevice] = useState({});
  const [subTab, setSubTab] = useState('recap');
  const [deviceFilter, setDeviceFilter] = useState('ALL');
  const [period, setPeriod] = useState('TODAY');
  const [startDate, setStartDate] = useState(() => toDateInputValue(new Date()));
  const [endDate, setEndDate] = useState(() => toDateInputValue(new Date()));
  const [operatorFilter, setOperatorFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [expandedKey, setExpandedKey] = useState(null);
  const [selectMode, setSelectMode] = useState(false);
  const [selectedKeys, setSelectedKeys] = useState(() => new Set());
  const [confirmDeleteMode, setConfirmDeleteMode] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const unsubs = normalizedDevices.map((dev) => {
      const q = query(ref(db, `devices/${dev.id}/history`), limitToLast(500));
      return onValue(q, (snap) => {
        const val = snap.val();
        const rows = val
          ? Object.entries(val).map(([key, item]) => ({
              id: key,
              deviceId: dev.id,
              deviceName: dev.name || dev.id,
              ...item,
            }))
          : [];
        setHistoryByDevice((prev) => ({ ...prev, [dev.id]: rows }));
      });
    });

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [normalizedDevices]);

  const allRecords = useMemo(() => {
    const combined = [];
    const keys = Object.keys(historyByDevice);
    if (keys.length === 0 && history.length > 0) {
      history.forEach((item) => {
        combined.push({
          ...item,
          deviceId: item.deviceId || deviceId,
          deviceName: deviceNameMap[item.deviceId || deviceId] || deviceId,
        });
      });
    } else {
      normalizedDevices.forEach((dev) => {
        const list = historyByDevice[dev.id] || [];
        list.forEach((item) => {
          combined.push({
            ...item,
            deviceId: dev.id,
            deviceName: dev.name || dev.id,
          });
        });
      });
    }
    return combined.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
  }, [historyByDevice, normalizedDevices, history, deviceId, deviceNameMap]);

  const operatorsList = useMemo(() => {
    const set = new Set();
    allRecords.forEach((r) => {
      if (r.username) set.add(r.username);
    });
    return Array.from(set).sort();
  }, [allRecords]);

  const periodRange = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

    if (period === 'TODAY') {
      return {
        startMs: startOfToday.getTime(),
        endMs: endOfToday.getTime(),
        label: startOfToday.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }),
      };
    }
    if (period === 'YESTERDAY') {
      const s = new Date(startOfToday);
      s.setDate(s.getDate() - 1);
      const e = new Date(endOfToday);
      e.setDate(e.getDate() - 1);
      return {
        startMs: s.getTime(),
        endMs: e.getTime(),
        label: s.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }),
      };
    }
    if (period === '7D') {
      const s = new Date(startOfToday);
      s.setDate(s.getDate() - 6);
      return {
        startMs: s.getTime(),
        endMs: endOfToday.getTime(),
        label: '7 Hari Terakhir',
      };
    }
    if (period === 'MONTH') {
      const s = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      return {
        startMs: s.getTime(),
        endMs: endOfToday.getTime(),
        label: now.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }),
      };
    }
    if (period === 'CUSTOM') {
      const s = startDate ? new Date(`${startDate}T00:00:00`).getTime() : 0;
      const e = endDate ? new Date(`${endDate}T23:59:59.999`).getTime() : Infinity;
      return {
        startMs: s,
        endMs: e,
        label: `${startDate || '...'} s/d ${endDate || '...'}`,
      };
    }
    return { startMs: 0, endMs: Infinity, label: 'Semua Waktu' };
  }, [period, startDate, endDate]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();

    return allRecords.filter((item) => {
      if (deviceFilter !== 'ALL' && item.deviceId !== deviceFilter) return false;
      if (operatorFilter !== 'ALL' && (item.username || '') !== operatorFilter) return false;
      if (statusFilter !== 'ALL' && item.result !== statusFilter) return false;

      if (period !== 'ALL') {
        const ts = Number(item.timestamp) || 0;
        if (ts < 1700000000) return false;
        const ms = ts * 1000;
        if (ms < periodRange.startMs || ms > periodRange.endMs) return false;
      }

      if (q) {
        const tpl = resolveTemplateName(item);
        const hay = `${tpl} ${item.username || ''} ${item.deviceName || ''} ${item.target || ''} ${item.actual || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [allRecords, deviceFilter, operatorFilter, statusFilter, period, periodRange, search]);

  const summary = useMemo(() => {
    const count = filtered.length;
    const totalGram = filtered.reduce((acc, x) => acc + (Number(x.actual) || 0), 0);
    const totalDiff = filtered.reduce((acc, x) => acc + (Number(x.diff) || 0), 0);
    const totalSec = filtered.reduce((acc, x) => acc + (Number(x.durationSec) || 0), 0);
    const reached = filtered.filter((x) => x.result === 'TARGET_REACHED').length;
    const successRate = count > 0 ? Math.round((reached / count) * 100) : 0;

    return {
      count,
      totalGram,
      totalKg: (totalGram / 1000).toFixed(2),
      totalDiff,
      totalSec,
      successRate,
    };
  }, [filtered]);

  const recapGroups = useMemo(() => {
    const map = new Map();

    filtered.forEach((item) => {
      const name = resolveTemplateName(item);
      if (!map.has(name)) {
        map.set(name, {
          name,
          count: 0,
          reached: 0,
          manualStop: 0,
          safetyStop: 0,
          totalGram: 0,
          totalDiff: 0,
          totalSec: 0,
          byDevice: {},
          byOperator: {},
          items: [],
        });
      }
      const g = map.get(name);
      const actual = Number(item.actual) || 0;
      const diff = Number(item.diff) || 0;
      const dur = Number(item.durationSec) || 0;
      const devLabel = item.deviceName || item.deviceId;
      const opLabel = item.username || 'operator';

      g.count += 1;
      g.items.push({ deviceId: item.deviceId, id: item.id });
      g.totalGram += actual;
      g.totalDiff += diff;
      g.totalSec += dur;
      if (item.result === 'TARGET_REACHED') g.reached += 1;
      else if (item.result === 'MANUAL_STOP') g.manualStop += 1;
      else g.safetyStop += 1;

      g.byDevice[devLabel] = (g.byDevice[devLabel] || 0) + 1;
      if (!g.byOperator[opLabel]) g.byOperator[opLabel] = { count: 0, gram: 0 };
      g.byOperator[opLabel].count += 1;
      g.byOperator[opLabel].gram += actual;
    });

    const list = Array.from(map.values()).sort((a, b) => b.totalGram - a.totalGram);
    const maxGram = list.length > 0 ? Math.max(1, list[0].totalGram) : 1;

    return list.map((g) => ({
      ...g,
      totalKg: (g.totalGram / 1000).toFixed(2),
      avgSec: g.count > 0 ? g.totalSec / g.count : 0,
      barPct: Math.max(6, Math.round((g.totalGram / maxGram) * 100)),
    }));
  }, [filtered]);

  useEffect(() => {
    setSelectedKeys(new Set());
    setConfirmDeleteMode(null);
  }, [subTab, deviceFilter, period, startDate, endDate, operatorFilter, statusFilter, search]);

  const currentSelectableKeys = useMemo(() => {
    if (subTab === 'recap') return recapGroups.map((g) => g.name);
    return filtered.map((item) => `${item.deviceId}::${item.id}`);
  }, [subTab, recapGroups, filtered]);

  const selectedRecords = useMemo(() => {
    if (selectedKeys.size === 0) return [];
    if (subTab === 'recap') {
      const list = [];
      recapGroups.forEach((g) => {
        if (selectedKeys.has(g.name)) list.push(...g.items);
      });
      return list;
    }
    return filtered
      .filter((item) => selectedKeys.has(`${item.deviceId}::${item.id}`))
      .map((item) => ({ deviceId: item.deviceId, id: item.id }));
  }, [subTab, selectedKeys, recapGroups, filtered]);

  const allSelected =
    currentSelectableKeys.length > 0 &&
    currentSelectableKeys.every((k) => selectedKeys.has(k));

  const toggleSelectMode = () => {
    setSelectMode((prev) => {
      if (prev) {
        setSelectedKeys(new Set());
        setConfirmDeleteMode(null);
      }
      return !prev;
    });
  };

  const toggleSelectKey = (key) => {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
    setConfirmDeleteMode(null);
  };

  const toggleSelectAll = () => {
    setConfirmDeleteMode(null);
    if (allSelected) {
      setSelectedKeys(new Set());
    } else {
      setSelectedKeys(new Set(currentSelectableKeys));
    }
  };

  const handleExecuteBatchDelete = async (mode) => {
    const targets =
      mode === 'ALL'
        ? filtered.map((item) => ({ deviceId: item.deviceId, id: item.id }))
        : selectedRecords;

    if (targets.length === 0) return;

    setDeleting(true);
    try {
      await deleteHistoryBatch(targets);
      setSelectedKeys(new Set());
      setConfirmDeleteMode(null);
      setSelectMode(false);
      onNotify(`${targets.length} data riwayat berhasil dihapus.`);
    } catch (err) {
      console.error(err);
      onNotify('Gagal menghapus riwayat terpilih.');
    } finally {
      setDeleting(false);
    }
  };

  const deviceScopeLabel =
    deviceFilter === 'ALL' ? 'Semua Alat' : deviceNameMap[deviceFilter] || deviceFilter;

  const handleCopyWhatsApp = async () => {
    if (recapGroups.length === 0) {
      onNotify('Belum ada data untuk disalin.');
      return;
    }

    const lines = [
      `*REKAP PRODUKSI AKURATIX*`,
      `Periode: ${periodRange.label}`,
      `Perangkat: ${deviceScopeLabel}`,
      '',
      ...recapGroups.map((g) => {
        const diffSign = g.totalDiff >= 0 ? `+${g.totalDiff.toFixed(0)}g` : `${g.totalDiff.toFixed(0)}g`;
        return `• *${g.name}*: ${g.count} loyang | ${g.totalKg} kg | ${formatDurationShort(g.totalSec)} (selisih ${diffSign})`;
      }),
      '',
      `*TOTAL:* ${summary.count} loyang | ${summary.totalKg} kg | ${formatDurationShort(summary.totalSec)}`,
    ];

    const text = lines.join('\n');
    try {
      await navigator.clipboard.writeText(text);
      onNotify('Rekap WhatsApp disalin ke clipboard.');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      onNotify('Rekap WhatsApp disalin ke clipboard.');
    }
  };

  const handleExportCsv = () => {
    if (filtered.length === 0) {
      onNotify('Tidak ada data untuk di-export.');
      return;
    }

    let csvContent = '';
    let filename = '';
    const dateSlug = toDateInputValue(new Date());

    if (subTab === 'recap') {
      const headers = [
        'Nama Template',
        'Total Loyang',
        'Selesai',
        'Total Berat (kg)',
        'Total Berat (g)',
        'Total Selisih (g)',
        'Total Durasi',
        'Rata-rata / Loyang (dtk)',
        'Sebaran Alat',
      ];
      const rows = recapGroups.map((g) => {
        const devBreakdown = Object.entries(g.byDevice)
          .map(([k, v]) => `${k}:${v}`)
          .join('; ');
        return [
          `"${g.name.replace(/"/g, '""')}"`,
          g.count,
          g.reached,
          g.totalKg,
          g.totalGram.toFixed(1),
          g.totalDiff.toFixed(1),
          `"${formatDuration(g.totalSec)}"`,
          g.avgSec.toFixed(1),
          `"${devBreakdown}"`,
        ];
      });
      csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      filename = `AkuraTix_Rekap_${dateSlug}.csv`;
    } else {
      const headers = [
        'Waktu',
        'Perangkat',
        'Template',
        'Operator',
        'Target (g)',
        'Aktual (g)',
        'Selisih (g)',
        'Durasi (dtk)',
        'Status',
      ];
      const rows = filtered.map((item) => [
        `"${formatFullDateTime(item.timestamp)}"`,
        `"${(item.deviceName || item.deviceId).replace(/"/g, '""')}"`,
        `"${resolveTemplateName(item).replace(/"/g, '""')}"`,
        `"${(item.username || 'operator').replace(/"/g, '""')}"`,
        Number(item.target || 0),
        Number(item.actual || 0).toFixed(1),
        Number(item.diff || 0).toFixed(1),
        Number(item.durationSec || 0).toFixed(1),
        `"${item.result || '-'}"`,
      ]);
      csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      filename = `AkuraTix_LogDetail_${dateSlug}.csv`;
    }

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
    onNotify(`Export ${filename} berhasil.`);
  };

  const handleDeleteRow = async (targetDevId, rowId) => {
    try {
      await deleteHistoryItem(targetDevId, rowId);
      onNotify('1 baris riwayat dihapus.');
    } catch (err) {
      console.error(err);
      onNotify('Gagal menghapus baris.');
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5 min-w-0">
      <div className="hidden print:block border-b-2 border-[#111111] pb-3 mb-4">
        <h1 className="font-pixel text-lg">LAPORAN REKAP PRODUKSI — AKURATIX</h1>
        <p className="text-xs mt-1">
          Periode: <b>{periodRange.label}</b> &bull; Perangkat: <b>{deviceScopeLabel}</b> &bull; Dicetak:{' '}
          {new Date().toLocaleString('id-ID')}
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="brutal-card-yellow rounded-xl p-3.5 sm:p-4 min-w-0">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#111111]/75 flex items-center gap-1 truncate">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> TOTAL LOYANG
          </div>
          <div className="font-pixel text-xl sm:text-2xl mt-1.5">{summary.count}</div>
          <div className="text-[10px] sm:text-[11px] font-bold text-[#111111]/70 mt-0.5">
            {summary.successRate}% tepat target
          </div>
        </div>

        <div className="brutal-card rounded-xl p-3.5 sm:p-4 min-w-0">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-500 flex items-center gap-1 truncate">
            <Scale className="w-3.5 h-3.5 text-[#111111] shrink-0" /> TOTAL BERAT
          </div>
          <div className="font-pixel text-xl sm:text-2xl mt-1.5 truncate">
            {summary.totalKg} <span className="text-xs font-sans font-bold">kg</span>
          </div>
          <div className="font-mono text-[10px] sm:text-[11px] text-neutral-500 mt-0.5 truncate">
            {Math.round(summary.totalGram).toLocaleString('id-ID')} g
          </div>
        </div>

        <div className="brutal-card rounded-xl p-3.5 sm:p-4 min-w-0">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-500 flex items-center gap-1 truncate">
            <Clock className="w-3.5 h-3.5 text-[#111111] shrink-0" /> TOTAL DURASI
          </div>
          <div className="font-pixel text-xl sm:text-2xl mt-1.5 truncate">
            {formatDuration(summary.totalSec)}
          </div>
          <div className="text-[10px] sm:text-[11px] text-neutral-500 mt-0.5 truncate">
            {summary.count > 0
              ? `~${formatDuration(summary.totalSec / summary.count)} / loyang`
              : 'Belum ada data'}
          </div>
        </div>

        <div className="brutal-card rounded-xl p-3.5 sm:p-4 min-w-0">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-500 flex items-center gap-1 truncate">
            <TrendingUp className="w-3.5 h-3.5 text-[#111111] shrink-0" /> SELISIH / OVERFILL
          </div>
          <div
            className={`font-pixel text-xl sm:text-2xl mt-1.5 truncate ${
              Math.abs(summary.totalDiff) <= 20 ? 'text-emerald-700' : 'text-amber-700'
            }`}
          >
            {summary.totalDiff >= 0
              ? `+${summary.totalDiff.toFixed(0)}`
              : summary.totalDiff.toFixed(0)}{' '}
            <span className="text-xs font-sans font-bold">g</span>
          </div>
          <div className="text-[10px] sm:text-[11px] text-neutral-500 mt-0.5 truncate">
            Akumulasi aktual - target
          </div>
        </div>
      </div>

      <div className="brutal-card rounded-2xl p-4 sm:p-5 space-y-4 min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#f4f4f0] border-2 border-[#111111] w-full sm:w-auto">
            <button
              onClick={() => setSubTab('recap')}
              className={`px-3.5 py-2 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors ${
                subTab === 'recap' ? 'bg-[#111111] text-[#FFC700]' : 'text-[#111111] hover:bg-black/5'
              }`}
            >
              <Layers className="w-3.5 h-3.5 shrink-0" />
              <span>Rekap Template</span>
            </button>
            <button
              onClick={() => setSubTab('detail')}
              className={`px-3.5 py-2 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors ${
                subTab === 'detail' ? 'bg-[#111111] text-[#FFC700]' : 'text-[#111111] hover:bg-black/5'
              }`}
            >
              <List className="w-3.5 h-3.5 shrink-0" />
              <span>Log Detail ({filtered.length})</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleCopyWhatsApp}
              className="flex-1 sm:flex-none brutal-btn rounded-xl px-3 py-2 bg-[#FFC700] text-[#111111] text-xs font-extrabold flex items-center justify-center gap-1.5"
            >
              <Copy className="w-3.5 h-3.5 shrink-0" />
              <span>Salin WA</span>
            </button>
            <button
              onClick={handleExportCsv}
              className="flex-1 sm:flex-none brutal-btn rounded-xl px-3 py-2 bg-[#8EC5A2] text-[#111111] text-xs font-extrabold flex items-center justify-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>{subTab === 'recap' ? 'CSV Rekap' : 'CSV Detail'}</span>
            </button>
            <button
              onClick={() => window.print()}
              className="flex-1 sm:flex-none brutal-btn rounded-xl px-3 py-2 bg-white text-[#111111] text-xs font-extrabold flex items-center justify-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5 shrink-0" />
              <span>PDF A4</span>
            </button>
            <button
              onClick={toggleSelectMode}
              disabled={filtered.length === 0}
              className={`flex-1 sm:flex-none brutal-btn rounded-xl px-3 py-2 text-xs font-extrabold flex items-center justify-center gap-1.5 disabled:opacity-45 ${
                selectMode ? 'bg-[#111111] text-[#FFC700]' : 'bg-rose-100 text-rose-800'
              }`}
            >
              {selectMode ? <X className="w-3.5 h-3.5 shrink-0" /> : <Trash2 className="w-3.5 h-3.5 shrink-0" />}
              <span>{selectMode ? 'Tutup Hapus' : 'Hapus'}</span>
            </button>
          </div>
        </div>

        <div className="space-y-2.5 pt-2 border-t border-neutral-200 no-print">
          <div className="flex flex-wrap items-center gap-1.5">
            {PERIOD_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                onClick={() => setPeriod(opt.id)}
                className={`px-2.5 sm:px-3 py-1.5 rounded-lg border-2 border-[#111111] text-[11px] font-extrabold transition-colors ${
                  period === opt.id
                    ? 'bg-[#111111] text-[#FFC700]'
                    : 'bg-[#f8f8f6] text-[#111111] hover:bg-[#FFF9DB]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {period === 'CUSTOM' && (
            <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 bg-[#f8f8f6] border-2 border-[#111111] rounded-xl p-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center gap-1">
                <span className="text-[10px] font-extrabold uppercase text-neutral-500">Dari</span>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="px-2 py-1 rounded-lg border-2 border-[#111111] text-xs font-bold bg-white outline-none w-full sm:w-auto"
                />
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center gap-1">
                <span className="text-[10px] font-extrabold uppercase text-neutral-500">Sampai</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="px-2 py-1 rounded-lg border-2 border-[#111111] text-xs font-bold bg-white outline-none w-full sm:w-auto"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            <div className="relative min-w-0">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari template / operator..."
                className="w-full pl-8 pr-3 py-2 rounded-xl border-2 border-[#111111] text-xs font-bold outline-none bg-[#f8f8f6]"
              />
            </div>

            <select
              value={deviceFilter}
              onChange={(e) => setDeviceFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border-2 border-[#111111] text-xs font-bold bg-white outline-none"
            >
              <option value="ALL">Semua Alat ({normalizedDevices.length})</option>
              {normalizedDevices.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name || d.id}
                </option>
              ))}
            </select>

            <select
              value={operatorFilter}
              onChange={(e) => setOperatorFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border-2 border-[#111111] text-xs font-bold bg-white outline-none"
            >
              <option value="ALL">Semua Operator</option>
              {operatorsList.map((op) => (
                <option key={op} value={op}>
                  {op}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border-2 border-[#111111] text-xs font-bold bg-white outline-none"
            >
              <option value="ALL">Semua Status</option>
              <option value="TARGET_REACHED">Target Tercapai</option>
              <option value="MANUAL_STOP">Stop Manual</option>
              <option value="SAFETY_STOP">Safety Stop</option>
            </select>
          </div>
        </div>

        {selectMode && filtered.length > 0 && (
          <div className="rounded-xl border-2 border-[#111111] bg-rose-50 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 no-print">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={toggleSelectAll}
                className="brutal-btn rounded-lg px-2.5 py-1.5 bg-white text-[#111111] text-[11px] font-extrabold flex items-center gap-1.5"
              >
                {allSelected ? (
                  <CheckSquare className="w-3.5 h-3.5 text-[#111111]" />
                ) : (
                  <Square className="w-3.5 h-3.5 text-neutral-500" />
                )}
                <span>{allSelected ? 'Batal Pilih Semua' : `Pilih Semua (${currentSelectableKeys.length})`}</span>
              </button>

              <span className="text-[11px] font-bold text-rose-900">
                Terpilih: {selectedRecords.length} data
              </span>
            </div>

            {confirmDeleteMode ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-extrabold text-rose-900">
                  {confirmDeleteMode === 'ALL'
                    ? `Hapus semua ${filtered.length} data?`
                    : `Hapus ${selectedRecords.length} data terpilih?`}
                </span>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => handleExecuteBatchDelete(confirmDeleteMode)}
                  className="brutal-btn rounded-lg px-3 py-1.5 bg-rose-600 text-white text-[11px] font-extrabold disabled:opacity-50"
                >
                  {deleting ? 'Menghapus...' : 'Ya, Hapus'}
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setConfirmDeleteMode(null)}
                  className="px-2.5 py-1.5 rounded-lg border-2 border-[#111111] bg-white text-[11px] font-bold"
                >
                  Batal
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={selectedRecords.length === 0}
                  onClick={() => setConfirmDeleteMode('SELECTED')}
                  className="flex-1 sm:flex-none brutal-btn rounded-lg px-3 py-1.5 bg-[#111111] text-[#FFC700] text-[11px] font-extrabold disabled:opacity-40"
                >
                  Hapus Terpilih ({selectedRecords.length})
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteMode('ALL')}
                  className="flex-1 sm:flex-none brutal-btn rounded-lg px-3 py-1.5 bg-rose-600 text-white text-[11px] font-extrabold"
                >
                  Hapus Semua ({filtered.length})
                </button>
              </div>
            )}
          </div>
        )}

        {subTab === 'recap' ? (
          recapGroups.length === 0 ? (
            <div className="py-10 text-center text-neutral-400 text-xs border-2 border-dashed border-neutral-300 rounded-xl">
              Belum ada data produksi untuk periode <b>{periodRange.label}</b> ({deviceScopeLabel}).
            </div>
          ) : (
            <>
              <div className="space-y-3 md:hidden">
                {recapGroups.map((g) => {
                  const isOpen = expandedKey === g.name;
                  const isSelected = selectedKeys.has(g.name);
                  const diffText = g.totalDiff >= 0 ? `+${g.totalDiff.toFixed(0)} g` : `${g.totalDiff.toFixed(0)} g`;
                  return (
                    <div
                      key={g.name}
                      className={`rounded-xl border-2 border-[#111111] overflow-hidden ${
                        selectMode && isSelected ? 'bg-rose-50' : 'bg-[#f8f8f6]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          selectMode ? toggleSelectKey(g.name) : setExpandedKey(isOpen ? null : g.name)
                        }
                        className="w-full p-3.5 text-left"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-2.5 min-w-0">
                            {selectMode && (
                              <span className="mt-0.5 shrink-0">
                                {isSelected ? (
                                  <CheckSquare className="w-4 h-4 text-rose-600" />
                                ) : (
                                  <Square className="w-4 h-4 text-neutral-500" />
                                )}
                              </span>
                            )}
                            <div className="min-w-0">
                              <div className="text-sm font-extrabold truncate">{g.name}</div>
                              <div className="text-[11px] text-neutral-600 mt-0.5">
                                {g.count} loyang &bull; {formatDuration(g.totalSec)}
                              </div>
                            </div>
                          </div>
                          <div className="text-right shrink-0 flex items-center gap-1.5">
                            <div>
                              <div className="font-pixel text-base">{g.totalKg} kg</div>
                              <div className="font-mono text-[10px] font-bold text-neutral-500">
                                Selisih {diffText}
                              </div>
                            </div>
                            {!selectMode &&
                              (isOpen ? (
                                <ChevronUp className="w-4 h-4 shrink-0" />
                              ) : (
                                <ChevronDown className="w-4 h-4 shrink-0" />
                              ))}
                          </div>
                        </div>

                        <div className="w-full h-2 rounded-full bg-white border border-[#111111] overflow-hidden mt-2.5">
                          <div className="h-full bg-[#FFC700]" style={{ width: `${g.barPct}%` }} />
                        </div>
                      </button>

                      {!selectMode && isOpen && (
                        <div className="px-3.5 pb-3.5 pt-2 border-t border-[#111111]/15 bg-white space-y-2 text-xs">
                          <div className="flex flex-wrap gap-1.5">
                            <span className="px-2 py-0.5 rounded bg-emerald-100 border border-[#111111] text-[10px] font-extrabold">
                              Selesai: {g.reached}
                            </span>
                            {g.manualStop > 0 && (
                              <span className="px-2 py-0.5 rounded bg-amber-100 border border-[#111111] text-[10px] font-extrabold">
                                Stop: {g.manualStop}
                              </span>
                            )}
                            <span className="px-2 py-0.5 rounded bg-[#f4f4f0] border border-[#111111] text-[10px] font-bold">
                              Rata-rata: {formatDuration(g.avgSec)}/loyang
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                            <Cpu className="w-3.5 h-3.5 shrink-0 text-neutral-500" />
                            {Object.entries(g.byDevice).map(([dev, cnt]) => (
                              <span key={dev} className="font-mono font-bold bg-[#f8f8f6] px-2 py-0.5 rounded border border-neutral-300">
                                {dev}: {cnt}
                              </span>
                            ))}
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                            <User className="w-3.5 h-3.5 shrink-0 text-neutral-500" />
                            {Object.entries(g.byOperator).map(([op, info]) => (
                              <span key={op} className="bg-[#f8f8f6] px-2 py-0.5 rounded border border-neutral-300 font-semibold">
                                {op}: {info.count} ({(info.gram / 1000).toFixed(2)} kg)
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b-2 border-[#111111] text-[10px] font-extrabold uppercase tracking-wider text-neutral-500">
                      {selectMode && (
                        <th className="py-2.5 pr-2 w-8 no-print">
                          <button type="button" onClick={toggleSelectAll} className="flex items-center">
                            {allSelected ? (
                              <CheckSquare className="w-4 h-4 text-rose-600" />
                            ) : (
                              <Square className="w-4 h-4 text-neutral-500" />
                            )}
                          </button>
                        </th>
                      )}
                      <th className="py-2.5 pr-3">NAMA TEMPLATE / ADONAN</th>
                      <th className="py-2.5 pr-3 text-right">LOYANG</th>
                      <th className="py-2.5 pr-3 text-right">TOTAL BERAT</th>
                      <th className="py-2.5 pr-3 text-right">SELISIH</th>
                      <th className="py-2.5 pr-3 text-right">DURASI</th>
                      <th className="py-2.5 pr-3 text-right">RATA-RATA</th>
                      <th className="py-2.5">SEBARAN ALAT</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recapGroups.map((g) => {
                      const isOpen = expandedKey === g.name;
                      const isSelected = selectedKeys.has(g.name);
                      const diffText = g.totalDiff >= 0 ? `+${g.totalDiff.toFixed(0)} g` : `${g.totalDiff.toFixed(0)} g`;
                      return (
                        <React.Fragment key={g.name}>
                          <tr
                            onClick={() =>
                              selectMode ? toggleSelectKey(g.name) : setExpandedKey(isOpen ? null : g.name)
                            }
                            className={`border-b border-neutral-200 cursor-pointer ${
                              selectMode && isSelected ? 'bg-rose-50' : 'hover:bg-[#FFFDF2]'
                            }`}
                          >
                            {selectMode && (
                              <td className="py-3 pr-2 no-print">
                                {isSelected ? (
                                  <CheckSquare className="w-4 h-4 text-rose-600" />
                                ) : (
                                  <Square className="w-4 h-4 text-neutral-400" />
                                )}
                              </td>
                            )}
                            <td className="py-3 pr-3 min-w-[200px]">
                              <div className="flex items-center gap-1.5 font-extrabold">
                                {!selectMode &&
                                  (isOpen ? (
                                    <ChevronUp className="w-3.5 h-3.5 shrink-0 no-print" />
                                  ) : (
                                    <ChevronDown className="w-3.5 h-3.5 shrink-0 no-print" />
                                  ))}
                                <span>{g.name}</span>
                              </div>
                              <div className="w-40 h-1.5 rounded-full bg-neutral-200 overflow-hidden mt-1.5 no-print">
                                <div className="h-full bg-[#111111]" style={{ width: `${g.barPct}%` }} />
                              </div>
                            </td>
                            <td className="py-3 pr-3 text-right font-pixel text-sm">{g.count}</td>
                            <td className="py-3 pr-3 text-right font-mono font-extrabold">
                              {g.totalKg} kg
                            </td>
                            <td
                              className={`py-3 pr-3 text-right font-mono font-bold ${
                                Math.abs(g.totalDiff) <= 15 ? 'text-emerald-700' : 'text-amber-700'
                              }`}
                            >
                              {diffText}
                            </td>
                            <td className="py-3 pr-3 text-right font-mono font-bold">
                              {formatDuration(g.totalSec)}
                            </td>
                            <td className="py-3 pr-3 text-right font-mono text-neutral-600">
                              {formatDuration(g.avgSec)}
                            </td>
                            <td className="py-3">
                              <div className="flex flex-wrap gap-1">
                                {Object.entries(g.byDevice).map(([dev, cnt]) => (
                                  <span
                                    key={dev}
                                    className="px-2 py-0.5 rounded bg-[#f8f8f6] border border-[#111111] font-mono text-[10px] font-bold"
                                  >
                                    {dev} ({cnt})
                                  </span>
                                ))}
                              </div>
                            </td>
                          </tr>

                          {!selectMode && isOpen && (
                            <tr className="bg-[#f8f8f6] border-b border-neutral-200">
                              <td colSpan={7} className="py-2.5 px-4 text-xs">
                                <div className="flex flex-wrap items-center gap-4">
                                  <div>
                                    <span className="font-extrabold text-neutral-500 uppercase text-[10px] mr-2">
                                      Status:
                                    </span>
                                    <span className="font-bold text-emerald-700 mr-2">Selesai {g.reached}</span>
                                    <span className="font-bold text-amber-700 mr-2">Stop {g.manualStop}</span>
                                    {g.safetyStop > 0 && (
                                      <span className="font-bold text-rose-700">Safety {g.safetyStop}</span>
                                    )}
                                  </div>
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="font-extrabold text-neutral-500 uppercase text-[10px] mr-1">
                                      Operator:
                                    </span>
                                    {Object.entries(g.byOperator).map(([op, info]) => (
                                      <span
                                        key={op}
                                        className="px-2 py-0.5 rounded bg-white border border-[#111111] text-[11px] font-bold"
                                      >
                                        {op}: {info.count} loyang ({(info.gram / 1000).toFixed(2)} kg)
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-[#111111] bg-[#FFFDF0] font-extrabold">
                      {selectMode && <td className="no-print" />}
                      <td className="py-3 pr-3 font-pixel text-xs">TOTAL KESELURUHAN</td>
                      <td className="py-3 pr-3 text-right font-pixel text-sm">{summary.count}</td>
                      <td className="py-3 pr-3 text-right font-mono">{summary.totalKg} kg</td>
                      <td className="py-3 pr-3 text-right font-mono">
                        {summary.totalDiff >= 0
                          ? `+${summary.totalDiff.toFixed(0)} g`
                          : `${summary.totalDiff.toFixed(0)} g`}
                      </td>
                      <td className="py-3 pr-3 text-right font-mono">{formatDuration(summary.totalSec)}</td>
                      <td colSpan={2} />
                    </tr>
                  </tfoot>
                </table>
              </div>
            </>
          )
        ) : filtered.length === 0 ? (
          <div className="py-10 text-center text-neutral-400 text-xs border-2 border-dashed border-neutral-300 rounded-xl">
            Tidak ada baris log yang cocok dengan filter.
          </div>
        ) : (
          <>
            <div className="space-y-2.5 md:hidden">
              {filtered.map((item) => {
                const rowKey = `${item.deviceId}::${item.id}`;
                const isSelected = selectedKeys.has(rowKey);
                const badge = mapStatusBadge(item.result);
                const diffNum = Number(item.diff) || 0;
                return (
                  <div
                    key={rowKey}
                    onClick={() => selectMode && toggleSelectKey(rowKey)}
                    className={`p-3.5 rounded-xl border-2 border-[#111111] space-y-2 ${
                      selectMode
                        ? isSelected
                          ? 'bg-rose-50 cursor-pointer'
                          : 'bg-[#f8f8f6] cursor-pointer'
                        : 'bg-[#f8f8f6]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0">
                        {selectMode && (
                          <span className="mt-0.5 shrink-0">
                            {isSelected ? (
                              <CheckSquare className="w-4 h-4 text-rose-600" />
                            ) : (
                              <Square className="w-4 h-4 text-neutral-500" />
                            )}
                          </span>
                        )}
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold truncate">
                            {resolveTemplateName(item)}
                          </div>
                          <div className="text-[10px] text-neutral-500 mt-0.5">
                            {formatFullDateTime(item.timestamp)}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded border border-[#111111] text-[9px] font-extrabold shrink-0 ${badge.cls}`}
                      >
                        {badge.text}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-neutral-200 text-xs">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-1.5 py-0.5 rounded bg-white border border-[#111111] font-mono text-[10px] font-bold">
                          {item.deviceName}
                        </span>
                        <span className="text-[11px] font-semibold text-neutral-600">
                          {item.username || '-'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="text-right font-mono">
                          <span className="font-extrabold">{Number(item.actual).toFixed(1)}g</span>
                          <span className="text-[10px] text-neutral-500 ml-1">
                            ({diffNum >= 0 ? `+${diffNum.toFixed(1)}` : diffNum.toFixed(1)})
                          </span>
                        </div>
                        {!selectMode && (
                          <button
                            onClick={() => handleDeleteRow(item.deviceId, item.id)}
                            title="Hapus baris"
                            className="p-1.5 rounded-lg bg-white border border-[#111111] text-rose-700 no-print"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b-2 border-[#111111] text-[10px] font-extrabold uppercase tracking-wider text-neutral-500">
                    {selectMode && (
                      <th className="py-2.5 pr-2 w-8 no-print">
                        <button type="button" onClick={toggleSelectAll} className="flex items-center">
                          {allSelected ? (
                            <CheckSquare className="w-4 h-4 text-rose-600" />
                          ) : (
                            <Square className="w-4 h-4 text-neutral-500" />
                          )}
                        </button>
                      </th>
                    )}
                    <th className="py-2.5 pr-3">WAKTU</th>
                    <th className="py-2.5 pr-3">ALAT</th>
                    <th className="py-2.5 pr-3">TEMPLATE</th>
                    <th className="py-2.5 pr-3">OPERATOR</th>
                    <th className="py-2.5 pr-3">TARGET</th>
                    <th className="py-2.5 pr-3">AKTUAL</th>
                    <th className="py-2.5 pr-3">SELISIH</th>
                    <th className="py-2.5 pr-3">DURASI</th>
                    <th className="py-2.5 pr-3">STATUS</th>
                    {!selectMode && <th className="py-2.5 text-right no-print">AKSI</th>}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((item) => {
                    const rowKey = `${item.deviceId}::${item.id}`;
                    const isSelected = selectedKeys.has(rowKey);
                    const badge = mapStatusBadge(item.result);
                    const diffNum = Number(item.diff) || 0;
                    return (
                      <tr
                        key={rowKey}
                        onClick={() => selectMode && toggleSelectKey(rowKey)}
                        className={`border-b border-neutral-200 last:border-0 ${
                          selectMode
                            ? isSelected
                              ? 'bg-rose-50 cursor-pointer'
                              : 'hover:bg-rose-50/40 cursor-pointer'
                            : 'hover:bg-[#FFFDF2]'
                        }`}
                      >
                        {selectMode && (
                          <td className="py-2.5 pr-2 no-print">
                            {isSelected ? (
                              <CheckSquare className="w-4 h-4 text-rose-600" />
                            ) : (
                              <Square className="w-4 h-4 text-neutral-400" />
                            )}
                          </td>
                        )}
                        <td className="py-2.5 pr-3 font-medium whitespace-nowrap text-xs">
                          {formatFullDateTime(item.timestamp)}
                        </td>
                        <td className="py-2.5 pr-3">
                          <span className="px-2 py-0.5 rounded bg-[#f8f8f6] border border-[#111111] font-mono text-[10px] font-bold whitespace-nowrap">
                            {item.deviceName}
                          </span>
                        </td>
                        <td className="py-2.5 pr-3 font-bold">{resolveTemplateName(item)}</td>
                        <td className="py-2.5 pr-3 font-semibold">{item.username || '-'}</td>
                        <td className="py-2.5 pr-3 font-mono">{item.target} g</td>
                        <td className="py-2.5 pr-3 font-mono font-extrabold">
                          {Number(item.actual).toFixed(1)} g
                        </td>
                        <td
                          className={`py-2.5 pr-3 font-mono font-bold ${
                            Math.abs(diffNum) <= 2 ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {diffNum >= 0 ? `+${diffNum.toFixed(1)}` : diffNum.toFixed(1)} g
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-neutral-600 whitespace-nowrap">
                          {formatDuration(item.durationSec)}
                        </td>
                        <td className="py-2.5 pr-3">
                          <span
                            className={`px-2 py-0.5 rounded border border-[#111111] text-[10px] font-extrabold whitespace-nowrap ${badge.cls}`}
                          >
                            {badge.text}
                          </span>
                        </td>
                        {!selectMode && (
                          <td className="py-2.5 text-right no-print">
                            <button
                              onClick={() => handleDeleteRow(item.deviceId, item.id)}
                              title="Hapus baris ini"
                              className="p-1.5 rounded-lg border border-transparent hover:border-[#111111] hover:bg-rose-100 text-neutral-500 hover:text-rose-700"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        )}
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
  );
}