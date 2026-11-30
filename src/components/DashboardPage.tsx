import { useMemo, useState } from 'react';
import {
  MessageSquareHeart,
  TrendingUp,
  Smile,
  Users,
  ArrowRight,
} from 'lucide-react';
import type { AnalysisHistoryItem, PageId } from '../types/vibecheck';
import { StatusBadge } from './StatusBadge';

interface DashboardPageProps {
  history: AnalysisHistoryItem[];
  onNavigate: (page: PageId) => void;
  onSelectHistoryItem: (item: AnalysisHistoryItem) => void;
}

const MOOD_PALETTE: Record<string, { bar: string; track: string }> = {
  'Antusias & Hangat': { bar: '#DB2777', track: '#FCE7F0' },
  'Santai / Ramah': { bar: '#16A34A', track: '#DCFCE7' },
  'Sibuk / Lelah': { bar: '#D97706', track: '#FEF3C7' },
  'Dingin / Dry Text': { bar: '#64748B', track: '#F1F5F9' },
  'Bad Mood / Sensitif': { bar: '#BE123C', track: '#FFE4E6' },
};

export function DashboardPage({
  history,
  onNavigate,
  onSelectHistoryItem,
}: DashboardPageProps) {
  const [hoveredBarIndex, setHoveredBarIndex] = useState<number | null>(null);

  const stats = useMemo(() => {
    const total = history.length;
    if (total === 0) {
      return {
        total: 0,
        avgScore: 0,
        topMood: '-',
        topMoodCount: 0,
        topContact: '-',
        topContactCount: 0,
        moodDistribution: [] as { mood: string; count: number; pct: number }[],
        recentComparison: [] as AnalysisHistoryItem[],
      };
    }

    const avgScore = Math.round(
      history.reduce((sum, item) => sum + (item.skor_ketertarikan || 0), 0) /
        total
    );

    const moodCounts = new Map<string, number>();
    const contactCounts = new Map<string, number>();

    for (const item of history) {
      const m = item.mood_terdeteksi || 'Santai / Ramah';
      moodCounts.set(m, (moodCounts.get(m) || 0) + 1);

      const c = item.nama_kontak || 'Tanpa Nama';
      contactCounts.set(c, (contactCounts.get(c) || 0) + 1);
    }

    const sortedMoods = [...moodCounts.entries()].sort((a, b) => b[1] - a[1]);
    const sortedContacts = [...contactCounts.entries()].sort(
      (a, b) => b[1] - a[1]
    );

    const moodDistribution = sortedMoods.map(([mood, count]) => ({
      mood,
      count,
      pct: Math.round((count / total) * 100),
    }));

    const recentComparison = history.slice(0, 8).reverse();

    return {
      total,
      avgScore,
      topMood: sortedMoods[0]?.[0] || '-',
      topMoodCount: sortedMoods[0]?.[1] || 0,
      topContact: sortedContacts[0]?.[0] || '-',
      topContactCount: sortedContacts[0]?.[1] || 0,
      moodDistribution,
      recentComparison,
    };
  }, [history]);

  if (history.length === 0) {
    return (
      <div className="bg-white border border-[#EFE4EA] rounded-2xl p-12 text-center max-w-2xl mx-auto mt-4 space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-[#FDF2F7] border border-[#F9A8D4]/50 text-[#9D174D] flex items-center justify-center mx-auto">
          <TrendingUp className="w-7 h-7" aria-hidden="true" />
        </div>
        <h2 className="font-display font-bold text-xl text-[#2A1124]">
          Belum Ada Data Tren Vibe
        </h2>
        <p className="text-sm text-[#6E4F64] leading-relaxed">
          Setelah Anda melakukan pemindaian chat dan menyimpannya ke Riwayat &
          Sheets, ringkasan statistik, grafik mood, dan perbandingan skor akan
          otomatis muncul di sini.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('scanner')}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#4A1942] text-white text-sm font-semibold hover:bg-[#612357] transition-colors"
        >
          <span>Mulai Scan Chat Pertama</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 4 Summary Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-[#EFE4EA] rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-[#6E4F64]">
            <span>Total Chat Dianalisis</span>
            <MessageSquareHeart
              className="w-4 h-4 text-[#BE185D]"
              aria-hidden="true"
            />
          </div>
          <div className="font-mono tabular-nums text-3xl font-bold text-[#2A1124]">
            {stats.total}
          </div>
          <div className="text-xs text-[#7D5871]">
            Tercatat di Riwayat & Sheets
          </div>
        </div>

        <div className="bg-white border border-[#EFE4EA] rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-[#6E4F64]">
            <span>Rata-rata Skor Ketertarikan</span>
            <TrendingUp className="w-4 h-4 text-[#4A1942]" aria-hidden="true" />
          </div>
          <div className="font-mono tabular-nums text-3xl font-bold text-[#2A1124]">
            {stats.avgScore}%
          </div>
          <div className="text-xs text-[#7D5871]">
            Dari seluruh sesi tersimpan
          </div>
        </div>

        <div className="bg-white border border-[#EFE4EA] rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-[#6E4F64]">
            <span>Mood Paling Sering Muncul</span>
            <Smile className="w-4 h-4 text-[#DB2777]" aria-hidden="true" />
          </div>
          <div className="font-display font-bold text-lg text-[#2A1124] truncate">
            {stats.topMood}
          </div>
          <div className="text-xs text-[#7D5871] font-mono tabular-nums">
            Muncul pada {stats.topMoodCount} analisis
          </div>
        </div>

        <div className="bg-white border border-[#EFE4EA] rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-[#6E4F64]">
            <span>Kontak Paling Sering Dicek</span>
            <Users className="w-4 h-4 text-[#4A1942]" aria-hidden="true" />
          </div>
          <div className="font-display font-bold text-lg text-[#2A1124] truncate">
            {stats.topContact}
          </div>
          <div className="text-xs text-[#7D5871] font-mono tabular-nums">
            {stats.topContactCount} sesi pemeriksaan
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Mood Distribution Chart */}
        <section className="lg:col-span-5 bg-white border border-[#EFE4EA] rounded-2xl p-6 space-y-5">
          <div>
            <h2 className="font-display font-bold text-base text-[#2A1124]">
              Distribusi Mood Terdeteksi
            </h2>
            <p className="text-xs text-[#7D5871] mt-1">
              Proporsi suasana hati lawan bicara across semua log tersimpan.
            </p>
          </div>

          <div className="space-y-4">
            {stats.moodDistribution.map((entry) => {
              const colors = MOOD_PALETTE[entry.mood] ?? {
                bar: '#4A1942',
                track: '#F4E9EF',
              };
              return (
                <div key={entry.mood} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#2A1124]">
                      {entry.mood}
                    </span>
                    <span className="font-mono tabular-nums text-[#6E4F64]">
                      {entry.count} ({entry.pct}%)
                    </span>
                  </div>
                  <div
                    className="h-3 w-full rounded-full overflow-hidden"
                    style={{ backgroundColor: colors.track }}
                  >
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.max(entry.pct, 4)}%`,
                        backgroundColor: colors.bar,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Interest Score Comparison Chart */}
        <section className="lg:col-span-7 bg-white border border-[#EFE4EA] rounded-2xl p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display font-bold text-base text-[#2A1124]">
                Perbandingan Skor Ketertarikan
              </h2>
              <p className="text-xs text-[#7D5871] mt-1">
                Perkembangan persentase sinyal ketertarikan pada analisis
                terbaru.
              </p>
            </div>
            {hoveredBarIndex !== null &&
              stats.recentComparison[hoveredBarIndex] && (
                <div className="text-right text-xs">
                  <div className="font-semibold text-[#4A1942]">
                    {stats.recentComparison[hoveredBarIndex].nama_kontak}
                  </div>
                  <div className="font-mono tabular-nums text-[#BE185D]">
                    {stats.recentComparison[hoveredBarIndex].skor_ketertarikan}%
                    ·{' '}
                    {stats.recentComparison[hoveredBarIndex].mood_terdeteksi}
                  </div>
                </div>
              )}
          </div>

          <div className="h-56 pt-4 flex items-end gap-3 border-b border-[#EFE4EA] pb-2">
            {stats.recentComparison.map((item, idx) => {
              const heightPct = Math.max(8, item.skor_ketertarikan);
              const isHigh = item.skor_ketertarikan >= 74;
              const isMid =
                item.skor_ketertarikan >= 54 && item.skor_ketertarikan < 74;
              const barColor = isHigh
                ? '#15803D'
                : isMid
                ? '#BE185D'
                : '#4A1942';

              return (
                <button
                  key={item.id_analisis}
                  type="button"
                  onMouseEnter={() => setHoveredBarIndex(idx)}
                  onMouseLeave={() => setHoveredBarIndex(null)}
                  onFocus={() => setHoveredBarIndex(idx)}
                  onClick={() => onSelectHistoryItem(item)}
                  className="flex-1 h-full flex flex-col justify-end items-center gap-2 group focus:outline-none"
                  title={`${item.nama_kontak}: ${item.skor_ketertarikan}%`}
                >
                  <span className="font-mono tabular-nums text-[11px] font-semibold text-[#4A1942]">
                    {item.skor_ketertarikan}%
                  </span>
                  <div className="w-full max-w-[44px] h-36 bg-[#FAF4F7] rounded-t-lg flex items-end overflow-hidden border border-[#EFE4EA]">
                    <div
                      className="w-full rounded-t-md transition-opacity duration-150 group-hover:opacity-85"
                      style={{
                        height: `${heightPct}%`,
                        backgroundColor: barColor,
                      }}
                    />
                  </div>
                  <span className="text-[11px] font-medium text-[#6E4F64] truncate max-w-full">
                    {item.nama_kontak.split(' ')[0]}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* 5 Recent Analyses */}
      <section className="bg-white border border-[#EFE4EA] rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-base text-[#2A1124]">
              5 Analisis Terbaru
            </h2>
            <p className="text-xs text-[#7D5871] mt-0.5">
              Klik baris untuk melihat rincian Green Flags, Red Flags, dan saran
              balasan.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="text-xs font-semibold text-[#BE185D] hover:text-[#831843] inline-flex items-center gap-1 whitespace-nowrap"
          >
            <span>Lihat Semua Riwayat</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="divide-y divide-[#EFE4EA]">
          {history.slice(0, 5).map((item) => (
            <button
              key={item.id_analisis}
              type="button"
              onClick={() => onSelectHistoryItem(item)}
              className="w-full text-left py-4 first:pt-2 last:pb-1 hover:bg-[#FDF8FA] px-2 -mx-2 rounded-xl transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-3"
            >
              <div className="space-y-1 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-sm text-[#2A1124]">
                    {item.nama_kontak}
                  </span>
                  <span className="text-xs text-[#7D5871]">·</span>
                  <span className="text-xs text-[#6E4F64]">
                    {item.konteks_hubungan}
                  </span>
                  <span className="text-xs text-[#7D5871]">·</span>
                  <span className="text-xs font-mono tabular-nums text-[#7D5871]">
                    {item.waktu_analisis}
                  </span>
                </div>
                <p className="text-xs text-[#593A4F] line-clamp-2 leading-relaxed">
                  {item.ringkasan_analisis}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <StatusBadge
                  value={item.mood_terdeteksi}
                  variant="mood"
                  size="sm"
                />
                <span className="font-mono tabular-nums text-sm font-bold text-[#4A1942] min-w-[42px] text-right">
                  {item.skor_ketertarikan}%
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
