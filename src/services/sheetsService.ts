import type {
  AnalysisHistoryItem,
  CommunicationIndicator,
  ReflectionNote,
} from '../types/vibecheck';

export const APPS_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbyf_mNvaYZFYOconAktSLSF6gve4rrQuwhKFB_go58dx3GIUoif9vl6OeCxw29_BZd9/exec';

const CACHE_HISTORY_KEY = 'vibecheck_history_cache_v1';
const CACHE_REFLECTIONS_KEY = 'vibecheck_reflections_cache_v1';
const CACHE_INDICATORS_KEY = 'vibecheck_indicators_cache_v1';
const CACHE_SUGGESTIONS_KEY = 'vibecheck_suggestions_map_v1';

export const DEFAULT_INDICATORS: CommunicationIndicator[] = [
  {
    kode_indikator: 'IND-01',
    kategori: 'Green Flag',
    pola_chat: 'Bertanya balik & mengingat detail kecil obrolan sebelumnya',
    makna_psikologis:
      'Menunjukkan perhatian aktif dan keinginan menjaga percakapan tetap berjalan.',
    bobot_sinyal: 'Tinggi (+)',
  },
  {
    kode_indikator: 'IND-02',
    kategori: 'Green Flag',
    pola_chat:
      'Inisiatif memulai topik baru atau mengirim update keseharian tanpa diminta',
    makna_psikologis:
      'Tanda kenyamanan emosional dan keinginan melibatkanmu dalam rutinitasnya.',
    bobot_sinyal: 'Tinggi (+)',
  },
  {
    kode_indikator: 'IND-03',
    kategori: 'Netral / Situasional',
    pola_chat:
      'Balasan singkat saat jam sibuk/kerja tetapi tetap memberi kabar setelahnya',
    makna_psikologis:
      'Bukan penolakan; kemungkinan murni keterbatasan waktu saat itu.',
    bobot_sinyal: 'Netral (0)',
  },
  {
    kode_indikator: 'IND-04',
    kategori: 'Red / Yellow Flag',
    pola_chat:
      'Balasan satu kata terus-menerus (dry text) tanpa usaha membuka topik baru',
    makna_psikologis:
      'Energi percakapan rendah, sedang lelah/bad mood, atau ketertarikan minim.',
    bobot_sinyal: 'Rendah (-)',
  },
];

export interface SheetsSyncPayload {
  history: AnalysisHistoryItem[];
  indicators: CommunicationIndicator[];
  reflections: ReflectionNote[];
  timestamp: string;
}

function parseNumber(value: unknown, fallback = 0): number {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

function str(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value).trim();
}

export function saveSuggestionsCache(
  idAnalisis: string,
  suggestions: { gaya: string; balasan: string }[]
): void {
  try {
    const raw = localStorage.getItem(CACHE_SUGGESTIONS_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
    map[idAnalisis] = suggestions;
    localStorage.setItem(CACHE_SUGGESTIONS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function getCachedSuggestions(
  idAnalisis: string
): { gaya: string; balasan: string }[] | undefined {
  try {
    const raw = localStorage.getItem(CACHE_SUGGESTIONS_KEY);
    if (!raw) return undefined;
    const map = JSON.parse(raw) as Record<
      string,
      { gaya: string; balasan: string }[]
    >;
    return map[idAnalisis];
  } catch {
    return undefined;
  }
}

function normalizeHistoryRow(
  row: Record<string, unknown>,
  index: number
): AnalysisHistoryItem {
  const id = str(row.id_analisis || row.id || `VC-${index + 1}`);
  const mainReply = str(row.saran_balasan_utama || row.saran_balasan);
  const cached = getCachedSuggestions(id);

  return {
    id_analisis: id,
    waktu_analisis: str(row.waktu_analisis || row.waktu || ''),
    nama_kontak: str(row.nama_kontak || row.kontak || 'Tanpa Nama'),
    konteks_hubungan: str(row.konteks_hubungan || row.konteks || 'Baru Kenal / PDKT'),
    metode_input: str(row.metode_input || row.metode || 'Teks Chat'),
    mood_terdeteksi: str(row.mood_terdeteksi || row.mood || 'Santai / Ramah'),
    skor_ketertarikan: parseNumber(row.skor_ketertarikan, 50),
    level_ketertarikan: str(row.level_ketertarikan || row.level || 'Ramah / Masih Penjajakan'),
    skor_kehangatan: parseNumber(row.skor_kehangatan, 50),
    skor_antusiasme: parseNumber(row.skor_antusiasme, 50),
    green_flags_text: str(row.green_flags_text || row.green_flags),
    red_flags_text: str(row.red_flags_text || row.red_flags),
    ringkasan_analisis: str(row.ringkasan_analisis || row.ringkasan),
    saran_balasan_utama: mainReply,
    saran_balasan_list:
      cached && cached.length > 0
        ? cached
        : mainReply
        ? [{ gaya: 'Rekomendasi Utama', balasan: mainReply }]
        : [],
    sheetRowIndex: index + 2,
  };
}

function normalizeIndicatorRow(
  row: Record<string, unknown>,
  index: number
): CommunicationIndicator {
  return {
    kode_indikator: str(row.kode_indikator || `IND-0${index + 1}`),
    kategori: str(row.kategori || 'Netral / Situasional'),
    pola_chat: str(row.pola_chat),
    makna_psikologis: str(row.makna_psikologis),
    bobot_sinyal: str(row.bobot_sinyal || 'Netral (0)'),
  };
}

function normalizeReflectionRow(
  row: Record<string, unknown>,
  index: number
): ReflectionNote {
  return {
    id_catatan: str(row.id_catatan || row.id || `REF-${index + 1}`),
    tanggal_catatan: str(row.tanggal_catatan || row.tanggal || row.waktu || ''),
    nama_kontak: str(row.nama_kontak || row.kontak || '-'),
    status_situasi: str(row.status_situasi || row.status || 'Observasi'),
    isi_refleksi: str(row.isi_refleksi || row.catatan || ''),
    rencana_langkah: str(row.rencana_langkah || row.rencana || ''),
    sheetRowIndex: index + 2,
  };
}

export function loadLocalCache(): SheetsSyncPayload {
  try {
    const hRaw = localStorage.getItem(CACHE_HISTORY_KEY);
    const iRaw = localStorage.getItem(CACHE_INDICATORS_KEY);
    const rRaw = localStorage.getItem(CACHE_REFLECTIONS_KEY);

    return {
      history: hRaw ? (JSON.parse(hRaw) as AnalysisHistoryItem[]) : [],
      indicators: iRaw
        ? (JSON.parse(iRaw) as CommunicationIndicator[])
        : DEFAULT_INDICATORS,
      reflections: rRaw ? (JSON.parse(rRaw) as ReflectionNote[]) : [],
      timestamp: new Date().toISOString(),
    };
  } catch {
    return {
      history: [],
      indicators: DEFAULT_INDICATORS,
      reflections: [],
      timestamp: new Date().toISOString(),
    };
  }
}

export function saveLocalCache(payload: Partial<SheetsSyncPayload>): void {
  try {
    if (payload.history) {
      localStorage.setItem(CACHE_HISTORY_KEY, JSON.stringify(payload.history));
    }
    if (payload.indicators) {
      localStorage.setItem(
        CACHE_INDICATORS_KEY,
        JSON.stringify(payload.indicators)
      );
    }
    if (payload.reflections) {
      localStorage.setItem(
        CACHE_REFLECTIONS_KEY,
        JSON.stringify(payload.reflections)
      );
    }
  } catch {
    // Ignore storage quota errors
  }
}

export async function fetchSheetsData(): Promise<SheetsSyncPayload> {
  const response = await fetch(APPS_SCRIPT_URL, {
    method: 'GET',
    redirect: 'follow',
  });

  if (!response.ok) {
    throw new Error(`Google Sheets merespons status ${response.status}`);
  }

  const json = (await response.json()) as {
    status?: string;
    timestamp?: string;
    data?: {
      Riwayat_Analisis?: Record<string, unknown>[];
      Indikator_Komunikasi?: Record<string, unknown>[];
      Catatan_Refleksi?: Record<string, unknown>[];
    };
  };

  const data = json.data ?? {};
  const rawHistory = Array.isArray(data.Riwayat_Analisis)
    ? data.Riwayat_Analisis
    : [];
  const rawIndicators = Array.isArray(data.Indikator_Komunikasi)
    ? data.Indikator_Komunikasi
    : [];
  const rawReflections = Array.isArray(data.Catatan_Refleksi)
    ? data.Catatan_Refleksi
    : [];

  const history = rawHistory
    .map(normalizeHistoryRow)
    .filter((item) => item.nama_kontak || item.ringkasan_analisis)
    .reverse();

  const indicators =
    rawIndicators.length > 0
      ? rawIndicators.map(normalizeIndicatorRow)
      : DEFAULT_INDICATORS;

  const reflections = rawReflections
    .map(normalizeReflectionRow)
    .filter((item) => item.isi_refleksi || item.nama_kontak)
    .reverse();

  const result: SheetsSyncPayload = {
    history,
    indicators,
    reflections,
    timestamp: json.timestamp || new Date().toISOString(),
  };

  saveLocalCache(result);
  return result;
}

export async function appendHistoryToSheets(
  item: AnalysisHistoryItem
): Promise<void> {
  const payload = {
    sheet: 'Riwayat_Analisis',
    action: 'append',
    rows: [
      [
        item.id_analisis,
        item.waktu_analisis,
        item.nama_kontak,
        item.konteks_hubungan,
        item.metode_input,
        item.mood_terdeteksi,
        item.skor_ketertarikan,
        item.level_ketertarikan,
        item.skor_kehangatan,
        item.skor_antusiasme,
        item.green_flags_text,
        item.red_flags_text,
        item.ringkasan_analisis,
        item.saran_balasan_utama,
      ],
    ],
  };

  await fetch(APPS_SCRIPT_URL, {
    method: 'POST',
    mode: 'no-cors',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
  });
}

export async function deleteHistoryFromSheets(
  item: AnalysisHistoryItem
): Promise<void> {
  const payload = {
    sheet: 'Riwayat_Analisis',
    action: 'deleteRow',
    id: item.id_analisis,
    id_analisis: item.id_analisis,
    rowIndex: item.sheetRowIndex,
  };

  await fetch(APPS_SCRIPT_URL, {
    method: 'POST',
    mode: 'no-cors',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
  });
}

export async function appendReflectionToSheets(
  note: ReflectionNote
): Promise<void> {
  const payload = {
    sheet: 'Catatan_Refleksi',
    action: 'append',
    rows: [
      [
        note.id_catatan,
        note.tanggal_catatan,
        note.nama_kontak,
        note.status_situasi,
        note.isi_refleksi,
        note.rencana_langkah,
      ],
    ],
  };

  await fetch(APPS_SCRIPT_URL, {
    method: 'POST',
    mode: 'no-cors',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
  });
}

export async function deleteReflectionFromSheets(
  note: ReflectionNote
): Promise<void> {
  const payload = {
    sheet: 'Catatan_Refleksi',
    action: 'deleteRow',
    id: note.id_catatan,
    id_catatan: note.id_catatan,
    rowIndex: note.sheetRowIndex,
  };

  await fetch(APPS_SCRIPT_URL, {
    method: 'POST',
    mode: 'no-cors',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
  });
}

export function exportHistoryToCSV(history: AnalysisHistoryItem[]): void {
  const headers = [
    'ID Analisis',
    'Waktu Analisis',
    'Nama Kontak',
    'Konteks Hubungan',
    'Metode Input',
    'Mood Terdeteksi',
    'Skor Ketertarikan (%)',
    'Level Ketertarikan',
    'Skor Kehangatan (%)',
    'Skor Antusiasme (%)',
    'Green Flags',
    'Red / Yellow Flags',
    'Ringkasan Analisis',
    'Saran Balasan Utama',
  ];

  const escapeCsv = (val: unknown) => {
    const strVal = String(val ?? '').replace(/\r?\n/g, ' ');
    return `"${strVal.replace(/"/g, '""')}"`;
  };

  const rows = history.map((item) =>
    [
      item.id_analisis,
      item.waktu_analisis,
      item.nama_kontak,
      item.konteks_hubungan,
      item.metode_input,
      item.mood_terdeteksi,
      item.skor_ketertarikan,
      item.level_ketertarikan,
      item.skor_kehangatan,
      item.skor_antusiasme,
      item.green_flags_text,
      item.red_flags_text,
      item.ringkasan_analisis,
      item.saran_balasan_utama,
    ]
      .map(escapeCsv)
      .join(',')
  );

  const csvContent = '\uFEFF' + [headers.map(escapeCsv).join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute(
    'download',
    `vibecheck_riwayat_${new Date().toISOString().slice(0, 10)}.csv`
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
