import { useMemo, useState } from 'react';
import {
  BookOpen,
  NotebookPen,
  CheckCircle2,
  AlertTriangle,
  MinusCircle,
  Plus,
  Trash2,
  Loader2,
} from 'lucide-react';
import type {
  CommunicationIndicator,
  ReflectionNote,
} from '../types/vibecheck';

interface GuideNotesPageProps {
  indicators: CommunicationIndicator[];
  reflections: ReflectionNote[];
  onAddReflection: (note: ReflectionNote) => Promise<void>;
  onDeleteReflection: (note: ReflectionNote) => Promise<void>;
}

const MATURE_RESPONSES: Record<string, string> = {
  'Green Flag':
    'Sambut dengan kehangatan yang seimbang, beri apresiasi tulus, dan sesekali ajak obrolan ke topik yang lebih bermakna atau ajakan bertemu secara santai.',
  'Netral / Situasional':
    'Jangan langsung menyimpulkan negatif. Beri ruang waktu yang sehat dan lihat konsistensi komunikasi di momen ketika jadwalnya lebih longgar.',
  'Red / Yellow Flag':
    'Kurangi ekspektasi berlebih, jaga batasan emosional, dan perhatikan apakah pola ini terjadi berulang kali sebelum mengambil langkah lebih jauh.',
};

function getMatureGuidance(kategori: string): string {
  const lower = kategori.toLowerCase();
  if (lower.includes('green')) return MATURE_RESPONSES['Green Flag'];
  if (lower.includes('red') || lower.includes('yellow')) {
    return MATURE_RESPONSES['Red / Yellow Flag'];
  }
  return MATURE_RESPONSES['Netral / Situasional'];
}

export function GuideNotesPage({
  indicators,
  reflections,
  onAddReflection,
  onDeleteReflection,
}: GuideNotesPageProps) {
  const [subTab, setSubTab] = useState<'dictionary' | 'journal'>('dictionary');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');

  const [namaKontak, setNamaKontak] = useState('');
  const [statusSituasi, setStatusSituasi] = useState('Penjajakan / Observasi');
  const [isiRefleksi, setIsiRefleksi] = useState('');
  const [rencanaLangkah, setRencanaLangkah] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const filteredIndicators = useMemo(() => {
    if (categoryFilter === 'ALL') return indicators;
    return indicators.filter((ind) =>
      ind.kategori.toLowerCase().includes(categoryFilter.toLowerCase())
    );
  }, [indicators, categoryFilter]);

  const handleSubmitNote = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!namaKontak.trim() || !isiRefleksi.trim()) {
      setFormError('Nama kontak dan isi catatan refleksi wajib diisi.');
      return;
    }

    setIsSubmitting(true);
    try {
      const now = new Date();
      const note: ReflectionNote = {
        id_catatan: `REF-${now.getTime().toString().slice(-6)}`,
        tanggal_catatan: new Intl.DateTimeFormat('id-ID', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }).format(now),
        nama_kontak: namaKontak.trim(),
        status_situasi: statusSituasi,
        isi_refleksi: isiRefleksi.trim(),
        rencana_langkah: rencanaLangkah.trim() || 'Amati konsistensi ke depan',
      };

      await onAddReflection(note);
      setNamaKontak('');
      setIsiRefleksi('');
      setRencanaLangkah('');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation tabs */}
      <div className="inline-flex items-center p-1 bg-white border border-[#EFE4EA] rounded-xl">
        <button
          type="button"
          onClick={() => setSubTab('dictionary')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
            subTab === 'dictionary'
              ? 'bg-[#4A1942] text-white'
              : 'text-[#6E4F64] hover:text-[#2A1124]'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Kamus Pola Chat (Green vs Red Flags)</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('journal')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
            subTab === 'journal'
              ? 'bg-[#4A1942] text-white'
              : 'text-[#6E4F64] hover:text-[#2A1124]'
          }`}
        >
          <NotebookPen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Jurnal & Catatan Refleksi</span>
        </button>
      </div>

      {subTab === 'dictionary' ? (
        <section className="bg-white border border-[#EFE4EA] rounded-2xl overflow-hidden">
          <div className="p-6 border-b border-[#EFE4EA] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display font-bold text-lg text-[#2A1124]">
                Kamus Pola Komunikasi Chat
              </h2>
              <p className="text-xs text-[#6E4F64] mt-1">
                Acuan indikator dari sheet <span className="font-mono">Indikator_Komunikasi</span>{' '}
                beserta makna psikologis dan cara menyikapinya secara dewasa.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { key: 'ALL', label: 'Semua' },
                { key: 'Green', label: 'Green Flag' },
                { key: 'Netral', label: 'Netral' },
                { key: 'Red', label: 'Red / Yellow' },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setCategoryFilter(opt.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    categoryFilter === opt.key
                      ? 'bg-[#FCE7F0] text-[#831843] border border-[#F9A8D4]'
                      : 'bg-[#FAF6F8] text-[#6E4F64] border border-[#EFE4EA] hover:text-[#2A1124]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FAF6F8] border-b border-[#EFE4EA] text-xs font-semibold text-[#593A4F]">
                  <th className="py-3 px-4 whitespace-nowrap">Kode</th>
                  <th className="py-3 px-4 whitespace-nowrap">Kategori</th>
                  <th className="py-3 px-4">Pola Chat</th>
                  <th className="py-3 px-4">Makna Psikologis</th>
                  <th className="py-3 px-4">Cara Menyikapi Secara Dewasa</th>
                  <th className="py-3 px-4 whitespace-nowrap">Bobot Sinyal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE4EA] text-xs">
                {filteredIndicators.map((ind) => {
                  const isGreen = ind.kategori.toLowerCase().includes('green');
                  const isRed =
                    ind.kategori.toLowerCase().includes('red') ||
                    ind.kategori.toLowerCase().includes('yellow');

                  return (
                    <tr
                      key={ind.kode_indikator}
                      className="hover:bg-[#FDF8FA] align-top"
                    >
                      <td className="py-4 px-4 font-mono tabular-nums font-semibold text-[#4A1942] whitespace-nowrap">
                        {ind.kode_indikator}
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border font-semibold ${
                            isGreen
                              ? 'bg-[#ECFDF5] text-[#15803D] border-[#BBF7D0]'
                              : isRed
                              ? 'bg-[#FFF1F2] text-[#BE123C] border-[#FECDD3]'
                              : 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]'
                          }`}
                        >
                          {isGreen ? (
                            <CheckCircle2
                              className="w-3.5 h-3.5"
                              aria-hidden="true"
                            />
                          ) : isRed ? (
                            <AlertTriangle
                              className="w-3.5 h-3.5"
                              aria-hidden="true"
                            />
                          ) : (
                            <MinusCircle
                              className="w-3.5 h-3.5"
                              aria-hidden="true"
                            />
                          )}
                          <span>{ind.kategori}</span>
                        </span>
                      </td>
                      <td className="py-4 px-4 font-medium text-[#2A1124] leading-relaxed min-w-[200px]">
                        {ind.pola_chat}
                      </td>
                      <td className="py-4 px-4 text-[#593A4F] leading-relaxed min-w-[220px]">
                        {ind.makna_psikologis}
                      </td>
                      <td className="py-4 px-4 text-[#593A4F] leading-relaxed min-w-[220px]">
                        {getMatureGuidance(ind.kategori)}
                      </td>
                      <td className="py-4 px-4 font-mono tabular-nums font-semibold text-[#4A1942] whitespace-nowrap">
                        {ind.bobot_sinyal}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Reflection Form */}
          <form
            onSubmit={handleSubmitNote}
            className="lg:col-span-5 bg-white border border-[#EFE4EA] rounded-2xl p-6 space-y-4"
          >
            <div>
              <h2 className="font-display font-bold text-lg text-[#2A1124]">
                Tambah Catatan Refleksi
              </h2>
              <p className="text-xs text-[#6E4F64] mt-1">
                Catat perkembangan komunikasimu agar keputusan tetap objektif dan
                tersimpan ke sheet <span className="font-mono">Catatan_Refleksi</span>.
              </p>
            </div>

            <div>
              <label
                htmlFor="ref-contact"
                className="block text-xs font-semibold text-[#4A1942] mb-1.5"
              >
                Nama / Inisial Kontak
              </label>
              <input
                id="ref-contact"
                type="text"
                value={namaKontak}
                onChange={(e) => setNamaKontak(e.target.value)}
                placeholder="Contoh: Raka"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FDFBFC] border border-[#E5D4DE] rounded-xl text-[#2A1124] focus:outline-none focus:border-[#BE185D]"
              />
            </div>

            <div>
              <label
                htmlFor="ref-status"
                className="block text-xs font-semibold text-[#4A1942] mb-1.5"
              >
                Status Situasi Saat Ini
              </label>
              <select
                id="ref-status"
                value={statusSituasi}
                onChange={(e) => setStatusSituasi(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FDFBFC] border border-[#E5D4DE] rounded-xl text-[#2A1124] focus:outline-none focus:border-[#BE185D]"
              >
                <option value="Penjajakan / Observasi">
                  Penjajakan / Observasi
                </option>
                <option value="Progres Positif">Progres Positif</option>
                <option value="Beri Ruang / Jaga Jarak">
                  Beri Ruang / Jaga Jarak
                </option>
                <option value="Perlu Komunikasi Langsung">
                  Perlu Komunikasi Langsung
                </option>
              </select>
            </div>

            <div>
              <label
                htmlFor="ref-body"
                className="block text-xs font-semibold text-[#4A1942] mb-1.5"
              >
                Catatan Refleksi Pribadi
              </label>
              <textarea
                id="ref-body"
                rows={4}
                value={isiRefleksi}
                onChange={(e) => setIsiRefleksi(e.target.value)}
                placeholder="Apa pola yang terasa minggu ini? Bagaimana perasaanmu setelah mengobrol?"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FDFBFC] border border-[#E5D4DE] rounded-xl text-[#2A1124] focus:outline-none focus:border-[#BE185D]"
              />
            </div>

            <div>
              <label
                htmlFor="ref-plan"
                className="block text-xs font-semibold text-[#4A1942] mb-1.5"
              >
                Rencana Langkah Selanjutnya
              </label>
              <input
                id="ref-plan"
                type="text"
                value={rencanaLangkah}
                onChange={(e) => setRencanaLangkah(e.target.value)}
                placeholder="Misal: Ajak ketemu santai akhir pekan atau fokus ke kesibukan sendiri dulu"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FDFBFC] border border-[#E5D4DE] rounded-xl text-[#2A1124] focus:outline-none focus:border-[#BE185D]"
              />
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-[#FFF1F2] border border-[#FECDD3] text-[#9F1239] text-xs">
                {formError}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 rounded-xl bg-[#4A1942] hover:bg-[#612357] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Simpan Catatan ke Sheets</span>
                </>
              )}
            </button>
          </form>

          {/* Reflections List */}
          <section className="lg:col-span-7 bg-white border border-[#EFE4EA] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg text-[#2A1124]">
                Daftar Jurnal Refleksi
              </h2>
              <span className="font-mono tabular-nums text-xs text-[#7D5871]">
                {reflections.length} catatan
              </span>
            </div>

            {reflections.length === 0 ? (
              <div className="py-10 text-center text-sm text-[#6E4F64]">
                Belum ada catatan refleksi. Tulis refleksi pertamamu di panel
                sebelah kiri.
              </div>
            ) : (
              <div className="divide-y divide-[#EFE4EA]">
                {reflections.map((note) => (
                  <article
                    key={note.id_catatan}
                    className="py-4 first:pt-1 last:pb-1 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-sm text-[#2A1124]">
                          {note.nama_kontak}
                        </span>
                        <span className="text-xs text-[#7D5871]">·</span>
                        <span className="text-xs font-medium text-[#9D174D]">
                          {note.status_situasi}
                        </span>
                        <span className="text-xs text-[#7D5871]">·</span>
                        <span className="text-xs font-mono tabular-nums text-[#7D5871]">
                          {note.tanggal_catatan}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onDeleteReflection(note)}
                        aria-label={`Hapus catatan ${note.nama_kontak}`}
                        className="p-1.5 rounded-lg text-[#8B6A7F] hover:text-[#BE123C] hover:bg-[#FFF1F2] transition-colors shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <p className="text-sm text-[#4A2E41] leading-relaxed">
                      {note.isi_refleksi}
                    </p>

                    {note.rencana_langkah && (
                      <div className="text-xs text-[#593A4F] bg-[#FAF6F8] border border-[#EFE4EA] rounded-lg px-3 py-2">
                        <span className="font-semibold text-[#4A1942]">
                          Langkah Selanjutnya:{' '}
                        </span>
                        {note.rencana_langkah}
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
