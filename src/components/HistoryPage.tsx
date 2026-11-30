import { useMemo, useState } from 'react';
import {
  Search,
  Eye,
  Trash2,
  History as HistoryIcon,
  ArrowRight,
} from 'lucide-react';
import type { AnalysisHistoryItem, PageId } from '../types/vibecheck';
import { StatusBadge } from './StatusBadge';

interface HistoryPageProps {
  history: AnalysisHistoryItem[];
  onSelectHistoryItem: (item: AnalysisHistoryItem) => void;
  onDeleteHistoryItem: (item: AnalysisHistoryItem) => Promise<void>;
  onNavigate: (page: PageId) => void;
}

export function HistoryPage({
  history,
  onSelectHistoryItem,
  onDeleteHistoryItem,
  onNavigate,
}: HistoryPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [contactFilter, setContactFilter] = useState('ALL');
  const [levelFilter, setLevelFilter] = useState('ALL');
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(
    null
  );

  const uniqueContacts = useMemo(() => {
    const set = new Set<string>();
    for (const item of history) {
      if (item.nama_kontak) set.add(item.nama_kontak);
    }
    return [...set].sort();
  }, [history]);

  const uniqueLevels = useMemo(() => {
    return [
      'Sinyal Kuat (Tertarik)',
      'Ramah / Masih Penjajakan',
      'Netral / Sebatas Teman',
      'Minim Sinyal / Pasif',
    ];
  }, []);

  const filteredHistory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return history.filter((item) => {
      if (contactFilter !== 'ALL' && item.nama_kontak !== contactFilter) {
        return false;
      }
      if (levelFilter !== 'ALL' && item.level_ketertarikan !== levelFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.nama_kontak.toLowerCase().includes(q) ||
        item.mood_terdeteksi.toLowerCase().includes(q) ||
        item.konteks_hubungan.toLowerCase().includes(q) ||
        item.ringkasan_analisis.toLowerCase().includes(q)
      );
    });
  }, [history, searchQuery, contactFilter, levelFilter]);

  if (history.length === 0) {
    return (
      <div className="bg-white border border-[#EFE4EA] rounded-2xl p-12 text-center max-w-2xl mx-auto mt-4 space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-[#FDF2F7] border border-[#F9A8D4]/50 text-[#9D174D] flex items-center justify-center mx-auto">
          <HistoryIcon className="w-7 h-7" aria-hidden="true" />
        </div>
        <h2 className="font-display font-bold text-xl text-[#2A1124]">
          Riwayat Analisis Masih Kosong
        </h2>
        <p className="text-sm text-[#6E4F64] leading-relaxed">
          Belum ada hasil analisis yang tersimpan di Google Sheets maupun cache
          lokal. Mulai pindai percakapan di Chat Vibe Scanner lalu simpan
          hasilnya.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('scanner')}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#4A1942] text-white text-sm font-semibold hover:bg-[#612357] transition-colors"
        >
          <span>Buka Chat Vibe Scanner</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Filter & Search Bar */}
      <section
        className="bg-white border border-[#EFE4EA] rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center gap-3.5"
        aria-label="Filter Riwayat Analisis"
      >
        <div className="relative flex-1 min-w-0">
          <Search
            className="w-4 h-4 text-[#8B6A7F] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama kontak, mood, atau kata kunci ringkasan..."
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#FDFBFC] border border-[#E5D4DE] rounded-xl text-[#2A1124] placeholder:text-[#A38498] focus:outline-none focus:border-[#BE185D] focus:ring-2 focus:ring-[#FCE7F0]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex items-center gap-3 shrink-0">
          <select
            aria-label="Filter berdasarkan nama kontak"
            value={contactFilter}
            onChange={(e) => setContactFilter(e.target.value)}
            className="px-3.5 py-2.5 text-xs font-medium bg-[#FDFBFC] border border-[#E5D4DE] rounded-xl text-[#2A1124] focus:outline-none focus:border-[#BE185D]"
          >
            <option value="ALL">Semua Kontak</option>
            {uniqueContacts.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter berdasarkan level ketertarikan"
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
            className="px-3.5 py-2.5 text-xs font-medium bg-[#FDFBFC] border border-[#E5D4DE] rounded-xl text-[#2A1124] focus:outline-none focus:border-[#BE185D]"
          >
            <option value="ALL">Semua Level Ketertarikan</option>
            {uniqueLevels.map((lvl) => (
              <option key={lvl} value={lvl}>
                {lvl}
              </option>
            ))}
          </select>

          {(searchQuery || contactFilter !== 'ALL' || levelFilter !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setContactFilter('ALL');
                setLevelFilter('ALL');
              }}
              className="px-3 py-2 text-xs font-semibold text-[#BE185D] hover:bg-[#FDF2F7] rounded-xl transition-colors whitespace-nowrap"
            >
              Reset Filter
            </button>
          )}
        </div>
      </section>

      {/* Table Card */}
      <section className="bg-white border border-[#EFE4EA] rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#EFE4EA] flex items-center justify-between">
          <h2 className="font-display font-bold text-base text-[#2A1124]">
            Log Pemeriksaan Chat
          </h2>
          <span className="text-xs font-mono tabular-nums text-[#7D5871]">
            Menampilkan {filteredHistory.length} dari {history.length} data
          </span>
        </div>

        {filteredHistory.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#6E4F64]">
            Tidak ada riwayat yang cocok dengan filter pencarian saat ini.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FAF6F8] border-b border-[#EFE4EA] text-xs font-semibold text-[#593A4F]">
                  <th className="py-3 px-4 whitespace-nowrap">Waktu</th>
                  <th className="py-3 px-4 whitespace-nowrap">Nama Kontak</th>
                  <th className="py-3 px-4 whitespace-nowrap">
                    Konteks Hubungan
                  </th>
                  <th className="py-3 px-4 whitespace-nowrap">
                    Mood Terdeteksi
                  </th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">
                    Skor
                  </th>
                  <th className="py-3 px-4 whitespace-nowrap">
                    Level Ketertarikan
                  </th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE4EA] text-sm">
                {filteredHistory.map((item) => (
                  <tr
                    key={item.id_analisis}
                    className="hover:bg-[#FDF8FA] transition-colors"
                  >
                    <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-[#6E4F64] whitespace-nowrap">
                      {item.waktu_analisis}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-[#2A1124] whitespace-nowrap">
                      {item.nama_kontak}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#593A4F] whitespace-nowrap">
                      {item.konteks_hubungan}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusBadge
                        value={item.mood_terdeteksi}
                        variant="mood"
                        size="sm"
                      />
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold text-[#4A1942] whitespace-nowrap">
                      {item.skor_ketertarikan}%
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusBadge
                        value={item.level_ketertarikan}
                        variant="level"
                        size="sm"
                      />
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onSelectHistoryItem(item)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E5D4DE] bg-white text-xs font-semibold text-[#4A1942] hover:bg-[#FDF2F7] transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Detail</span>
                        </button>

                        {confirmingDeleteId === item.id_analisis ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={async () => {
                                await onDeleteHistoryItem(item);
                                setConfirmingDeleteId(null);
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-[#BE123C] text-white text-xs font-semibold hover:bg-[#9F1239]"
                            >
                              Hapus
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmingDeleteId(null)}
                              className="px-2 py-1.5 rounded-lg border border-[#E5D4DE] text-xs text-[#593A4F]"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmingDeleteId(item.id_analisis)
                            }
                            aria-label={`Hapus analisis ${item.nama_kontak}`}
                            className="p-1.5 rounded-lg border border-transparent text-[#8B6A7F] hover:text-[#BE123C] hover:bg-[#FFF1F2] transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
