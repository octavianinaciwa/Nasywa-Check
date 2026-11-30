import type {
  ChatAnalysisResult,
  InterestLevel,
  MoodType,
  RelationshipContext,
  ReplySuggestion,
} from '../types/vibecheck';

const WARM_MARKERS = [
  'wkwk',
  'haha',
  'hehe',
  'hihi',
  'iyaa',
  'banget',
  'seru',
  'makasih',
  'terima kasih',
  'semangat',
  'hati-hati',
  'hati2',
  'kangen',
  'seneng',
  'senang',
  'lucu',
  'gemes',
  'asik',
  'asyik',
  'boleh banget',
  'ayok',
  'yuk',
  'gimana',
  'cerita',
  'dong',
  'nih',
  'sih',
  'deh',
  'yaa',
  'lahh',
];

const DRY_MARKERS = [
  'oh',
  'o',
  'y',
  'ya',
  'iya',
  'ok',
  'oke',
  'k',
  'gpp',
  'gapapa',
  'terserah',
  'bebas',
  'gt',
  'gitu',
  'hmm',
  'hm',
  'entahlah',
  'sibuk',
  'nanti aja',
  'males',
];

const BUSY_MARKERS = [
  'maaf',
  'sorry',
  'sori',
  'baru buka',
  'baru sempet',
  'baru sempat',
  'lagi kerja',
  'lagi rapat',
  'meeting',
  'tugas',
  'lembur',
  'capek',
  'lelah',
  'ngantuk',
  'sibuk',
  'padat',
  'kuliah',
  'kelas',
  'nyetir',
  'di jalan',
];

const SENSITIVE_MARKERS = [
  'cape',
  'kesel',
  'kesal',
  'bete',
  'bt',
  'bad mood',
  'badmood',
  'sedih',
  'pusing',
  'stres',
  'stress',
  'kecewa',
  'marah',
  'sudahlah',
  'au ah',
  'gatau',
  'ga tau',
  'bodo amat',
];

const EMOJI_REGEX =
  /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F900}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu;

function clamp(val: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(val)));
}

function parseTimestampMinutes(line: string): number | null {
  const match = line.match(/\b(\d{1,2})[:.](\d{2})\b/);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h > 23 || m > 59) return null;
  return h * 60 + m;
}

export function analyzeChatLocally(
  chatText: string,
  contactName: string,
  relationshipContext: RelationshipContext | string
): ChatAnalysisResult {
  const rawLines = chatText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const otherLines: string[] = [];
  const selfLines: string[] = [];
  const timestamps: number[] = [];

  for (const line of rawLines) {
    const ts = parseTimestampMinutes(line);
    if (ts !== null) timestamps.push(ts);

    const lower = line.toLowerCase();
    const cleaned = line
      .replace(/^\[?\d{1,2}[:.]\d{2}\]?\s*-?\s*/i, '')
      .trim();

    if (/^(aku|saya|me|gw|gua)\s*:/i.test(cleaned)) {
      selfLines.push(cleaned.replace(/^(aku|saya|me|gw|gua)\s*:/i, '').trim());
    } else if (/^[^:]{1,28}:/.test(cleaned)) {
      const prefix = cleaned.split(':')[0].toLowerCase().trim();
      if (prefix === 'aku' || prefix === 'saya' || prefix === 'me') {
        selfLines.push(cleaned.slice(cleaned.indexOf(':') + 1).trim());
      } else {
        otherLines.push(cleaned.slice(cleaned.indexOf(':') + 1).trim());
      }
    } else if (lower.length > 0) {
      otherLines.push(cleaned);
    }
  }

  const targetLines = otherLines.length > 0 ? otherLines : rawLines;
  const combinedTarget = targetLines.join(' ').toLowerCase();

  const avgTargetLen =
    targetLines.reduce((sum, l) => sum + l.length, 0) /
    Math.max(1, targetLines.length);
  const avgSelfLen =
    selfLines.length > 0
      ? selfLines.reduce((sum, l) => sum + l.length, 0) / selfLines.length
      : avgTargetLen;

  const lengthRatio = avgSelfLen > 0 ? avgTargetLen / avgSelfLen : 1;

  const questionCount = (combinedTarget.match(/\?/g) || []).length;
  const exclamationCount = (combinedTarget.match(/!/g) || []).length;
  const emojiMatches = targetLines.join(' ').match(EMOJI_REGEX) || [];

  let warmHits = 0;
  for (const marker of WARM_MARKERS) {
    if (combinedTarget.includes(marker)) warmHits += 1;
  }

  let dryHits = 0;
  for (const line of targetLines) {
    const normalized = line.toLowerCase().replace(/[.!,?]/g, '').trim();
    if (DRY_MARKERS.includes(normalized) || normalized.length <= 4) {
      dryHits += 1;
    }
  }

  let busyHits = 0;
  for (const marker of BUSY_MARKERS) {
    if (combinedTarget.includes(marker)) busyHits += 1;
  }

  let sensitiveHits = 0;
  for (const marker of SENSITIVE_MARKERS) {
    if (combinedTarget.includes(marker)) sensitiveHits += 1;
  }

  // Response gap evaluation if timestamps exist
  let avgGapMinutes: number | null = null;
  if (timestamps.length >= 2) {
    const gaps: number[] = [];
    for (let i = 1; i < timestamps.length; i++) {
      let diff = timestamps[i] - timestamps[i - 1];
      if (diff < 0) diff += 24 * 60;
      if (diff >= 0 && diff <= 360) gaps.push(diff);
    }
    if (gaps.length > 0) {
      avgGapMinutes = gaps.reduce((a, b) => a + b, 0) / gaps.length;
    }
  }

  const dryRatio = dryHits / Math.max(1, targetLines.length);

  let warmth = 50;
  warmth += Math.min(25, warmHits * 6);
  warmth += Math.min(12, emojiMatches.length * 4);
  warmth += Math.min(8, exclamationCount * 3);
  warmth -= Math.min(30, dryRatio * 42);
  warmth -= Math.min(18, sensitiveHits * 9);
  if (busyHits > 0 && warmHits > 0) warmth += 4;
  warmth = clamp(warmth, 15, 96);

  let enthusiasm = 46;
  enthusiasm += Math.min(24, questionCount * 9);
  enthusiasm += Math.min(18, (avgTargetLen - 18) * 0.45);
  enthusiasm += Math.min(10, lengthRatio >= 0.85 ? 8 : -8);
  enthusiasm += Math.min(10, warmHits * 3);
  enthusiasm -= Math.min(28, dryRatio * 40);
  if (avgGapMinutes !== null) {
    if (avgGapMinutes <= 5) enthusiasm += 8;
    else if (avgGapMinutes >= 60) enthusiasm -= 8;
  }
  enthusiasm = clamp(enthusiasm, 12, 95);

  let interest = warmth * 0.48 + enthusiasm * 0.52;
  if (relationshipContext === 'Teman Dekat') {
    interest = interest * 0.92 + 4;
  } else if (relationshipContext === 'Rekan Tugas/Organisasi') {
    interest = interest * 0.88 + 2;
  }
  const skorKetertarikan = clamp(interest, 14, 95);

  let mood: MoodType = 'Santai / Ramah';
  if (sensitiveHits >= 2 || (sensitiveHits >= 1 && warmth < 45)) {
    mood = 'Bad Mood / Sensitif';
  } else if (dryRatio >= 0.5 && warmHits === 0 && questionCount === 0) {
    mood = 'Dingin / Dry Text';
  } else if (busyHits >= 1 && (avgTargetLen < 45 || warmth < 68)) {
    mood = 'Sibuk / Lelah';
  } else if (warmth >= 70 && enthusiasm >= 65) {
    mood = 'Antusias & Hangat';
  } else if (warmth < 42 && enthusiasm < 40) {
    mood = 'Dingin / Dry Text';
  }

  let level: InterestLevel = 'Netral / Sebatas Teman';
  if (skorKetertarikan >= 74) {
    level = 'Sinyal Kuat (Tertarik)';
  } else if (skorKetertarikan >= 54) {
    level = 'Ramah / Masih Penjajakan';
  } else if (skorKetertarikan >= 36) {
    level = 'Netral / Sebatas Teman';
  } else {
    level = 'Minim Sinyal / Pasif';
  }

  const greenFlags: string[] = [];
  if (questionCount >= 1) {
    greenFlags.push(
      `Terdapat ${questionCount} pertanyaan balik yang menunjukkan usaha menjaga alur obrolan.`
    );
  }
  if (warmHits >= 2 || emojiMatches.length >= 1) {
    greenFlags.push(
      'Pemilihan kata ekspresif, tawa ringan, atau emoji memberi nuansa obrolan yang cair dan bersahabat.'
    );
  }
  if (avgTargetLen >= 35 || lengthRatio >= 0.85) {
    greenFlags.push(
      'Panjang balasan cukup seimbang dan informatif, menandakan ia meluangkan atensi saat mengetik.'
    );
  }
  if (avgGapMinutes !== null && avgGapMinutes <= 10) {
    greenFlags.push(
      `Ritme balas relatif sigap (rata-rata jeda sekitar ${Math.round(avgGapMinutes)} menit).`
    );
  }
  if (greenFlags.length < 2) {
    greenFlags.push(
      busyHits > 0
        ? 'Tetap memberi konteks atau penjelasan saat sedang sibuk alih-alih menghilang tanpa kabar.'
        : 'Masih merespons percakapan dengan sopan tanpa nada penolakan keras.'
    );
    if (greenFlags.length < 2) {
      greenFlags.push(
        'Masih ada ruang terbuka untuk mengarahkan obrolan ke topik yang lebih personal atau santai.'
      );
    }
  }

  const redFlags: string[] = [];
  if (dryRatio >= 0.35) {
    redFlags.push(
      'Beberapa balasan terasa sangat singkat (1–2 kata) sehingga percakapan berisiko cepat buntu.'
    );
  }
  if (questionCount === 0) {
    redFlags.push(
      'Belum terlihat pertanyaan balik untuk menggali balik kabarmu atau topik yang kamu bawa.'
    );
  }
  if (busyHits >= 1) {
    redFlags.push(
      'Ada sinyal keterbatasan waktu atau energi (sibuk/lelah) yang membuat fokusnya terbagi.'
    );
  }
  if (sensitiveHits >= 1) {
    redFlags.push(
      'Terdeteksi nuansa emosi kurang nyaman atau lelah mental; hindari topik yang mendesak.'
    );
  }
  if (redFlags.length === 0) {
    redFlags.push(
      'Perlu melihat konsistensi di beberapa sesi chat berikutnya agar tidak salah menafsirkan keramahan biasa.'
    );
  }

  const displayContact = contactName.trim() || 'Lawan bicara';
  const ringkasan = `${displayContact} saat ini menunjukkan suasana hati "${mood}" dengan skor ketertarikan lokal sekitar ${skorKetertarikan}% dalam konteks ${relationshipContext}. ${
    questionCount > 0 && warmHits > 0
      ? 'Ada usaha menjaga kehangatan lewat kata ekspresif dan pertanyaan balik, meski tetap perlu membaca konsistensi ke depan.'
      : busyHits > 0
      ? 'Balasan yang agak ringkas tampak dipengaruhi kondisi sibuk atau lelah, sehingga memberi ruang bernapas akan lebih bijak.'
      : 'Alur balasan cenderung pasif atau masih menjaga jarak wajar, sehingga pendekatan ringan tanpa tekanan lebih disarankan.'
  }`;

  const saranBalasan: ReplySuggestion[] = buildContextualReplies(
    mood,
    displayContact
  );

  return {
    mood_terdeteksi: mood,
    skor_ketertarikan: skorKetertarikan,
    level_ketertarikan: level,
    skor_kehangatan: warmth,
    skor_antusiasme: enthusiasm,
    green_flags: greenFlags.slice(0, 4),
    red_flags: redFlags.slice(0, 3),
    ringkasan_analisis: ringkasan,
    saran_balasan: saranBalasan,
  };
}

function buildContextualReplies(
  mood: MoodType,
  contactName: string
): ReplySuggestion[] {
  if (mood === 'Antusias & Hangat') {
    return [
      {
        gaya: 'Santai / Playful',
        balasan: `Wkwk bisa aja nih ${contactName}, btw kalau dilanjutin sambil ngopi atau cerita langsung kayaknya makin seru deh haha.`,
      },
      {
        gaya: 'Hangat / Perhatian',
        balasan: `Seneng deh denger ceritanya! Terus setelah itu gimana kelanjutannya? Aku penasaran nih.`,
      },
      {
        gaya: 'Kasual / Ringan',
        balasan: `Haha relatable banget sih itu. Hari ini aktivitasmu lagi santai atau masih padet nih?`,
      },
    ];
  }

  if (mood === 'Sibuk / Lelah') {
    return [
      {
        gaya: 'Hangat / Perhatian',
        balasan: `Siap, selesain dulu aja kerjaanmu ya. Nanti kalau udah agak longgar dan sempet istirahat, kabarin aja santai kok!`,
      },
      {
        gaya: 'Santai / Playful',
        balasan: `Semangat ya! Jangan lupa minum air dulu biar nggak oleng hehe, lanjutin dulu aja aktivitasnya.`,
      },
      {
        gaya: 'Kasual / Ringan',
        balasan: `Oke aman kok, take your time ya. Istirahat yang cukup nanti malem!`,
      },
    ];
  }

  if (mood === 'Bad Mood / Sensitif') {
    return [
      {
        gaya: 'Hangat / Perhatian',
        balasan: `Kedengerannya hari ini lumayan berat ya. Kalau kamu lagi butuh cerita atau sekadar butuh waktu tenang dulu, aku ngerti banget kok.`,
      },
      {
        gaya: 'Kasual / Ringan',
        balasan: `Pelan-pelan dulu aja ya hari ini. Semoga setelah istirahat mood-nya bisa lebih enteng lagi.`,
      },
      {
        gaya: 'Santai / Playful',
        balasan: `Waduh pantes auranya lagi capek gitu. Abis ini wajib cari makanan enak biar mood balik lagi sih!`,
      },
    ];
  }

  if (mood === 'Dingin / Dry Text') {
    return [
      {
        gaya: 'Kasual / Ringan',
        balasan: `Oke deh, kayaknya kamu lagi fokus sama hal lain juga ya. Lanjutin dulu aja, nanti ngobrol lagi kapan-kapan!`,
      },
      {
        gaya: 'Santai / Playful',
        balasan: `Haha singkat padat jelas nih kayak rangkuman ujian. Lagi sibuk banget ya hari ini?`,
      },
      {
        gaya: 'Hangat / Perhatian',
        balasan: `Aku izin lanjut aktivitas dulu ya, semangat buat kegiatannya hari ini!`,
      },
    ];
  }

  return [
    {
      gaya: 'Santai / Playful',
      balasan: `Haha bener juga sih. Eh ngomong-ngomong, akhir pekan ini biasanya kamu paling suka ngapain kalau lagi santai?`,
    },
    {
      gaya: 'Hangat / Perhatian',
      balasan: `Seru juga ya denger perspektifmu. Btw hari ini overall lancar kan urusannya?`,
    },
    {
      gaya: 'Kasual / Ringan',
      balasan: `Iya sih setuju. Nanti kalau ada update seru lagi kabarin aja ya!`,
    },
  ];
}
