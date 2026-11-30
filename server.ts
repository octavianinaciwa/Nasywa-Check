import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
]);

const SYSTEM_INSTRUCTION = `Kamu adalah analis dinamika komunikasi interpersonal dan psikologi percakapan chat berbahasa Indonesia untuk aplikasi VibeCheck Chat AI.
Tugasmu adalah membaca potongan teks percakapan atau tangkapan layar chat (WhatsApp, Instagram DM, LINE, dll.) secara objektif, empatik, membumi, dan realistis.

Prinsip analisis wajib:
1. Perhatikan pilihan kata, inisiatif bertanya balik, panjang serta usaha balasan dibandingkan pengirim lain, penggunaan emoji/tawa (wkwk, haha, dll.), serta konteks waktu/situasi (misal jam kerja, sedang lelah, atau baru kenal).
2. Jangan asal menebak ketertarikan romantis secara berlebihan. Jika lawan bicara ramah tetapi belum menunjukkan ketertarikan khusus, sampaikan apa adanya dengan hangat dan dewasa.
3. Untuk screenshot chat: bedakan posisi gelembung chat (biasanya sisi kanan = pengguna/pengirim, sisi kiri = lawan bicara yang sedang dianalisis). Fokus menilai mood dan sinyal dari lawan bicara (sisi kiri), sambil tetap melihat konteks percakapannya.
4. Gunakan bahasa Indonesia yang natural, sopan, modern, dan tidak menghakimi.
5. Pastikan hasil JSON persis mengikuti skema yang diminta:
   - mood_terdeteksi: salah satu persis dari "Antusias & Hangat", "Santai / Ramah", "Sibuk / Lelah", "Dingin / Dry Text", atau "Bad Mood / Sensitif"
   - level_ketertarikan: salah satu persis dari "Sinyal Kuat (Tertarik)", "Ramah / Masih Penjajakan", "Netral / Sebatas Teman", atau "Minim Sinyal / Pasif"
   - green_flags: 2-4 poin sinyal positif yang benar-benar terlihat di chat
   - red_flags: 1-3 poin sinyal kehati-hatian atau hambatan komunikasi di chat
   - ringkasan_analisis: 2-3 kalimat membumi mengenai suasana hati lawan bicara dan arah ketertarikannya
   - saran_balasan: tepat 3 opsi balasan natural dan tidak terkesan memaksa (dengan gaya berbeda, misalnya: "Santai / Playful", "Hangat / Perhatian", "Kasual / Ringan").`;

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    mood_terdeteksi: {
      type: Type.STRING,
      enum: [
        'Antusias & Hangat',
        'Santai / Ramah',
        'Sibuk / Lelah',
        'Dingin / Dry Text',
        'Bad Mood / Sensitif',
      ],
    },
    skor_ketertarikan: {
      type: Type.INTEGER,
      description: 'Persentase sinyal ketertarikan dari 0 sampai 100.',
    },
    level_ketertarikan: {
      type: Type.STRING,
      enum: [
        'Sinyal Kuat (Tertarik)',
        'Ramah / Masih Penjajakan',
        'Netral / Sebatas Teman',
        'Minim Sinyal / Pasif',
      ],
    },
    skor_kehangatan: {
      type: Type.INTEGER,
      description: 'Skor kehangatan nada bahasa dari 0 sampai 100.',
    },
    skor_antusiasme: {
      type: Type.INTEGER,
      description: 'Skor antusiasme & usaha membalas dari 0 sampai 100.',
    },
    green_flags: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '2 sampai 4 poin sinyal positif yang terlihat pada chat.',
    },
    red_flags: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '1 sampai 3 poin sinyal kehati-hatian atau hambatan komunikasi.',
    },
    ringkasan_analisis: {
      type: Type.STRING,
      description: 'Penjelasan 2-3 kalimat yang membumi dan objektif.',
    },
    saran_balasan: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          gaya: {
            type: Type.STRING,
            description: 'Gaya balasan, misal Santai / Playful, Hangat / Perhatian, Kasual / Ringan.',
          },
          balasan: {
            type: Type.STRING,
            description: 'Teks contoh balasan chat yang natural siap salin.',
          },
        },
        required: ['gaya', 'balasan'],
      },
    },
  },
  required: [
    'mood_terdeteksi',
    'skor_ketertarikan',
    'level_ketertarikan',
    'skor_kehangatan',
    'skor_antusiasme',
    'green_flags',
    'red_flags',
    'ringkasan_analisis',
    'saran_balasan',
  ],
};

function getConfiguredApiKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'MY_GEMINI_API_KEY') return null;
  return key;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      geminiConfigured: Boolean(getConfiguredApiKey()),
    });
  });

  app.post('/api/analyze', async (req, res) => {
    try {
      const body = req.body as {
        contactName?: unknown;
        relationshipContext?: unknown;
        inputMethod?: unknown;
        chatText?: unknown;
        imageBase64?: unknown;
        imageMimeType?: unknown;
      };

      const contactName =
        typeof body.contactName === 'string' && body.contactName.trim()
          ? body.contactName.trim().slice(0, 80)
          : 'Lawan Bicara';
      const relationshipContext =
        typeof body.relationshipContext === 'string' && body.relationshipContext.trim()
          ? body.relationshipContext.trim().slice(0, 80)
          : 'Baru Kenal / PDKT';
      const inputMethod = body.inputMethod === 'screenshot' ? 'screenshot' : 'text';
      const chatText = typeof body.chatText === 'string' ? body.chatText.trim() : '';
      const imageBase64 =
        typeof body.imageBase64 === 'string' ? body.imageBase64.trim() : '';
      const imageMimeType =
        typeof body.imageMimeType === 'string'
          ? body.imageMimeType.trim().toLowerCase()
          : '';

      if (inputMethod === 'text' && chatText.length < 3) {
        return res.status(400).json({
          error: 'Silakan tempelkan potongan teks percakapan terlebih dahulu.',
        });
      }

      if (inputMethod === 'screenshot') {
        if (!imageBase64 || !ALLOWED_MIME_TYPES.has(imageMimeType)) {
          return res.status(400).json({
            error:
              'Screenshot tidak valid. Unggah gambar berformat PNG, JPG, WEBP, atau GIF.',
          });
        }
      }

      const apiKey = getConfiguredApiKey();
      if (!apiKey) {
        return res.status(503).json({
          code: 'NO_API_KEY',
          fallbackAllowed: inputMethod === 'text',
          error:
            inputMethod === 'text'
              ? 'GEMINI_API_KEY belum diatur di server. Menggunakan analisis teks lokal.'
              : 'GEMINI_API_KEY belum diatur di Settings > Secrets untuk membaca screenshot chat. Anda dapat menggunakan tab Paste Teks Chat dengan mode analisis lokal.',
        });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const promptContext = `Nama / Inisial Kontak: ${contactName}
Konteks Hubungan: ${relationshipContext}
Metode Input: ${inputMethod === 'screenshot' ? 'Screenshot Chat' : 'Teks Chat'}
${chatText ? `\nCatatan/Teks Percakapan:\n${chatText.slice(0, 12000)}` : '\nSilakan baca seluruh isi percakapan dari tangkapan layar terlampir.'}

Analisis mood lawan bicara saat ini dan sinyal ketertarikannya secara objektif serta berikan 3 opsi saran balasan yang natural.`;

      const contents =
        inputMethod === 'screenshot'
          ? {
              parts: [
                {
                  inlineData: {
                    mimeType: imageMimeType === 'image/jpg' ? 'image/jpeg' : imageMimeType,
                    data: imageBase64,
                  },
                },
                { text: promptContext },
              ],
            }
          : promptContext;

      const runGenerate = () =>
        ai.models.generateContent({
          model: 'gemini-3.8-flash',
          contents,
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
            responseMimeType: 'application/json',
            responseSchema: RESPONSE_SCHEMA,
            thinkingConfig: {
              thinkingLevel: ThinkingLevel.LOW,
            },
          },
        });

      let response;
      const retryDelays = [700, 1400];
      for (let attempt = 0; attempt <= retryDelays.length; attempt++) {
        try {
          response = await runGenerate();
          break;
        } catch (err: unknown) {
          const errStatus = (err as { status?: number })?.status;
          const isTransient = errStatus === 503 || errStatus === 429;
          if (!isTransient || attempt === retryDelays.length) {
            throw err;
          }
          await new Promise((resolve) => setTimeout(resolve, retryDelays[attempt]));
        }
      }

      const rawText = (response?.text ?? '').trim();
      if (!rawText) {
        return res.status(502).json({
          error: 'Model Gemini tidak mengembalikan respons teks. Silakan coba lagi.',
        });
      }

      const parsed = JSON.parse(rawText);
      return res.json({
        mode: 'gemini',
        result: parsed,
      });
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string };
      const status =
        typeof errorObj?.status === 'number' && errorObj.status >= 400
          ? errorObj.status
          : 500;
      const message =
        errorObj?.message || 'Terjadi kendala saat menganalisis percakapan dengan Gemini.';

      return res.status(status).json({
        error: message,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VibeCheck Chat AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
