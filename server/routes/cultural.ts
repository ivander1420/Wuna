import {Router} from 'express';
import {and, desc, eq, ilike, or, sql, asc} from 'drizzle-orm';
import {z} from 'zod';
import {db} from '../../src/db/index.ts';
import {
  culturalArticles,
  sources,
  dictionaryEntries,
  locations,
  museumArtifacts,
  archiveCapsules,
  learningLessons,
  learningProgress,
  passportStamps,
  contributions,
  notifications,
} from '../../src/db/schema.ts';
import {optionalAuth, requireAuth, type AuthRequest} from '../../src/middleware/auth.ts';
import {ensureSeeded} from '../../src/db/seed.ts';

const router = Router();

// Public bootstrap stats & overview
router.get('/overview', optionalAuth, async (_req, res) => {
  try {
    await ensureSeeded();
    const [artCount] = await db.select({count: sql<number>`count(*)::int`}).from(culturalArticles).where(eq(culturalArticles.status, 'published'));
    const [dictCount] = await db.select({count: sql<number>`count(*)::int`}).from(dictionaryEntries).where(eq(dictionaryEntries.status, 'approved'));
    const [locCount] = await db.select({count: sql<number>`count(*)::int`}).from(locations);
    const [artfCount] = await db.select({count: sql<number>`count(*)::int`}).from(museumArtifacts);
    const [lessonCount] = await db.select({count: sql<number>`count(*)::int`}).from(learningLessons);

    const featured = await db
      .select()
      .from(culturalArticles)
      .where(and(eq(culturalArticles.status, 'published'), eq(culturalArticles.isSacredRestricted, false)))
      .orderBy(desc(culturalArticles.createdAt))
      .limit(6);

    res.json({
      counts: {
        articles: artCount?.count ?? 0,
        dictionary: dictCount?.count ?? 0,
        locations: locCount?.count ?? 0,
        artifacts: artfCount?.count ?? 0,
        lessons: lessonCount?.count ?? 0,
      },
      featured,
    });
  } catch (err) {
    console.error('Overview fetch error:', err);
    res.status(500).json({error: 'Gagal memuat ringkasan budaya WUNA.'});
  }
});

// Articles list & search
router.get('/articles', optionalAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const moduleKey = typeof req.query.module === 'string' ? req.query.module.trim() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const isAdmin = req.profile && ['super_admin', 'content_admin', 'cultural_editor'].includes(req.profile.role);

    const conditions = [];
    if (!isAdmin) {
      conditions.push(eq(culturalArticles.status, 'published'));
    }
    if (moduleKey && moduleKey !== 'all') {
      conditions.push(eq(culturalArticles.moduleKey, moduleKey));
    }
    if (q) {
      const pattern = `%${q}%`;
      conditions.push(
        or(
          ilike(culturalArticles.title, pattern),
          ilike(culturalArticles.summary, pattern),
          ilike(culturalArticles.subcategory, pattern),
          ilike(culturalArticles.titleMuna, pattern)
        )
      );
    }

    const rows = await db
      .select()
      .from(culturalArticles)
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(desc(culturalArticles.updatedAt))
      .limit(60);

    const safeRows = rows.map((row) =>
      row.isSacredRestricted && !isAdmin
        ? {
            ...row,
            content: [
              {
                type: 'paragraph',
                text: 'Konten adat ini ditandai sebagai pengetahuan terbatas atau sakral dan memerlukan persetujuan pemangku adat sebelum diakses secara publik.',
              },
            ],
          }
        : row
    );

    res.json({articles: safeRows});
  } catch (err) {
    console.error('Articles fetch error:', err);
    res.status(500).json({error: 'Gagal memuat artikel budaya.'});
  }
});

router.get('/articles/:idOrSlug', optionalAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const param = req.params.idOrSlug;
    const isId = /^\d+$/.test(param);
    const rows = await db
      .select()
      .from(culturalArticles)
      .where(isId ? eq(culturalArticles.id, Number(param)) : eq(culturalArticles.slug, param))
      .limit(1);

    const article = rows[0];
    if (!article) {
      res.status(404).json({error: 'Artikel tidak ditemukan.'});
      return;
    }

    const isAdmin = req.profile && ['super_admin', 'content_admin', 'cultural_editor'].includes(req.profile.role);
    if (article.status !== 'published' && !isAdmin) {
      res.status(404).json({error: 'Artikel belum dipublikasikan.'});
      return;
    }

    await db
      .update(culturalArticles)
      .set({viewsCount: sql`${culturalArticles.viewsCount} + 1`})
      .where(eq(culturalArticles.id, article.id));

    const articleSources = await db.select().from(sources).where(eq(sources.articleId, article.id));

    res.json({
      article:
        article.isSacredRestricted && !isAdmin
          ? {
              ...article,
              content: [
                {
                  type: 'paragraph',
                  text: 'Dokumen ini berisi pengetahuan adat terbatas yang dilindungi. Akses penuh hanya diberikan kepada kurator terverifikasi dengan izin pemangku adat.',
                },
              ],
            }
          : article,
      sources: articleSources,
    });
  } catch (err) {
    console.error('Article detail error:', err);
    res.status(500).json({error: 'Gagal memuat detail artikel.'});
  }
});

// Dictionary
router.get('/dictionary', async (req, res) => {
  try {
    await ensureSeeded();
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const dialect = typeof req.query.dialect === 'string' ? req.query.dialect.trim() : '';
    const conditions = [eq(dictionaryEntries.status, 'approved')];
    if (dialect && dialect !== 'all') {
      conditions.push(eq(dictionaryEntries.dialectRegion, dialect));
    }
    if (q) {
      const pattern = `%${q}%`;
      const qCond = or(
        ilike(dictionaryEntries.munaWord, pattern),
        ilike(dictionaryEntries.indonesianTranslation, pattern),
        ilike(dictionaryEntries.englishTranslation, pattern)
      );
      if (qCond) conditions.push(qCond);
    }

    const entries = await db
      .select()
      .from(dictionaryEntries)
      .where(and(...conditions))
      .orderBy(asc(dictionaryEntries.munaWord))
      .limit(120);

    res.json({entries});
  } catch (err) {
    console.error('Dictionary error:', err);
    res.status(500).json({error: 'Gagal memuat kamus Bahasa Muna.'});
  }
});

const dictSubmitSchema = z.object({
  munaWord: z.string().trim().min(1).max(80),
  indonesianTranslation: z.string().trim().min(1).max(200),
  englishTranslation: z.string().trim().max(200).optional().default(''),
  pronunciation: z.string().trim().max(80).optional().default(''),
  dialectRegion: z.string().trim().max(80).optional().default('Umum'),
  partOfSpeech: z.string().trim().max(40).optional().default('Nomina'),
  exampleMuna: z.string().trim().max(240).optional().default(''),
  exampleId: z.string().trim().max(240).optional().default(''),
  sourceNote: z.string().trim().min(3).max(240),
});

router.post('/dictionary/contribute', requireAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = dictSubmitSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({error: 'Lengkapi kata Muna, arti Indonesia, dan keterangan sumber.'});
      return;
    }
    const [entry] = await db
      .insert(dictionaryEntries)
      .values({
        ...parsed.data,
        contributedByUserId: req.profile!.id,
        verificationStatus: 'unverified',
        status: 'pending',
      })
      .returning();

    res.status(201).json({
      entry,
      message: 'Usulan kosakata diterima dan masuk antrean pemeriksaan editor bahasa.',
    });
  } catch (err) {
    console.error('Dictionary contribute error:', err);
    res.status(500).json({error: 'Gagal mengirim usulan kosakata.'});
  }
});

// Locations (WUNA Atlas)
router.get('/locations', async (req, res) => {
  try {
    await ensureSeeded();
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const rows = await db
      .select()
      .from(locations)
      .where(category && category !== 'all' ? eq(locations.category, category) : undefined)
      .orderBy(asc(locations.name));
    res.json({locations: rows});
  } catch (err) {
    console.error('Locations error:', err);
    res.status(500).json({error: 'Gagal memuat data peta WUNA Atlas.'});
  }
});

// Museum artifacts
router.get('/museum', async (_req, res) => {
  try {
    await ensureSeeded();
    const artifacts = await db.select().from(museumArtifacts).orderBy(asc(museumArtifacts.accessionNumber));
    res.json({artifacts});
  } catch (err) {
    console.error('Museum error:', err);
    res.status(500).json({error: 'Gagal memuat koleksi museum digital.'});
  }
});

// Time Capsule archives
router.get('/capsules', async (_req, res) => {
  try {
    await ensureSeeded();
    const capsules = await db.select().from(archiveCapsules).orderBy(desc(archiveCapsules.createdAt));
    res.json({capsules});
  } catch (err) {
    console.error('Capsules error:', err);
    res.status(500).json({error: 'Gagal memuat arsip Time Capsule.'});
  }
});

// Academy lessons & progress
router.get('/academy', optionalAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const lessons = await db.select().from(learningLessons).orderBy(asc(learningLessons.orderIndex));
    let progress: Array<{lessonId: number; completed: boolean; score: number}> = [];
    if (req.profile) {
      progress = await db
        .select({
          lessonId: learningProgress.lessonId,
          completed: learningProgress.completed,
          score: learningProgress.score,
        })
        .from(learningProgress)
        .where(eq(learningProgress.userId, req.profile.id));
    }
    res.json({lessons, progress});
  } catch (err) {
    console.error('Academy error:', err);
    res.status(500).json({error: 'Gagal memuat materi WUNA Academy.'});
  }
});

const quizSubmitSchema = z.object({
  lessonId: z.number().int().positive(),
  answerIndex: z.number().int().min(0).max(10),
});

router.post('/academy/submit', requireAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = quizSubmitSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({error: 'Jawaban kuis tidak valid.'});
      return;
    }
    const [lesson] = await db
      .select()
      .from(learningLessons)
      .where(eq(learningLessons.id, parsed.data.lessonId))
      .limit(1);
    if (!lesson) {
      res.status(404).json({error: 'Materi tidak ditemukan.'});
      return;
    }
    const correct = parsed.data.answerIndex === lesson.quizAnswerIndex;
    const score = correct ? 100 : 0;

    await db
      .insert(learningProgress)
      .values({
        userId: req.profile!.id,
        lessonId: lesson.id,
        completed: correct,
        score,
        completedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [learningProgress.userId, learningProgress.lessonId],
        set: {
          completed: sql`${learningProgress.completed} OR ${correct}`,
          score: sql`GREATEST(${learningProgress.score}, ${score})`,
          completedAt: new Date(),
        },
      });

    if (correct) {
      await db
        .insert(passportStamps)
        .values({
          userId: req.profile!.id,
          itemType: 'lesson',
          itemKey: `lesson_${lesson.id}`,
          itemTitle: lesson.title,
        })
        .onConflictDoNothing();
    }

    res.json({
      correct,
      score,
      explanation: lesson.quizExplanation,
      correctAnswerIndex: lesson.quizAnswerIndex,
    });
  } catch (err) {
    console.error('Academy submit error:', err);
    res.status(500).json({error: 'Gagal menyimpan hasil kuis.'});
  }
});

// Passport stamps
router.get('/passport', requireAuth, async (req: AuthRequest, res) => {
  try {
    const stamps = await db
      .select()
      .from(passportStamps)
      .where(eq(passportStamps.userId, req.profile!.id))
      .orderBy(desc(passportStamps.stampedAt));
    res.json({stamps});
  } catch (err) {
    console.error('Passport error:', err);
    res.status(500).json({error: 'Gagal memuat WUNA Passport.'});
  }
});

const stampSchema = z.object({
  itemType: z.enum(['location', 'module', 'artifact', 'lesson']),
  itemKey: z.string().trim().min(1).max(120),
  itemTitle: z.string().trim().min(1).max(180),
});

router.post('/passport/stamp', requireAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = stampSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({error: 'Data stempel passport tidak valid.'});
      return;
    }
    const [stamp] = await db
      .insert(passportStamps)
      .values({
        userId: req.profile!.id,
        ...parsed.data,
      })
      .onConflictDoNothing()
      .returning();

    res.status(201).json({stamp: stamp ?? null, message: 'Berhasil tercatat di WUNA Passport.'});
  } catch (err) {
    console.error('Passport stamp error:', err);
    res.status(500).json({error: 'Gagal menambahkan catatan passport.'});
  }
});

// Community Contributions
const contributionSchema = z.object({
  type: z.enum(['kosakata', 'foto_lama', 'cerita_rakyat', 'tradisi', 'sejarah_desa', 'wawancara', 'koreksi']),
  title: z.string().trim().min(3).max(160),
  content: z.string().trim().min(10).max(5000),
  sourceNote: z.string().trim().min(3).max(500),
  rightsConsent: z.boolean().refine((v) => v === true, 'Persetujuan penggunaan materi wajib dicentang.'),
  attributionName: z.string().trim().max(120).optional().default(''),
});

router.get('/contributions/mine', requireAuth, async (req: AuthRequest, res) => {
  try {
    const rows = await db
      .select()
      .from(contributions)
      .where(eq(contributions.userId, req.profile!.id))
      .orderBy(desc(contributions.createdAt));
    res.json({contributions: rows});
  } catch (err) {
    console.error('My contributions error:', err);
    res.status(500).json({error: 'Gagal memuat daftar kontribusi.'});
  }
});

router.post('/contributions', requireAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = contributionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({error: parsed.error.issues[0]?.message || 'Data kontribusi belum lengkap.'});
      return;
    }
    const [created] = await db
      .insert(contributions)
      .values({
        userId: req.profile!.id,
        type: parsed.data.type,
        title: parsed.data.title,
        content: parsed.data.content,
        sourceNote: parsed.data.sourceNote,
        rightsConsent: parsed.data.rightsConsent,
        attributionName: parsed.data.attributionName || req.profile!.displayName,
        status: 'pending',
      })
      .returning();

    await db.insert(notifications).values({
      userId: req.profile!.id,
      type: 'contribution',
      referenceId: created.id,
      title: 'Kontribusi masuk antrean tinjauan',
      body: `"${created.title}" sedang menunggu verifikasi kurator WUNA.`,
    });

    res.status(201).json({contribution: created});
  } catch (err) {
    console.error('Contribution create error:', err);
    res.status(500).json({error: 'Gagal mengirim kontribusi budaya.'});
  }
});

export default router;
