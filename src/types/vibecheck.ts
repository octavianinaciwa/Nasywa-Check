export type MoodType =
  | 'Antusias & Hangat'
  | 'Santai / Ramah'
  | 'Sibuk / Lelah'
  | 'Dingin / Dry Text'
  | 'Bad Mood / Sensitif';

export type InterestLevel =
  | 'Sinyal Kuat (Tertarik)'
  | 'Ramah / Masih Penjajakan'
  | 'Netral / Sebatas Teman'
  | 'Minim Sinyal / Pasif';

export type RelationshipContext =
  | 'Teman Dekat'
  | 'Baru Kenal / PDKT'
  | 'Rekan Tugas/Organisasi'
  | 'Mantan / Situasi Rumit';

export type InputMethod = 'Teks Chat' | 'Screenshot Chat';

export type PageId = 'scanner' | 'dashboard' | 'history' | 'guide';

export interface ReplySuggestion {
  gaya: string;
  balasan: string;
}

export interface ChatAnalysisResult {
  mood_terdeteksi: MoodType;
  skor_ketertarikan: number;
  level_ketertarikan: InterestLevel;
  skor_kehangatan: number;
  skor_antusiasme: number;
  green_flags: string[];
  red_flags: string[];
  ringkasan_analisis: string;
  saran_balasan: ReplySuggestion[];
}

export interface AnalysisResponse {
  result: ChatAnalysisResult;
  mode: 'gemini' | 'local';
  notice?: string;
}

export interface AnalysisHistoryItem {
  id_analisis: string;
  waktu_analisis: string;
  nama_kontak: string;
  konteks_hubungan: RelationshipContext | string;
  metode_input: InputMethod | string;
  mood_terdeteksi: MoodType | string;
  skor_ketertarikan: number;
  level_ketertarikan: InterestLevel | string;
  skor_kehangatan: number;
  skor_antusiasme: number;
  green_flags_text: string;
  red_flags_text: string;
  ringkasan_analisis: string;
  saran_balasan_utama: string;
  saran_balasan_list?: ReplySuggestion[];
  sheetRowIndex?: number;
}

export interface CommunicationIndicator {
  kode_indikator: string;
  kategori: string;
  pola_chat: string;
  makna_psikologis: string;
  bobot_sinyal: string;
}

export interface ReflectionNote {
  id_catatan: string;
  tanggal_catatan: string;
  nama_kontak: string;
  status_situasi: string;
  isi_refleksi: string;
  rencana_langkah: string;
  sheetRowIndex?: number;
}

export type SheetsConnectionState = 'connected' | 'syncing' | 'offline';
