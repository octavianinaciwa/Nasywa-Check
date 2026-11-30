import { useRef, useState } from 'react';
import {
  FileText,
  ImagePlus,
  Sparkles,
  Copy,
  Check,
  BookmarkCheck,
  BookmarkPlus,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  Loader2,
  Info,
  HeartHandshake,
} from 'lucide-react';
import type {
  AnalysisHistoryItem,
  ChatAnalysisResult,
  RelationshipContext,
} from '../types/vibecheck';
import { StatusBadge } from './StatusBadge';
import { analyzeChatLocally } from '../utils/localAnalyzer';

interface ScannerPageProps {
  onSaveToHistory: (item: AnalysisHistoryItem, result: ChatAnalysisResult) => Promise<void>;
  onShowToast: (message: string, type?: 'success' | 'info' | 'error') => void;
}

const RELATIONSHIP_OPTIONS: RelationshipContext[] = [
  'Baru Kenal / PDKT',
  'Teman Dekat',
  'Rekan Tugas/Organisasi',
  'Mantan / Situasi Rumit',
];

const SAMPLE_CHATS: {
  label: string;
  contact: string;
  context: RelationshipContext;
  text: string;
}[] = [
  {
    label: 'Hangat & Saling Tanya',
    contact: 'Raka (Gebetan Kampus)',
    context: 'Baru Kenal / PDKT',
    text: `[20:14] Aku: Eh tadi presentasi kelompokmu lancar ga?
[20:16] Raka: Wkwk lancar banget dong! Makasih udah nanyain yaa 😊
[20:17] Raka: Kelompokmu sendiri gimana tadi? Dosennya sempet nanya macem-macem ga?
[20:19] Aku: Lumayan deg-degan sih tapi aman akhirnya hehe
[20:20] Raka: Haha syukurlah kalau aman! Btw besok habis kelas ada acara lagi ga? Kalau kosong mau cari kopi bareng sekalian bahas lomba kemarin?`,
  },
  {
    label: 'Sibuk tapi Sopan',
    contact: 'Nadia (Rekan Panitia)',
    context: 'Rekan Tugas/Organisasi',
    text: `[14:10] Aku: Nad, udah sempet makan siang belum?
[16:45] Nadia: Maaf baru buka HP, dari siang tadi masih rapat vendor terus lanjut beresin rundown acara
[16:46] Nadia: Udah sempet nyemil roti sih tadi. Kamu sendiri gimana, bagian desain udah aman?`,
  },
  {
    label: 'Dingin / Dry Text',
    contact: 'Dimas',
    context: 'Mantan / Situasi Rumit',
    text: `[19:02] Aku: Hai, akhir pekan ini kamu jadi datang ke pameran buku di kota?
[21:30] Dimas: Gatau
[21:32] Aku: Oh oke, kalau sempet mampir kabarin aja ya soalnya aku juga ke sana siang
[22:15] Dimas: Oke`,
  },
];

function extractBase64FromDataUrl(dataUrl: string): {
  base64: string;
  mimeType: string;
} {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) {
    return { base64: '', mimeType: 'image/png' };
  }
  return { mimeType: match[1], base64: match[2] };
}

export function ScannerPage({ onSaveToHistory, onShowToast }: ScannerPageProps) {
  const [contactName, setContactName] = useState('');
  const [relationshipContext, setRelationshipContext] =
    useState<RelationshipContext>('Baru Kenal / PDKT');
  const [inputTab, setInputTab] = useState<'text' | 'screenshot'>('text');
  const [chatText, setChatText] = useState('');
  const [sampleIndex, setSampleIndex] = useState(0);

  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageFileName, setImageFileName] = useState<string>('');
  const [screenshotNote, setScreenshotNote] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [analysisMode, setAnalysisMode] = useState<'gemini' | 'local' | null>(null);
  const [modeNotice, setModeNotice] = useState<string | null>(null);
  const [result, setResult] = useState<ChatAnalysisResult | null>(null);

  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFillExample = () => {
    const sample = SAMPLE_CHATS[sampleIndex];
    setContactName(sample.contact);
    setRelationshipContext(sample.context);
    setChatText(sample.text);
    setInputTab('text');
    setSampleIndex((prev) => (prev + 1) % SAMPLE_CHATS.length);
    setAnalysisError(null);
  };

  const handleFileSelect = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setAnalysisError('Mohon unggah file gambar (PNG, JPG, WEBP, atau GIF).');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setAnalysisError('Ukuran gambar maksimal 8 MB agar mudah diproses.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImagePreview(reader.result);
        setImageFileName(file.name);
        setAnalysisError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyze = async () => {
    setAnalysisError(null);
    setModeNotice(null);

    if (inputTab === 'text' && chatText.trim().length < 5) {
      setAnalysisError(
        'Tempelkan minimal beberapa baris percakapan chat terlebih dahulu, atau klik "Isi Contoh Chat".'
      );
      return;
    }

    if (inputTab === 'screenshot' && !imagePreview) {
      setAnalysisError('Unggah tangkapan layar chat terlebih dahulu.');
      return;
    }

    setIsAnalyzing(true);
    setIsSaved(false);

    try {
      const payload: Record<string, unknown> = {
        contactName: contactName.trim() || 'Lawan Bicara',
        relationshipContext,
        inputMethod: inputTab,
      };

      if (inputTab === 'text') {
        payload.chatText = chatText.trim();
      } else if (imagePreview) {
        const { base64, mimeType } = extractBase64FromDataUrl(imagePreview);
        payload.imageBase64 = base64;
        payload.imageMimeType = mimeType;
        if (screenshotNote.trim()) {
          payload.chatText = screenshotNote.trim();
        }
      }

      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = (await response.json()) as {
        mode?: 'gemini';
        result?: ChatAnalysisResult;
        code?: string;
        fallbackAllowed?: boolean;
        error?: string;
      };

      if (response.ok && data.result) {
        setResult(data.result);
        setAnalysisMode('gemini');
        setModeNotice(null);
        return;
      }

      if (data.code === 'NO_API_KEY' && data.fallbackAllowed && inputTab === 'text') {
        const localResult = analyzeChatLocally(
          chatText.trim(),
          contactName.trim() || 'Lawan Bicara',
          relationshipContext
        );
        setResult(localResult);
        setAnalysisMode('local');
        setModeNotice(
          'Mode Analisis Teks Lokal aktif karena GEMINI_API_KEY belum diatur di Settings > Secrets. Analisis tetap berjalan menggunakan pola teks, rasio balasan, tanda tanya, kata ekspresif, dan jeda waktu.'
        );
        return;
      }

      setAnalysisError(
        data.error || 'Gagal menganalisis percakapan. Silakan periksa kembali input atau API key Anda.'
      );
    } catch {
      if (inputTab === 'text') {
        const localResult = analyzeChatLocally(
          chatText.trim(),
          contactName.trim() || 'Lawan Bicara',
          relationshipContext
        );
        setResult(localResult);
        setAnalysisMode('local');
        setModeNotice(
          'Koneksi ke server AI sedang terganggu; hasil sementara dihitung dengan Mode Analisis Teks Lokal.'
        );
      } else {
        setAnalysisError(
          'Tidak dapat terhubung ke server untuk memproses gambar screenshot.'
        );
      }
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleCopyReply = async (text: string, index: number) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(index);
      onShowToast('Saran balasan disalin ke clipboard.', 'success');
      setTimeout(() => setCopiedIndex(null), 1800);
    } catch {
      onShowToast('Gagal menyalin teks. Silakan salin manual.', 'error');
    }
  };

  const handleSave = async () => {
    if (!result || isSaving || isSaved) return;
    setIsSaving(true);
    try {
      const now = new Date();
      const formattedTime = new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(now);

      const idAnalisis = `VC-${now.getTime().toString().slice(-6)}`;
      const item: AnalysisHistoryItem = {
        id_analisis: idAnalisis,
        waktu_analisis: formattedTime,
        nama_kontak: contactName.trim() || 'Lawan Bicara',
        konteks_hubungan: relationshipContext,
        metode_input: inputTab === 'screenshot' ? 'Screenshot Chat' : 'Teks Chat',
        mood_terdeteksi: result.mood_terdeteksi,
        skor_ketertarikan: result.skor_ketertarikan,
        level_ketertarikan: result.level_ketertarikan,
        skor_kehangatan: result.skor_kehangatan,
        skor_antusiasme: result.skor_antusiasme,
        green_flags_text: result.green_flags.join(' | '),
        red_flags_text: result.red_flags.join(' | '),
        ringkasan_analisis: result.ringkasan_analisis,
        saran_balasan_utama: result.saran_balasan[0]?.balasan || '',
        saran_balasan_list: result.saran_balasan,
      };

      await onSaveToHistory(item, result);
      setIsSaved(true);
    } finally {
      setIsSaving(false);
    }
  };

  const getScoreStrokeColor = (score: number) => {
    if (score >= 74) return '#15803D';
    if (score >= 54) return '#BE185D';
    if (score >= 36) return '#B45309';
    return '#BE123C';
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left Panel: Input Percakapan */}
      <section
        className="xl:col-span-5 bg-white border border-[#EFE4EA] rounded-2xl p-6 space-y-5"
        aria-label="Panel Input Percakapan"
      >
        <div>
          <h2 className="font-display font-bold text-lg text-[#2A1124]">
            Input Percakapan Chat
          </h2>
          <p className="text-sm text-[#6E4F64] mt-1 leading-relaxed">
            Masukkan konteks hubungan dan potongan chat atau screenshot agar
            pembacaan mood lebih akurat dan tidak salah tafsir.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="contact-name"
              className="block text-xs font-semibold text-[#4A1942] mb-1.5"
            >
              Nama / Inisial Kontak
            </label>
            <input
              id="contact-name"
              type="text"
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              placeholder="Contoh: Raka / Gebetan Kampus"
              className="w-full px-3.5 py-2.5 text-sm bg-[#FDFBFC] border border-[#E5D4DE] rounded-xl text-[#2A1124] placeholder:text-[#A38498] focus:outline-none focus:border-[#BE185D] focus:ring-2 focus:ring-[#FCE7F0]"
            />
          </div>

          <div>
            <label
              htmlFor="relationship-context"
              className="block text-xs font-semibold text-[#4A1942] mb-1.5"
            >
              Konteks Hubungan
            </label>
            <select
              id="relationship-context"
              value={relationshipContext}
              onChange={(e) =>
                setRelationshipContext(e.target.value as RelationshipContext)
              }
              className="w-full px-3.5 py-2.5 text-sm bg-[#FDFBFC] border border-[#E5D4DE] rounded-xl text-[#2A1124] focus:outline-none focus:border-[#BE185D] focus:ring-2 focus:ring-[#FCE7F0]"
            >
              {RELATIONSHIP_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Segmented Method Tabs */}
        <div>
          <div className="flex items-center p-1 bg-[#F6EEF2] rounded-xl border border-[#EFE4EA]">
            <button
              type="button"
              onClick={() => {
                setInputTab('text');
                setAnalysisError(null);
              }}
              className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                inputTab === 'text'
                  ? 'bg-white text-[#4A1942] shadow-xs'
                  : 'text-[#6E4F64] hover:text-[#2A1124]'
              }`}
            >
              <FileText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Paste Teks Chat</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setInputTab('screenshot');
                setAnalysisError(null);
              }}
              className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                inputTab === 'screenshot'
                  ? 'bg-white text-[#4A1942] shadow-xs'
                  : 'text-[#6E4F64] hover:text-[#2A1124]'
              }`}
            >
              <ImagePlus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Upload Screenshot Chat</span>
            </button>
          </div>
        </div>

        {inputTab === 'text' ? (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="chat-text"
                className="text-xs font-semibold text-[#4A1942]"
              >
                Potongan Percakapan
              </label>
              <div className="flex items-center gap-2">
                {chatText && (
                  <button
                    type="button"
                    onClick={() => setChatText('')}
                    className="text-xs font-medium text-[#7D5871] hover:text-[#BE123C] transition-colors"
                  >
                    Bersihkan
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleFillExample}
                  className="px-2.5 py-1 rounded-lg bg-[#FDF2F7] border border-[#F9A8D4]/60 text-[#9D174D] text-xs font-semibold hover:bg-[#FCE7F0] transition-colors whitespace-nowrap"
                >
                  Isi Contoh Chat
                </button>
              </div>
            </div>

            <textarea
              id="chat-text"
              rows={9}
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
              placeholder={`Tempelkan chat WhatsApp / DM / LINE di sini...\nContoh:\n[20:14] Aku: Lagi sibuk ya?\n[20:16] Raka: Nggak kok, baru selesai nugas nih hehe. Kamu sendiri udah makan?`}
              className="w-full px-4 py-3 text-sm leading-relaxed bg-[#FDFBFC] border border-[#E5D4DE] rounded-xl text-[#2A1124] placeholder:text-[#A38498] focus:outline-none focus:border-[#BE185D] focus:ring-2 focus:ring-[#FCE7F0] resize-y"
            />
            <div className="flex items-center justify-between text-xs text-[#7D5871] font-mono tabular-nums">
              <span>Tips: sertakan jam chat jika ada</span>
              <span>{chatText.length} karakter</span>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="hidden"
              onChange={(e) => handleFileSelect(e.target.files?.[0])}
            />

            {!imagePreview ? (
              <div
                role="button"
                tabIndex={0}
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  handleFileSelect(e.dataTransfer.files?.[0]);
                }}
                className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
                  isDragging
                    ? 'border-[#BE185D] bg-[#FDF2F7]'
                    : 'border-[#E2CED9] bg-[#FDFBFC] hover:border-[#DB2777] hover:bg-[#FDF2F7]/50'
                }`}
              >
                <div className="w-12 h-12 rounded-xl bg-[#FCE7F0] text-[#9D174D] flex items-center justify-center mx-auto mb-3">
                  <ImagePlus className="w-6 h-6" aria-hidden="true" />
                </div>
                <div className="text-sm font-semibold text-[#2A1124]">
                  Klik atau seret screenshot chat ke sini
                </div>
                <p className="text-xs text-[#6E4F64] mt-1.5 max-w-xs mx-auto leading-relaxed">
                  Mendukung tangkapan layar WhatsApp, Instagram DM, atau LINE
                  (PNG, JPG, WEBP maks. 8 MB).
                </p>
              </div>
            ) : (
              <div className="border border-[#E5D4DE] rounded-xl p-3 bg-[#FDFBFC] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#4A1942] truncate">
                    {imageFileName || 'Screenshot Chat'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setImagePreview(null);
                      setImageFileName('');
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#BE123C] hover:underline shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Hapus</span>
                  </button>
                </div>
                <div className="max-h-64 overflow-hidden rounded-lg border border-[#EFE4EA] bg-white flex items-center justify-center">
                  <img
                    src={imagePreview}
                    alt="Pratinjau screenshot percakapan chat"
                    referrerPolicy="no-referrer"
                    className="max-h-64 w-auto object-contain"
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="screenshot-note"
                className="block text-xs font-semibold text-[#4A1942] mb-1.5"
              >
                Catatan Tambahan (Opsional)
              </label>
              <input
                id="screenshot-note"
                type="text"
                value={screenshotNote}
                onChange={(e) => setScreenshotNote(e.target.value)}
                placeholder="Misal: Ini balasan setelah jeda 3 jam pas jam kerja"
                className="w-full px-3.5 py-2 text-sm bg-[#FDFBFC] border border-[#E5D4DE] rounded-xl text-[#2A1124] placeholder:text-[#A38498] focus:outline-none focus:border-[#BE185D] focus:ring-2 focus:ring-[#FCE7F0]"
              />
            </div>
          </div>
        )}

        {analysisError && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-[#FFF1F2] border border-[#FECDD3] text-[#9F1239] text-xs leading-relaxed flex items-start gap-2.5"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{analysisError}</span>
          </div>
        )}

        <button
          type="button"
          onClick={handleAnalyze}
          disabled={isAnalyzing}
          className="w-full py-3 px-5 rounded-xl bg-[#4A1942] hover:bg-[#612357] disabled:opacity-65 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#BE185D]"
        >
          {isAnalyzing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>Sedang Membaca Pola Chat...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>Baca Mood & Sinyal Ketertarikan</span>
            </>
          )}
        </button>
      </section>

      {/* Right Panel: Hasil Pembacaan Vibe */}
      <section
        className="xl:col-span-7 bg-white border border-[#EFE4EA] rounded-2xl p-6"
        aria-label="Panel Hasil Pembacaan Vibe"
      >
        {isAnalyzing ? (
          <div className="space-y-6 animate-pulse">
            <div className="flex items-center justify-between">
              <div className="h-6 w-48 bg-[#F4E9EF] rounded-lg" />
              <div className="h-7 w-32 bg-[#F4E9EF] rounded-lg" />
            </div>
            <div className="h-32 bg-[#FAF4F7] rounded-xl border border-[#EFE4EA]" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="h-36 bg-[#FAF4F7] rounded-xl border border-[#EFE4EA]" />
              <div className="h-36 bg-[#FAF4F7] rounded-xl border border-[#EFE4EA]" />
            </div>
            <div className="h-28 bg-[#FAF4F7] rounded-xl border border-[#EFE4EA]" />
          </div>
        ) : !result ? (
          <div className="py-12 px-4 text-center max-w-lg mx-auto space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[#FDF2F7] border border-[#F9A8D4]/50 text-[#9D174D] flex items-center justify-center mx-auto">
              <HeartHandshake className="w-7 h-7" aria-hidden="true" />
            </div>
            <h2 className="font-display font-bold text-lg text-[#2A1124]">
              Siap Membaca Dinamika Percakapanmu
            </h2>
            <p className="text-sm text-[#6E4F64] leading-relaxed">
              Tempel potongan chat atau unggah tangkapan layar di sebelah kiri.
              VibeCheck akan membaca suasana hati, tingkat kehangatan,
              antusiasme, green vs red flags, serta menyiapkan 3 opsi balasan
              yang natural.
            </p>
            <div className="pt-2 grid grid-cols-3 gap-3 text-left text-xs text-[#593A4F]">
              <div className="p-3 rounded-xl bg-[#FAF6F8] border border-[#EFE4EA]">
                <div className="font-semibold text-[#4A1942]">Pilihan Kata</div>
                <div className="mt-1 text-[#7D5871]">
                  Kehangatan, tawa, dan ekspresi
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#FAF6F8] border border-[#EFE4EA]">
                <div className="font-semibold text-[#4A1942]">Timbal Balik</div>
                <div className="mt-1 text-[#7D5871]">
                  Inisiatif tanya & usaha balas
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#FAF6F8] border border-[#EFE4EA]">
                <div className="font-semibold text-[#4A1942]">Konteks Nyata</div>
                <div className="mt-1 text-[#7D5871]">
                  Jam sibuk vs sinyal pasif
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Header & Save Button */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EFE4EA]">
              <div>
                <div className="flex items-center gap-2 text-xs text-[#7D5871]">
                  <span>{contactName.trim() || 'Lawan Bicara'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{relationshipContext}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {analysisMode === 'gemini'
                      ? 'Gemini 3.8 Flash AI'
                      : 'Analisis Teks Lokal'}
                  </span>
                </div>
                <h2 className="font-display font-bold text-lg text-[#2A1124] mt-0.5">
                  Hasil Pembacaan Vibe
                </h2>
              </div>

              <button
                type="button"
                onClick={handleSave}
                disabled={isSaving || isSaved}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#BE185D] ${
                  isSaved
                    ? 'bg-[#ECFDF5] text-[#15803D] border border-[#BBF7D0]'
                    : 'bg-[#BE185D] text-white hover:bg-[#9D174D]'
                }`}
              >
                {isSaving ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    <span>Menyimpan...</span>
                  </>
                ) : isSaved ? (
                  <>
                    <BookmarkCheck className="w-4 h-4" aria-hidden="true" />
                    <span>Tersimpan ke Riwayat & Sheets</span>
                  </>
                ) : (
                  <>
                    <BookmarkPlus className="w-4 h-4" aria-hidden="true" />
                    <span>Simpan ke Riwayat & Sheets</span>
                  </>
                )}
              </button>
            </div>

            {modeNotice && (
              <div className="p-3 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] text-xs leading-relaxed flex items-start gap-2.5">
                <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{modeNotice}</span>
              </div>
            )}

            {/* Main Mood & Interest Meter */}
            <div className="p-5 rounded-xl bg-[#FAF6F8] border border-[#EFE4EA] grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
              <div className="md:col-span-7 space-y-3">
                <div>
                  <div className="text-xs font-semibold text-[#6E4F64] mb-1.5">
                    Mood Saat Ini
                  </div>
                  <StatusBadge value={result.mood_terdeteksi} variant="mood" />
                </div>

                <div>
                  <div className="text-xs font-semibold text-[#6E4F64] mb-1.5">
                    Level Ketertarikan
                  </div>
                  <StatusBadge
                    value={result.level_ketertarikan}
                    variant="level"
                  />
                </div>
              </div>

              {/* Interest Score Gauge */}
              <div className="md:col-span-5 flex items-center md:justify-end gap-4">
                <div className="relative w-28 h-28 flex items-center justify-center shrink-0">
                  <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      fill="none"
                      stroke="#EADBE3"
                      strokeWidth="10"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      fill="none"
                      stroke={getScoreStrokeColor(result.skor_ketertarikan)}
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeDasharray={2 * Math.PI * 40}
                      strokeDashoffset={
                        2 * Math.PI * 40 * (1 - result.skor_ketertarikan / 100)
                      }
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="font-mono tabular-nums text-2xl font-bold text-[#2A1124]">
                      {result.skor_ketertarikan}%
                    </span>
                    <span className="text-[11px] font-medium text-[#6E4F64]">
                      Skor Sinyal
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Warmth & Enthusiasm Progress Bars */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl border border-[#EFE4EA] bg-white space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-[#4A1942]">Tingkat Kehangatan</span>
                  <span className="font-mono tabular-nums text-[#BE185D]">
                    {result.skor_kehangatan}%
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#F4E9EF] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#DB2777] transition-all duration-500"
                    style={{ width: `${result.skor_kehangatan}%` }}
                  />
                </div>
              </div>

              <div className="p-4 rounded-xl border border-[#EFE4EA] bg-white space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-[#4A1942]">Tingkat Antusiasme</span>
                  <span className="font-mono tabular-nums text-[#4A1942]">
                    {result.skor_antusiasme}%
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#F4E9EF] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#4A1942] transition-all duration-500"
                    style={{ width: `${result.skor_antusiasme}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Ringkasan Analisis */}
            <div className="space-y-1.5">
              <h3 className="text-sm font-bold text-[#2A1124]">
                Ringkasan Pembacaan Situasi
              </h3>
              <p className="text-sm text-[#4A2E41] leading-relaxed">
                {result.ringkasan_analisis}
              </p>
            </div>

            {/* Side-by-side Green Flags & Red/Yellow Flags */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-[#F4FBF7] border border-[#BBF7D0] space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-[#15803D]">
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Green Flags (Sinyal Positif)</span>
                </div>
                <ul className="space-y-2 text-xs text-[#14532D] leading-relaxed">
                  {result.green_flags.map((flag, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="mt-1 w-1.5 h-1.5 rounded-full bg-[#16A34A] shrink-0" />
                      <span>{flag}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-4 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-[#B45309]">
                  <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Red / Yellow Flags (Kehati-hatian)</span>
                </div>
                <ul className="space-y-2 text-xs text-[#78350F] leading-relaxed">
                  {result.red_flags.map((flag, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="mt-1 w-1.5 h-1.5 rounded-full bg-[#D97706] shrink-0" />
                      <span>{flag}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* 3 Reply Suggestions */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-[#2A1124]">
                Rekomendasi 3 Opsi Balasan
              </h3>
              <div className="grid grid-cols-1 gap-3">
                {result.saran_balasan.map((opsi, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl border border-[#EFE4EA] bg-[#FDFBFC] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="text-xs font-semibold text-[#9D174D]">
                        {opsi.gaya}
                      </div>
                      <p className="text-sm text-[#2A1124] leading-relaxed">
                        “{opsi.balasan}”
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyReply(opsi.balasan, idx)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E5D4DE] bg-white text-xs font-semibold text-[#4A1942] hover:bg-[#FDF2F7] hover:border-[#F472B6] transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
                    >
                      {copiedIndex === idx ? (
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
                          <span>Copy Balasan</span>
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Healthy Reminder Footer Note */}
            <div className="pt-3 border-t border-[#EFE4EA] text-xs text-[#6E4F64] italic leading-relaxed">
              Analisis chat membaca pola komunikasi saat ini, bukan kepastian
              mutlak—komunikasi langsung tetap paling akurat.
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
