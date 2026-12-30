import {Router} from 'express';
import {desc, eq, sql} from 'drizzle-orm';
import {z} from 'zod';
import {db} from '../../src/db/index.ts';
import {
  profiles,
  culturalArticles,
  dictionaryEntries,
  contributions,
  reports,
  posts,
  replies,
  revisionHistory,
  auditLogs,
  locations,
  museumArtifacts,
} from '../../src/db/schema.ts';
import {
  requireAuth,
  requireRole,
  isProtectedSuperAdminEmail,
  type AuthRequest,
} from '../../src/middleware/auth.ts';

const router = Router();
const STUDIO_ROLES = ['super_admin', 'content_admin', 'cultural_editor', 'moderator'] as const;
const EDITOR_ROLES = ['super_admin', 'content_admin', 'cultural_editor'] as const;

router.use(requireAuth, requireRole([...STUDIO_ROLES]));

async function logAudit(req: AuthRequest, action: string, targetType: string, targetId: string, details: string) {
  await db.insert(auditLogs).values({
    actorUserId: req.profile!.id,
    actorEmail: req.profile!.email,
    action,
    targetType,
    targetId,
    details,
  });
}

router.get('/dashboard', async (_req, res) => {
  try {
    const [uCount] = await db.select({count: sql<number>`count(*)::int`}).from(profiles);
    const [aCount] = await db.select({count: sql<number>`count(*)::int`}).from(culturalArticles);
    const [pubCount] = await db.select({count: sql<number>`count(*)::int`}).from(culturalArticles).where(eq(culturalArticles.status, 'published'));
    const [draftCount] = await db.select({count: sql<number>`count(*)::int`}).from(culturalArticles).where(eq(culturalArticles.status, 'draft'));
    const [pCount] = await db.select({count: sql<number>`count(*)::int`}).from(posts);
    const [cPending] = await db.select({count: sql<number>`count(*)::int`}).from(contributions).where(eq(contributions.status, 'pending'));
    const [dPending] = await db.select({count: sql<number>`count(*)::int`}).from(dictionaryEntries).where(eq(dictionaryEntries.status, 'pending'));
    const [rOpen] = await db.select({count: sql<number>`count(*)::int`}).from(reports).where(eq(reports.status, 'open'));
    const [viewsRow] = await db.select({total: sql<number>`coalesce(sum(views_count), 0)::int`}).from(culturalArticles);

    const recentLogs = await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(15);

    res.json({
      stats: {
        users: uCount?.count ?? 0,
        articles: aCount?.count ?? 0,
        published: pubCount?.count ?? 0,
        drafts: draftCount?.count ?? 0,
        posts: pCount?.count ?? 0,
        pendingContributions: cPending?.count ?? 0,
        pendingDictionary: dPending?.count ?? 0,
        openReports: rOpen?.count ?? 0,
        totalArticleViews: viewsRow?.total ?? 0,
      },
      recentLogs,
    });
  } catch (err) {
    console.error('Studio dashboard error:', err);
    res.status(500).json({error: 'Gagal memuat statistik WUNA Studio.'});
  }
});

// Articles CRUD
router.get('/articles', async (_req, res) => {
  try {
    const rows = await db.select().from(culturalArticles).orderBy(desc(culturalArticles.updatedAt));
    res.json({articles: rows});
  } catch (err) {
    console.error('Studio articles error:', err);
    res.status(500).json({error: 'Gagal memuat artikel CMS.'});
  }
});

const articleSchema = z.object({
  title: z.string().trim().min(3).max(180),
  titleEn: z.string().trim().max(180).optional().default(''),
  titleMuna: z.string().trim().max(180).optional().default(''),
  moduleKey: z.enum(['sejarah', 'tarian', 'musik', 'kuliner', 'pakaian', 'wisata', 'adat', 'bahasa', 'sastra', 'kehidupan', 'tokoh', 'museum']),
  subcategory: z.string().trim().max(80).optional().default('Umum'),
  summary: z.string().trim().min(10).max(500),
  bodyText: z.string().trim().min(20).max(20000),
  imageUrl: z.string().max(400).optional().default(''),
  mediaRights: z.string().trim().max(180).optional().default('Arsip Digital WUNA'),
  authorName: z.string().trim().max(120).optional().default('Tim Kurasi WUNA'),
  verificationStatus: z.enum(['verified_document', 'academic_interpretation', 'oral_tradition', 'unverified']),
  status: z.enum(['published', 'draft', 'scheduled']).optional().default('draft'),
  isSacredRestricted: z.boolean().optional().default(false),
  tags: z.array(z.string().trim().max(40)).max(10).optional().default([]),
  changeSummary: z.string().trim().max(200).optional().default('Pembaruan konten melalui WUNA Studio'),
});

function toBlocks(bodyText: string) {
  return bodyText
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean)
    .map((b) => {
      if (b.startsWith('## ')) return {type: 'heading', heading: b.slice(3).trim()};
      if (b.startsWith('> ')) return {type: 'quote', text: b.slice(2).trim()};
      if (b.startsWith('- ')) {
        return {
          type: 'list',
          items: b
            .split('\n')
            .map((line) => line.replace(/^-\s*/, '').trim())
            .filter(Boolean),
        };
      }
      return {type: 'paragraph', text: b};
    });
}

function makeSlug(title: string) {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
  return `${base || 'artikel'}-${Date.now().toString(36)}`;
}

router.post('/articles', requireRole([...EDITOR_ROLES]), async (req: AuthRequest, res) => {
  try {
    const parsed = articleSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({error: parsed.error.issues[0]?.message || 'Data artikel tidak valid.'});
      return;
    }
    const [created] = await db
      .insert(culturalArticles)
      .values({
        slug: makeSlug(parsed.data.title),
        moduleKey: parsed.data.moduleKey,
        subcategory: parsed.data.subcategory,
        title: parsed.data.title,
        titleEn: parsed.data.titleEn,
        titleMuna: parsed.data.titleMuna,
        summary: parsed.data.summary,
        content: toBlocks(parsed.data.bodyText),
        imageUrl: parsed.data.imageUrl.startsWith('/') || parsed.data.imageUrl.startsWith('https://') ? parsed.data.imageUrl : '',
        mediaRights: parsed.data.mediaRights,
        authorName: parsed.data.authorName || req.profile!.displayName,
        verificationStatus: parsed.data.verificationStatus,
        status: parsed.data.status,
        isSacredRestricted: parsed.data.isSacredRestricted,
        tags: parsed.data.tags,
        readingMinutes: Math.max(2, Math.round(parsed.data.bodyText.split(/\s+/).length / 180)),
        createdByUserId: req.profile!.id,
      })
      .returning();

    await logAudit(req, 'CREATE_ARTICLE', 'article', String(created.id), `Membuat artikel "${created.title}" (${created.status})`);
    res.status(201).json({article: created});
  } catch (err) {
    console.error('Studio create article error:', err);
    res.status(500).json({error: 'Gagal menyimpan artikel baru.'});
  }
});

router.put('/articles/:id', requireRole([...EDITOR_ROLES]), async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const parsed = articleSchema.safeParse(req.body);
    if (!parsed.success || !Number.isInteger(id)) {
      res.status(400).json({error: 'Data perubahan artikel tidak valid.'});
      return;
    }
    const [existing] = await db.select().from(culturalArticles).where(eq(culturalArticles.id, id)).limit(1);
    if (!existing) {
      res.status(404).json({error: 'Artikel tidak ditemukan.'});
      return;
    }

    await db.insert(revisionHistory).values({
      articleId: id,
      editorUserId: req.profile!.id,
      editorName: req.profile!.displayName,
      changeSummary: parsed.data.changeSummary,
      previousSnapshot: {
        title: existing.title,
        summary: existing.summary,
        status: existing.status,
        verificationStatus: existing.verificationStatus,
      },
    });

    const [updated] = await db
      .update(culturalArticles)
      .set({
        moduleKey: parsed.data.moduleKey,
        subcategory: parsed.data.subcategory,
        title: parsed.data.title,
        titleEn: parsed.data.titleEn,
        titleMuna: parsed.data.titleMuna,
        summary: parsed.data.summary,
        content: toBlocks(parsed.data.bodyText),
        imageUrl: parsed.data.imageUrl.startsWith('/') || parsed.data.imageUrl.startsWith('https://') ? parsed.data.imageUrl : existing.imageUrl,
        mediaRights: parsed.data.mediaRights,
        authorName: parsed.data.authorName,
        verificationStatus: parsed.data.verificationStatus,
        status: parsed.data.status,
        isSacredRestricted: parsed.data.isSacredRestricted,
        tags: parsed.data.tags,
        updatedAt: new Date(),
      })
      .where(eq(culturalArticles.id, id))
      .returning();

    await logAudit(req, 'UPDATE_ARTICLE', 'article', String(id), `Memperbarui artikel "${updated.title}"`);
    res.json({article: updated});
  } catch (err) {
    console.error('Studio update article error:', err);
    res.status(500).json({error: 'Gagal memperbarui artikel.'});
  }
});

router.delete('/articles/:id', requireRole(['super_admin', 'content_admin']), async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const [deleted] = await db.delete(culturalArticles).where(eq(culturalArticles.id, id)).returning();
    if (!deleted) {
      res.status(404).json({error: 'Artikel tidak ditemukan.'});
      return;
    }
    await logAudit(req, 'DELETE_ARTICLE', 'article', String(id), `Menghapus artikel "${deleted.title}"`);
    res.json({deleted: true});
  } catch (err) {
    console.error('Studio delete article error:', err);
    res.status(500).json({error: 'Gagal menghapus artikel.'});
  }
});

router.get('/articles/:id/revisions', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const rows = await db
      .select()
      .from(revisionHistory)
      .where(eq(revisionHistory.articleId, id))
      .orderBy(desc(revisionHistory.createdAt))
      .limit(20);
    res.json({revisions: rows});
  } catch (err) {
    console.error('Revisions error:', err);
    res.status(500).json({error: 'Gagal memuat riwayat revisi.'});
  }
});

// Contributions moderation
router.get('/contributions', async (_req, res) => {
  try {
    const rows = await db
      .select({
        contribution: contributions,
        submitter: {username: profiles.username, displayName: profiles.displayName, email: profiles.email},
      })
      .from(contributions)
      .innerJoin(profiles, eq(contributions.userId, profiles.id))
      .orderBy(desc(contributions.createdAt))
      .limit(50);
    res.json({contributions: rows});
  } catch (err) {
    console.error('Studio contributions error:', err);
    res.status(500).json({error: 'Gagal memuat antrean kontribusi.'});
  }
});

router.patch('/contributions/:id', requireRole([...EDITOR_ROLES]), async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const parsed = z
      .object({
        status: z.enum(['pending', 'in_review', 'approved', 'rejected']),
        reviewerNote: z.string().max(400).optional().default(''),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({error: 'Status tinjauan tidak valid.'});
      return;
    }
    const [updated] = await db
      .update(contributions)
      .set({
        status: parsed.data.status,
        reviewerNote: parsed.data.reviewerNote,
        reviewedByUserId: req.profile!.id,
        updatedAt: new Date(),
      })
      .where(eq(contributions.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({error: 'Kontribusi tidak ditemukan.'});
      return;
    }
    await logAudit(req, 'REVIEW_CONTRIBUTION', 'contribution', String(id), `Status diubah menjadi ${parsed.data.status}`);
    res.json({contribution: updated});
  } catch (err) {
    console.error('Review contribution error:', err);
    res.status(500).json({error: 'Gagal memperbarui status kontribusi.'});
  }
});

// Dictionary full CRUD (Add, Edit, Moderate, Delete)
const dictSchema = z.object({
  munaWord: z.string().trim().min(1).max(80),
  indonesianTranslation: z.string().trim().min(1).max(200),
  englishTranslation: z.string().trim().max(200).optional().default(''),
  pronunciation: z.string().trim().max(80).optional().default(''),
  dialectRegion: z.string().trim().max(80).optional().default('Umum'),
  partOfSpeech: z.string().trim().max(40).optional().default('Nomina'),
  exampleMuna: z.string().trim().max(240).optional().default(''),
  exampleId: z.string().trim().max(240).optional().default(''),
  sourceNote: z.string().trim().max(240).optional().default('Kurasi WUNA Studio'),
  verificationStatus: z
    .enum(['verified_document', 'academic_interpretation', 'oral_tradition', 'unverified'])
    .optional()
    .default('academic_interpretation'),
  status: z.enum(['approved', 'pending', 'rejected']).optional().default('approved'),
});

router.get('/dictionary', async (_req, res) => {
  try {
    const rows = await db.select().from(dictionaryEntries).orderBy(desc(dictionaryEntries.createdAt)).limit(250);
    res.json({entries: rows});
  } catch (err) {
    console.error('Studio dictionary error:', err);
    res.status(500).json({error: 'Gagal memuat antrean kamus.'});
  }
});

router.post('/dictionary', requireRole([...EDITOR_ROLES]), async (req: AuthRequest, res) => {
  try {
    const parsed = dictSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({error: parsed.error.issues[0]?.message || 'Data kosakata tidak valid.'});
      return;
    }
    const [created] = await db
      .insert(dictionaryEntries)
      .values({
        ...parsed.data,
        contributedByUserId: req.profile!.id,
      })
      .returning();
    await logAudit(req, 'CREATE_WORD', 'dictionary', String(created.id), `Menambah kata "${created.munaWord}"`);
    res.status(201).json({entry: created});
  } catch (err) {
    console.error('Studio create word error:', err);
    res.status(500).json({error: 'Gagal menambahkan kata kamus.'});
  }
});

router.put('/dictionary/:id', requireRole([...EDITOR_ROLES]), async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const parsed = dictSchema.safeParse(req.body);
    if (!parsed.success || !Number.isInteger(id)) {
      res.status(400).json({error: 'Data perubahan kamus tidak valid.'});
      return;
    }
    const [updated] = await db
      .update(dictionaryEntries)
      .set(parsed.data)
      .where(eq(dictionaryEntries.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({error: 'Kata kamus tidak ditemukan.'});
      return;
    }
    await logAudit(req, 'UPDATE_WORD', 'dictionary', String(id), `Mengedit kata "${updated.munaWord}"`);
    res.json({entry: updated});
  } catch (err) {
    console.error('Studio update word error:', err);
    res.status(500).json({error: 'Gagal mengubah kata kamus.'});
  }
});

router.patch('/dictionary/:id', requireRole([...EDITOR_ROLES]), async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const parsed = z
      .object({
        status: z.enum(['approved', 'pending', 'rejected']),
        verificationStatus: z.enum(['verified_document', 'academic_interpretation', 'oral_tradition', 'unverified']).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({error: 'Data verifikasi kamus tidak valid.'});
      return;
    }
    const [updated] = await db
      .update(dictionaryEntries)
      .set(parsed.data)
      .where(eq(dictionaryEntries.id, id))
      .returning();
    await logAudit(req, 'MODERATE_DICTIONARY', 'dictionary', String(id), `Status kamus: ${parsed.data.status}`);
    res.json({entry: updated});
  } catch (err) {
    console.error('Studio dictionary patch error:', err);
    res.status(500).json({error: 'Gagal memperbarui entri kamus.'});
  }
});

router.delete('/dictionary/:id', requireRole([...EDITOR_ROLES]), async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const [deleted] = await db.delete(dictionaryEntries).where(eq(dictionaryEntries.id, id)).returning();
    if (!deleted) {
      res.status(404).json({error: 'Kata kamus tidak ditemukan.'});
      return;
    }
    await logAudit(req, 'DELETE_WORD', 'dictionary', String(id), `Menghapus kata "${deleted.munaWord}"`);
    res.json({deleted: true});
  } catch (err) {
    console.error('Studio delete word error:', err);
    res.status(500).json({error: 'Gagal menghapus kata kamus.'});
  }
});

// Social posts / tweets direct moderation
router.get('/posts', requireRole(['super_admin', 'content_admin', 'moderator']), async (_req, res) => {
  try {
    const rows = await db
      .select({
        id: posts.id,
        content: posts.content,
        postType: posts.postType,
        moderationStatus: posts.moderationStatus,
        createdAt: posts.createdAt,
        authorName: profiles.displayName,
        authorUsername: profiles.username,
        authorEmail: profiles.email,
      })
      .from(posts)
      .innerJoin(profiles, eq(posts.authorId, profiles.id))
      .orderBy(desc(posts.createdAt))
      .limit(100);
    res.json({posts: rows});
  } catch (err) {
    console.error('Studio posts error:', err);
    res.status(500).json({error: 'Gagal memuat postingan sosial.'});
  }
});

router.delete('/posts/:id', requireRole(['super_admin', 'content_admin', 'moderator']), async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    await db.delete(replies).where(eq(replies.postId, id));
    const [deleted] = await db.delete(posts).where(eq(posts.id, id)).returning();
    if (!deleted) {
      res.status(404).json({error: 'Postingan tidak ditemukan.'});
      return;
    }
    await logAudit(req, 'DELETE_POST', 'post', String(id), `Menghapus postingan sosial #${id}`);
    res.json({deleted: true});
  } catch (err) {
    console.error('Studio delete post error:', err);
    res.status(500).json({error: 'Gagal menghapus postingan sosial.'});
  }
});

// Reports moderation
router.get('/reports', async (_req, res) => {
  try {
    const rows = await db.select().from(reports).orderBy(desc(reports.createdAt)).limit(50);
    res.json({reports: rows});
  } catch (err) {
    console.error('Studio reports error:', err);
    res.status(500).json({error: 'Gagal memuat laporan moderasi.'});
  }
});

router.patch('/reports/:id', requireRole(['super_admin', 'content_admin', 'moderator']), async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const parsed = z
      .object({
        status: z.enum(['open', 'resolved', 'dismissed', 'appealed']),
        resolutionNote: z.string().max(400).optional().default(''),
        removeTargetPost: z.boolean().optional().default(false),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({error: 'Status moderasi tidak valid.'});
      return;
    }
    const [updated] = await db
      .update(reports)
      .set({status: parsed.data.status, resolutionNote: parsed.data.resolutionNote})
      .where(eq(reports.id, id))
      .returning();
    if (updated && parsed.data.removeTargetPost && updated.targetType === 'post') {
      await db.update(posts).set({moderationStatus: 'removed'}).where(eq(posts.id, updated.targetId));
    }
    await logAudit(req, 'MODERATE_REPORT', 'report', String(id), `Laporan: ${parsed.data.status}`);
    res.json({report: updated});
  } catch (err) {
    console.error('Studio report patch error:', err);
    res.status(500).json({error: 'Gagal menyelesaikan laporan.'});
  }
});

// Users & RBAC management (Super Admin only — NEVER exposes passwords, Google Sign-In handles auth)
router.get('/users', requireRole(['super_admin']), async (_req, res) => {
  try {
    const rows = await db
      .select({
        id: profiles.id,
        email: profiles.email,
        username: profiles.username,
        displayName: profiles.displayName,
        avatarUrl: profiles.avatarUrl,
        role: profiles.role,
        isPrivate: profiles.isPrivate,
        createdAt: profiles.createdAt,
        updatedAt: profiles.updatedAt,
        postCount: sql<number>`coalesce((select count(*) from posts where posts.author_id = ${profiles.id}), 0)::int`,
        replyCount: sql<number>`coalesce((select count(*) from replies where replies.author_id = ${profiles.id}), 0)::int`,
      })
      .from(profiles)
      .orderBy(desc(profiles.updatedAt));
    res.json({
      users: rows.map((u) => ({
        ...u,
        isProtected: isProtectedSuperAdminEmail(u.email),
      })),
    });
  } catch (err) {
    console.error('Studio users error:', err);
    res.status(500).json({error: 'Gagal memuat daftar pengguna.'});
  }
});

router.patch('/users/:id/role', requireRole(['super_admin']), async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const parsed = z
      .object({
        role: z.enum(['super_admin', 'content_admin', 'cultural_editor', 'research_contributor', 'moderator', 'user']),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({error: 'Peran tidak valid.'});
      return;
    }
    const [target] = await db.select().from(profiles).where(eq(profiles.id, id)).limit(1);
    if (!target) {
      res.status(404).json({error: 'Pengguna tidak ditemukan.'});
      return;
    }
    if (isProtectedSuperAdminEmail(target.email) && parsed.data.role !== 'super_admin') {
      res.status(403).json({error: 'Akun Super Admin utama tidak dapat diturunkan perannya.'});
      return;
    }
    const [updated] = await db
      .update(profiles)
      .set({role: parsed.data.role, updatedAt: new Date()})
      .where(eq(profiles.id, id))
      .returning();
    await logAudit(req, 'CHANGE_ROLE', 'user', String(id), `Peran ${target.email} diubah menjadi ${parsed.data.role}`);
    res.json({user: updated});
  } catch (err) {
    console.error('Role update error:', err);
    res.status(500).json({error: 'Gagal mengubah peran pengguna.'});
  }
});

// JSON Backup Export (Super Admin)
router.get('/backup', requireRole(['super_admin']), async (req: AuthRequest, res) => {
  try {
    const [allArticles, allDict, allLocations, allArtifacts] = await Promise.all([
      db.select().from(culturalArticles),
      db.select().from(dictionaryEntries),
      db.select().from(locations),
      db.select().from(museumArtifacts),
    ]);
    await logAudit(req, 'EXPORT_BACKUP', 'system', 'backup', 'Ekspor cadangan JSON arsip WUNA');
    res.json({
      exportedAt: new Date().toISOString(),
      version: 'WUNA-Backup-1',
      data: {
        culturalArticles: allArticles,
        dictionaryEntries: allDict,
        locations: allLocations,
        museumArtifacts: allArtifacts,
      },
    });
  } catch (err) {
    console.error('Backup error:', err);
    res.status(500).json({error: 'Gagal membuat cadangan data.'});
  }
});

export default router;
