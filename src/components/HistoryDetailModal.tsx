import { useState } from 'react';
import {
  X,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Check,
  Trash2,
} from 'lucide-react';
import type { AnalysisHistoryItem } from '../types/vibecheck';
import { StatusBadge } from './StatusBadge';

interface HistoryDetailModalProps {
  item: AnalysisHistoryItem | null;
  onClose: () => void;
  onDelete: (item: AnalysisHistoryItem) => Promise<void>;
  onShowToast: (message: string, type?: 'success' | 'info' | 'error') => void;
}

export function HistoryDetailModal({
  item,
  onClose,
  onDelete,
  onShowToast,
}: HistoryDetailModalProps) {
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  if (!item) return null;

  const greenFlags = item.green_flags_text
    ? item.green_flags_text
        .split('|')
        .map((s) => s.trim())
        .filter(Boolean)
    : [];
  const redFlags = item.red_flags_text
    ? item.red_flags_text
        .split('|')
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  const replyList =
    item.saran_balasan_list && item.saran_balasan_list.length > 0
      ? item.saran_balasan_list
      : item.saran_balasan_utama
      ? [{ gaya: 'Saran Balasan Utama', balasan: item.saran_balasan_utama }]
      : [];

  const handleCopy = async (text: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdx(idx);
      onShowToast('Balasan disalin ke clipboard.', 'success');
      setTimeout(() => setCopiedIdx(null), 1800);
    } catch {
      onShowToast('Gagal menyalin balasan.', 'error');
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await onDelete(item);
      setConfirmDelete(false);
      onClose();
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#240B1F]/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div className="bg-white border border-[#EFE4EA] rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="sticky top-0 bg-white border-b border-[#EFE4EA] px-6 py-4 flex items-center justify-between gap-4 z-10">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#7D5871]">
              <span className="font-mono tabular-nums">{item.id_analisis}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {item.waktu_analisis}
              </span>
              <span aria-hidden="true">·</span>
              <span>{item.metode_input}</span>
            </div>
            <h2
              id="modal-title"
              className="font-display font-bold text-lg text-[#2A1124] truncate mt-0.5"
            >
              {item.nama_kontak} ({item.konteks_hubungan})
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-[#6E4F64] hover:bg-[#FAF1F5] hover:text-[#2A1124] transition-colors shrink-0"
            aria-label="Tutup modal detail"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Mood & Scores */}
          <div className="p-4 rounded-xl bg-[#FAF6F8] border border-[#EFE4EA] flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <StatusBadge value={item.mood_terdeteksi} variant="mood" />
              <StatusBadge value={item.level_ketertarikan} variant="level" />
            </div>

            <div className="flex items-center gap-5 text-xs">
              <div>
                <div className="text-[#7D5871]">Ketertarikan</div>
                <div className="font-mono tabular-nums text-lg font-bold text-[#2A1124]">
                  {item.skor_ketertarikan}%
                </div>
              </div>
              <div>
                <div className="text-[#7D5871]">Kehangatan</div>
                <div className="font-mono tabular-nums text-lg font-bold text-[#BE185D]">
                  {item.skor_kehangatan}%
                </div>
              </div>
              <div>
                <div className="text-[#7D5871]">Antusiasme</div>
                <div className="font-mono tabular-nums text-lg font-bold text-[#4A1942]">
                  {item.skor_antusiasme}%
                </div>
              </div>
            </div>
          </div>

          {/* Ringkasan */}
          <div className="space-y-1.5">
            <h3 className="text-sm font-bold text-[#2A1124]">
              Ringkasan Analisis
            </h3>
            <p className="text-sm text-[#4A2E41] leading-relaxed">
              {item.ringkasan_analisis}
            </p>
          </div>

          {/* Green vs Red Flags */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-[#F4FBF7] border border-[#BBF7D0] space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#15803D]">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Green Flags</span>
              </div>
              {greenFlags.length > 0 ? (
                <ul className="space-y-1.5 text-xs text-[#14532D] leading-relaxed">
                  {greenFlags.map((f, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="mt-1 w-1.5 h-1.5 rounded-full bg-[#16A34A] shrink-0" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-[#14532D]">Tidak ada catatan.</p>
              )}
            </div>

            <div className="p-4 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#B45309]">
                <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Red / Yellow Flags</span>
              </div>
              {redFlags.length > 0 ? (
                <ul className="space-y-1.5 text-xs text-[#78350F] leading-relaxed">
                  {redFlags.map((f, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="mt-1 w-1.5 h-1.5 rounded-full bg-[#D97706] shrink-0" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-[#78350F]">Tidak ada catatan.</p>
              )}
            </div>
          </div>

          {/* Suggested Replies */}
          {replyList.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-sm font-bold text-[#2A1124]">
                Saran Balasan Chat
              </h3>
              <div className="space-y-2.5">
                {replyList.map((rep, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl border border-[#EFE4EA] bg-[#FDFBFC] flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-xs font-semibold text-[#9D174D]">
                        {rep.gaya}
                      </div>
                      <p className="text-sm text-[#2A1124]">“{rep.balasan}”</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(rep.balasan, idx)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5D4DE] bg-white text-xs font-semibold text-[#4A1942] hover:bg-[#FDF2F7] shrink-0"
                    >
                      {copiedIdx === idx ? (
                        <>
                          <Check
                            className="w-3.5 h-3.5 text-[#15803D]"
                            aria-hidden="true"
                          />
                          <span className="text-[#15803D]">Tersalin</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-[#EFE4EA] bg-[#FAF6F8] flex flex-wrap items-center justify-between gap-3">
          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#FECDD3] bg-white text-xs font-semibold text-[#BE123C] hover:bg-[#FFF1F2] transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Hapus Riwayat Ini</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-[#9F1239]">
                Yakin hapus dari daftar & Sheets?
              </span>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleDelete}
                className="px-3 py-1.5 rounded-lg bg-[#BE123C] text-white text-xs font-semibold hover:bg-[#9F1239] disabled:opacity-60"
              >
                {isDeleting ? 'Menghapus...' : 'Ya, Hapus'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-3 py-1.5 rounded-lg border border-[#E5D4DE] bg-white text-xs font-semibold text-[#4A1942]"
              >
                Batal
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-[#4A1942] text-white text-xs font-semibold hover:bg-[#612357] transition-colors"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
