import {Router} from 'express';
import {eq, ilike, or} from 'drizzle-orm';
import {z} from 'zod';
import {db} from '../../src/db/index.ts';
import {culturalArticles, dictionaryEntries, locations, museumArtifacts} from '../../src/db/schema.ts';
import {getGeminiClient, WUNA_AI_SYSTEM_INSTRUCTION} from '../../src/lib/gemini.ts';
import {ensureSeeded} from '../../src/db/seed.ts';

const router = Router();

const historyMsgSchema = z.object({
  role: z.enum(['user', 'assistant']),
  text: z.string().max(1200),
});

const askSchema = z.object({
  question: z.string().trim().min(1).max(1200),
  language: z.enum(['id', 'en', 'muna']).optional().default('id'),
  history: z.array(historyMsgSchema).max(10).optional().default([]),
});

const CASUAL_RE = /^(hai|halo|hi|hey|hello|p|ping|tes|test|assalam|selamat\s+(pagi|siang|sore|malam)|apa\s+kabar|lagi\s+apa|gimana|makasih|terima\s+kasih|thanks|ok|oke|siap|mantap|keren|lucu|haha+|wkwk+)[\s!.?]*$/i;

const CULTURAL_RE = /(muna|wuna|liangkabori|liang\s+kabori|napabale|meleura|kabuto|kambuse|lapa|katumbu|kasoami|bheta|bhadu|kampurui|kaghati|karia|kabhanti|linda|tari|ganda|gambus|raja|kerajaan|sejarah|sugi|la\s+eli|kamomoose|bahasa|kamus|artefak|museum|wisata|adat|tradisi|dongeng|cerita|legenda|suku|budaya|lagu|musik|situs|gua|makanan|kuliner|pakaian|tenun|peta|atlas|kotano)/i;

function buildLangDirective(lang: 'id' | 'en' | 'muna'): string {
  if (lang === 'en') return 'Reply naturally in English.';
  if (lang === 'muna') return 'Jawab hangat dalam Bahasa Indonesia dengan selipan wamba Wuna terverifikasi (mis. bheta, kabuto, kaghati, karia) bila relevan.';
  return 'Jawab santai, hangat, dan jelas dalam Bahasa Indonesia.';
}

async function fetchRelevantContext(q: string) {
  const isPureCasual = CASUAL_RE.test(q.trim()) || (!CULTURAL_RE.test(q) && q.trim().length < 28);
  if (isPureCasual) {
    return {articles: [], dictionary: [], locations: [], artifacts: [], sources: [] as string[], usedDb: false};
  }

  await ensureSeeded();
  const words = q
    .replace(/[^\w\s-]/g, '')
    .split(/\s+/)
    .filter((w) => w.length >= 3)
    .slice(0, 5);

  const [artRows, dictRows, locRows, artifactRows] = await Promise.all([
    db
      .select({
        title: culturalArticles.title,
        moduleKey: culturalArticles.moduleKey,
        summary: culturalArticles.summary,
        verificationStatus: culturalArticles.verificationStatus,
      })
      .from(culturalArticles)
      .where(
        words.length
          ? or(
              ...words.map((w) => ilike(culturalArticles.title, `%${w}%`)),
              ...words.map((w) => ilike(culturalArticles.summary, `%${w}%`))
            )
          : eq(culturalArticles.status, 'published')
      )
      .limit(4),
    db
      .select({
        munaWord: dictionaryEntries.munaWord,
        indonesianTranslation: dictionaryEntries.indonesianTranslation,
        dialectRegion: dictionaryEntries.dialectRegion,
      })
      .from(dictionaryEntries)
      .where(
        words.length
          ? or(
              ...words.map((w) => ilike(dictionaryEntries.munaWord, `%${w}%`)),
              ...words.map((w) => ilike(dictionaryEntries.indonesianTranslation, `%${w}%`))
            )
          : eq(dictionaryEntries.status, 'approved')
      )
      .limit(6),
    db
      .select({
        name: locations.name,
        category: locations.category,
        district: locations.district,
      })
      .from(locations)
      .limit(5),
    db
      .select({
        accessionNumber: museumArtifacts.accessionNumber,
        title: museumArtifacts.title,
      })
      .from(museumArtifacts)
      .limit(4),
  ]);

  const sources = artRows.map((a) => a.title).slice(0, 4);
  return {
    articles: artRows,
    dictionary: dictRows,
    locations: locRows,
    artifacts: artifactRows,
    sources,
    usedDb: artRows.length > 0 || dictRows.length > 0,
  };
}

function formatConversationPrompt(
  q: string,
  lang: 'id' | 'en' | 'muna',
  history: Array<{role: 'user' | 'assistant'; text: string}>,
  ctx: Awaited<ReturnType<typeof fetchRelevantContext>>
): string {
  const histText =
    history.length > 0
      ? `Riwayat obrolan singkat:\n${history
          .slice(-6)
          .map((m) => `${m.role === 'user' ? 'Pengguna' : 'WUNA AI'}: ${m.text}`)
          .join('\n')}\n\n`
      : '';

  const contextBlock =
    ctx.articles.length > 0 || ctx.dictionary.length > 0
      ? `Catatan arsip WUNA terkait:\n${JSON.stringify({
          articles: ctx.articles,
          dictionary: ctx.dictionary,
          locations: ctx.locations,
          artifacts: ctx.artifacts,
        })}\n\n`
      : '';

  return `${histText}${contextBlock}${buildLangDirective(lang)}\n\nPesan pengguna: ${q}`;
}

function buildSuggestedQueries(q: string, lang: 'id' | 'en' | 'muna'): string[] {
  if (CULTURAL_RE.test(q)) {
    return lang === 'en'
      ? ['Tell me a Muna folktale', 'What is Kabuto?', 'Places to visit in Muna']
      : ['Ceritakan dongeng Muna', 'Rekomendasi wisata Muna', 'Belajar kata Muna sehari-hari'];
  }
  return lang === 'en'
    ? ['Tell me a fun Muna fact', 'Recommend a Muna song', 'Teach me a Muna word']
    : ['Ceritakan fakta seru Muna', 'Rekomendasi lagu daerah Muna', 'Ajarin 1 kata Bahasa Muna'];
}

// Fast SSE Streaming Chat Endpoint (words appear almost instantly!)
router.post('/ask-stream', async (req, res) => {
  const parsed = askSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({error: 'Pesan harus antara 1 hingga 1200 karakter.'});
    return;
  }

  const {question, language, history} = parsed.data;
  const ctx = await fetchRelevantContext(question).catch(() => ({
    articles: [],
    dictionary: [],
    locations: [],
    artifacts: [],
    sources: [],
    usedDb: false,
  }));

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  const sendEvent = (event: string, data: unknown) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  try {
    const ai = getGeminiClient();
    const prompt = formatConversationPrompt(question, language, history, ctx);

    const stream = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      system_instruction: WUNA_AI_SYSTEM_INSTRUCTION,
      input: prompt,
      generation_config: {thinking_level: 'minimal'},
      stream: true,
      store: false,
    });

    for await (const event of stream) {
      if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
        sendEvent('token', {text: event.delta.text});
      }
    }

    sendEvent('meta', {
      verificationLabel: ctx.usedDb ? 'Arsip WUNA' : CULTURAL_RE.test(question) ? 'Ringkasan Budaya' : '',
      sources: ctx.sources,
      caveat: CULTURAL_RE.test(question)
        ? 'Pastikan kembali detail sejarah khusus atau ejaan lokal dengan budayawan/penutur asli Muna.'
        : '',
      suggestedQueries: buildSuggestedQueries(question, language),
    });
    sendEvent('done', {ok: true});
    res.end();
  } catch (err) {
    console.error('WUNA AI stream error:', err);
    sendEvent('error', {
      error: 'WUNA AI sedang sibuk sejenak. Coba kirim ulang pesanmu ya.',
    });
    res.end();
  }
});

// Standard fast JSON endpoint (kept for compatibility)
router.post('/ask', async (req, res) => {
  try {
    const parsed = askSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({error: 'Pertanyaan harus antara 1 hingga 1200 karakter.'});
      return;
    }

    const {question, language, history} = parsed.data;
    const ctx = await fetchRelevantContext(question);
    const ai = getGeminiClient();
    const prompt = formatConversationPrompt(question, language, history, ctx);

    const interaction = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      system_instruction: WUNA_AI_SYSTEM_INSTRUCTION,
      input: prompt,
      generation_config: {thinking_level: 'minimal'},
      store: false,
    });

    const answer = interaction.output_text?.trim() || 'Halo! Ada yang bisa aku bantu?';
    res.json({
      answer,
      verificationLabel: ctx.usedDb ? 'Arsip WUNA' : CULTURAL_RE.test(question) ? 'Ringkasan Budaya' : 'Obrolan Santai',
      sources: ctx.sources,
      caveat: CULTURAL_RE.test(question)
        ? 'Untuk detail silsilah atau ritual khusus, konfirmasikan kembali dengan penutur asli/budayawan Muna.'
        : '',
      suggestedQueries: buildSuggestedQueries(question, language),
    });
  } catch (err) {
    console.error('WUNA AI ask error:', err);
    res.status(500).json({error: 'WUNA AI tidak dapat memproses pertanyaan saat ini.'});
  }
});

const analyzeImageSchema = z.object({
  imageBase64: z.string().min(50).max(5_000_000),
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
  note: z.string().max(400).optional().default(''),
});

router.post('/analyze-image', async (req, res) => {
  try {
    const parsed = analyzeImageSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({error: 'Format gambar tidak didukung. Gunakan JPG, PNG, atau WebP.'});
      return;
    }

    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      system_instruction: WUNA_AI_SYSTEM_INSTRUCTION,
      generation_config: {thinking_level: 'minimal'},
      input: [
        {
          type: 'image',
          mime_type: parsed.data.mimeType,
          data: parsed.data.imageBase64,
        },
        {
          type: 'text',
          text: `Identifikasi secara santai namun akurat apakah gambar ini terkait warisan budaya Muna (mis. tenun bheta, kampurui, kaghati, gua karst, kuliner kabuto/kambuse, atau artefak). Sertakan tingkat keyakinan jujur (Rendah/Sedang/Tinggi). Catatan pengguna: ${parsed.data.note || '-'}`,
        },
      ],
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            objectName: {type: 'string'},
            confidenceLevel: {type: 'string', description: 'Rendah | Sedang | Tinggi'},
            confidencePercent: {type: 'integer'},
            analysis: {type: 'string'},
            caveat: {type: 'string'},
            verificationLabel: {type: 'string'},
          },
          required: ['objectName', 'confidenceLevel', 'confidencePercent', 'analysis', 'caveat', 'verificationLabel'],
        },
      },
    });

    const text = interaction.output_text?.trim() || '{}';
    res.json(JSON.parse(text));
  } catch (err) {
    console.error('WUNA AI image analysis error:', err);
    res.status(500).json({error: 'Gagal menganalisis gambar budaya. Pastikan gambar jelas dan layanan AI aktif.'});
  }
});

export default router;
