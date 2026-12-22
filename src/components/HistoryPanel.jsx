import React, { useMemo, useState } from 'react';
import { Download, Search, Trash2, Calendar, TrendingUp, CheckCircle2, Clock } from 'lucide-react';
import { deleteHistoryItem, clearAllHistory } from '../lib/firebase';

function formatFullDateTime(epochSec) {
  if (!epochSec || epochSec < 1700000000) return 'Offline (tanpa NTP)';
  const d = new Date(epochSec * 1000);
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function mapStatusBadge(result) {
  if (result === 'TARGET_REACHED') {
    return { text: 'SELESAI', cls: 'bg-emerald-200 text-[#111111]' };
  }
  if (result === 'MANUAL_STOP') {
    return { text: 'STOP MANUAL', cls: 'bg-amber-200 text-[#111111]' };
  }
  return { text: result || 'SAFETY STOP', cls: 'bg-rose-200 text-[#111111]' };
}

export default function HistoryPanel({ deviceId, history, onNotify }) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('ALL');
  const [confirmClear, setConfirmClear] = useState(false);

  const filtered = useMemo(() => {
    const todayStr = new Date().toDateString();
    const q = search.trim().toLowerCase();

    return history.filter((item) => {
      if (statusFilter !== 'ALL' && item.result !== statusFilter) return false;
      if (dateFilter === 'TODAY') {
        if (!item.timestamp || item.timestamp < 1700000000) return false;
        if (new Date(item.timestamp * 1000).toDateString() !== todayStr) return false;
      }
      if (q) {
        const hay = `${item.username || ''} ${item.target || ''} ${item.actual || ''} ${item.result || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [history, search, statusFilter, dateFilter]);

  const stats = useMemo(() => {
    const count = filtered.length;
    const totalGram = filtered.reduce((acc, x) => acc + (Number(x.actual) || 0), 0);
    const reached = filtered.filter((x) => x.result === 'TARGET_REACHED');
    const successRate = count > 0 ? Math.round((reached.length / count) * 100) : 0;
    const avgAbsDiff =
      reached.length > 0
        ? reached.reduce((acc, x) => acc + Math.abs(Number(x.diff) || 0), 0) / reached.length
        : 0;

    return {
      count,
      totalKg: (totalGram / 1000).toFixed(2),
      successRate,
      avgAbsDiff: avgAbsDiff.toFixed(1),
    };
  }, [filtered]);

  const exportCsv = () => {
    if (filtered.length === 0) {
      onNotify('Tidak ada data untuk di-export.');
      return;
    }

    const headers = ['Waktu', 'Operator', 'Target (g)', 'Aktual (g)', 'Selisih (g)', 'Durasi (detik)', 'Status'];
    const rows = filtered.map((item) => [
      `"${formatFullDateTime(item.timestamp)}"`,
      `"${(item.username || 'operator').replace(/"/g, '""')}"`,
      Number(item.target || 0),
      Number(item.actual || 0).toFixed(1),
      Number(item.diff || 0).toFixed(1),
      Number(item.durationSec || 0).toFixed(1),
      `"${item.result || '-'}"`,
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `AkuraTix_Riwayat_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    onNotify(`Export ${filtered.length} baris ke CSV berhasil.`);
  };

  const handleClearAll = async () => {
    try {
      await clearAllHistory(deviceId);
      setConfirmClear(false);
      onNotify('Seluruh riwayat penimbangan dihapus.');
    } catch (err) {
      console.error(err);
      onNotify('Gagal menghapus riwayat.');
    }
  };

  const handleDeleteRow = async (id) => {
    try {
      await deleteHistoryItem(deviceId, id);
      onNotify('1 baris riwayat dihapus.');
    } catch (err) {
      console.error(err);
      onNotify('Gagal menghapus baris.');
    }
  };

  return (
    <div className="space-y-5">
      {/* 4 Kartu Analitik */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="brutal-card-yellow rounded-xl p-4">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#111111]/75 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" /> TOTAL SIKLUS
          </div>
          <div className="font-pixel text-2xl mt-1.5">{stats.count}</div>
        </div>

        <div className="brutal-card rounded-xl p-4">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-500 flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-[#111111]" /> TOTAL TERTIMBANG
          </div>
          <div className="font-pixel text-2xl mt-1.5">
            {stats.totalKg} <span className="text-xs font-sans font-bold">kg</span>
          </div>
        </div>

        <div className="brutal-card rounded-xl p-4">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-500 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> TARGET TERCAPAI
          </div>
          <div className="font-pixel text-2xl mt-1.5">{stats.successRate}%</div>
        </div>

        <div className="brutal-card rounded-xl p-4">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-500">
            RATA-RATA SELISIH
          </div>
          <div className="font-pixel text-2xl mt-1.5">±{stats.avgAbsDiff} g</div>
        </div>
      </div>

      {/* Filter Bar & Tabel Riwayat */}
      <div className="brutal-card rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex flex-wrap items-center gap-2 flex-1">
            {/* Search */}
            <div className="relative flex-1 min-w-[180px] max-w-xs">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari operator atau berat..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border-2 border-[#111111] text-xs font-bold outline-none bg-[#f8f8f6]"
              />
            </div>

            {/* Filter Tanggal */}
            <div className="flex items-center rounded-xl border-2 border-[#111111] overflow-hidden bg-white text-xs font-bold">
              <button
                onClick={() => setDateFilter('ALL')}
                className={`px-3 py-2 flex items-center gap-1 ${
                  dateFilter === 'ALL' ? 'bg-[#111111] text-[#FFC700]' : 'hover:bg-neutral-100'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" /> Semua
              </button>
              <button
                onClick={() => setDateFilter('TODAY')}
                className={`px-3 py-2 ${
                  dateFilter === 'TODAY' ? 'bg-[#111111] text-[#FFC700]' : 'hover:bg-neutral-100'
                }`}
              >
                Hari Ini
              </button>
            </div>

            {/* Filter Status */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border-2 border-[#111111] text-xs font-bold bg-white outline-none"
            >
              <option value="ALL">Semua Status</option>
              <option value="TARGET_REACHED">Target Tercapai</option>
              <option value="MANUAL_STOP">Stop Manual</option>
              <option value="SAFETY_STOP">Safety Stop</option>
            </select>
          </div>

          {/* Aksi Export & Hapus Semua */}
          <div className="flex items-center gap-2">
            <button
              onClick={exportCsv}
              className="brutal-btn rounded-xl px-3.5 py-2 bg-[#8EC5A2] text-[#111111] text-xs font-extrabold flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>

            {history.length > 0 &&
              (!confirmClear ? (
                <button
                  onClick={() => setConfirmClear(true)}
                  className="brutal-btn rounded-xl px-3 py-2 bg-rose-100 text-rose-800 text-xs font-extrabold flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Bersihkan
                </button>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={handleClearAll}
                    className="brutal-btn rounded-xl px-3 py-2 bg-rose-600 text-white text-xs font-extrabold"
                  >
                    Yakin Hapus Semua?
                  </button>
                  <button
                    onClick={() => setConfirmClear(false)}
                    className="px-2.5 py-2 rounded-xl border-2 border-[#111111] text-xs font-bold bg-white"
                  >
                    Batal
                  </button>
                </div>
              ))}
          </div>
        </div>

        {/* Tabel */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b-2 border-[#111111] text-[10px] font-extrabold uppercase tracking-wider text-neutral-500">
                <th className="py-2.5 pr-3">WAKTU</th>
                <th className="py-2.5 pr-3">OPERATOR</th>
                <th className="py-2.5 pr-3">TARGET</th>
                <th className="py-2.5 pr-3">AKTUAL</th>
                <th className="py-2.5 pr-3">SELISIH</th>
                <th className="py-2.5 pr-3">DURASI</th>
                <th className="py-2.5 pr-3">STATUS</th>
                <th className="py-2.5 text-right">AKSI</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-neutral-400 text-xs">
                    Tidak ada catatan riwayat yang cocok dengan filter.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => {
                  const badge = mapStatusBadge(item.result);
                  const diffNum = Number(item.diff) || 0;
                  return (
                    <tr
                      key={item.id}
                      className="border-b border-neutral-200 last:border-0 hover:bg-[#FFFDF2]"
                    >
                      <td className="py-2.5 pr-3 font-medium whitespace-nowrap text-xs">
                        {formatFullDateTime(item.timestamp)}
                      </td>
                      <td className="py-2.5 pr-3 font-bold">{item.username || '-'}</td>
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
                      <td className="py-2.5 pr-3 font-mono text-neutral-600">
                        {Number(item.durationSec || 0).toFixed(1)} dtk
                      </td>
                      <td className="py-2.5 pr-3">
                        <span
                          className={`px-2 py-0.5 rounded border border-[#111111] text-[10px] font-extrabold whitespace-nowrap ${badge.cls}`}
                        >
                          {badge.text}
                        </span>
                      </td>
                      <td className="py-2.5 text-right">
                        <button
                          onClick={() => handleDeleteRow(item.id)}
                          title="Hapus baris ini"
                          className="p-1.5 rounded-lg border border-transparent hover:border-[#111111] hover:bg-rose-100 text-neutral-500 hover:text-rose-700"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}