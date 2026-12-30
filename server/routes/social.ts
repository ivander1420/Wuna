import {Router} from 'express';
import {and, desc, eq, inArray, or, sql, ne} from 'drizzle-orm';
import {z} from 'zod';
import {db} from '../../src/db/index.ts';
import {
  profiles,
  posts,
  replies,
  postInteractions,
  follows,
  chats,
  messages,
  notifications,
  reports,
  blocks,
} from '../../src/db/schema.ts';
import {optionalAuth, requireAuth, type AuthRequest} from '../../src/middleware/auth.ts';

const router = Router();

function safeUrl(url: string): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) return trimmed;
  if (trimmed.startsWith('data:image/')) {
    // Allow small validated image data URLs only
    if (/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed) && trimmed.length <= 2_200_000) {
      return trimmed;
    }
    return '';
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.toString();
  } catch {
    return '';
  }
  return '';
}

function extractHashtags(text: string): string[] {
  const matches = text.match(/#[A-Za-z0-9_]+/g) || [];
  return Array.from(new Set(matches.map((t) => t.slice(1).toLowerCase()))).slice(0, 8);
}

// Current profile
router.get('/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const p = req.profile!;
    const [followerRow] = await db
      .select({count: sql<number>`count(*)::int`})
      .from(follows)
      .where(and(eq(follows.followingId, p.id), eq(follows.status, 'accepted')));
    const [followingRow] = await db
      .select({count: sql<number>`count(*)::int`})
      .from(follows)
      .where(and(eq(follows.followerId, p.id), eq(follows.status, 'accepted')));

    res.json({
      profile: p,
      followersCount: followerRow?.count ?? 0,
      followingCount: followingRow?.count ?? 0,
    });
  } catch (err) {
    console.error('Me fetch error:', err);
    res.status(500).json({error: 'Gagal memuat profil.'});
  }
});

const updateProfileSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3)
    .max(24)
    .regex(/^[a-z0-9_]+$/, 'Username hanya boleh huruf kecil, angka, dan garis bawah.')
    .optional(),
  displayName: z.string().trim().min(2).max(60).optional(),
  bio: z.string().trim().max(240).optional(),
  location: z.string().trim().max(80).optional(),
  website: z.string().trim().max(200).optional(),
  avatarUrl: z.string().max(2_200_000).optional(),
  isPrivate: z.boolean().optional(),
  messagePermission: z.enum(['everyone', 'followers', 'none']).optional(),
  replyPermission: z.enum(['everyone', 'followers']).optional(),
});

router.patch('/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = updateProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({error: parsed.error.issues[0]?.message || 'Perubahan profil tidak valid.'});
      return;
    }
    const updates: Record<string, unknown> = {updatedAt: new Date()};
    if (parsed.data.username && parsed.data.username !== req.profile!.username) {
      const taken = await db
        .select({id: profiles.id})
        .from(profiles)
        .where(eq(profiles.username, parsed.data.username))
        .limit(1);
      if (taken[0]) {
        res.status(409).json({error: 'Username sudah digunakan anggota lain.'});
        return;
      }
      updates.username = parsed.data.username;
    }
    if (parsed.data.displayName !== undefined) updates.displayName = parsed.data.displayName;
    if (parsed.data.bio !== undefined) updates.bio = parsed.data.bio;
    if (parsed.data.location !== undefined) updates.location = parsed.data.location;
    if (parsed.data.website !== undefined) updates.website = safeUrl(parsed.data.website);
    if (parsed.data.avatarUrl !== undefined) updates.avatarUrl = safeUrl(parsed.data.avatarUrl);
    if (parsed.data.isPrivate !== undefined) updates.isPrivate = parsed.data.isPrivate;
    if (parsed.data.messagePermission !== undefined) updates.messagePermission = parsed.data.messagePermission;
    if (parsed.data.replyPermission !== undefined) updates.replyPermission = parsed.data.replyPermission;

    const [updated] = await db
      .update(profiles)
      .set(updates)
      .where(eq(profiles.id, req.profile!.id))
      .returning();

    res.json({profile: updated});
  } catch (err) {
    console.error('Profile update error:', err);
    res.status(500).json({error: 'Gagal memperbarui profil.'});
  }
});

// Public members list for discover / messaging
router.get('/members', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const rows = await db
      .select({
        id: profiles.id,
        username: profiles.username,
        displayName: profiles.displayName,
        bio: profiles.bio,
        location: profiles.location,
        avatarUrl: profiles.avatarUrl,
        isPrivate: profiles.isPrivate,
        role: profiles.role,
      })
      .from(profiles)
      .orderBy(desc(profiles.createdAt))
      .limit(50);

    const followingSet = new Set<number>();
    const pendingSet = new Set<number>();
    if (req.profile) {
      const myFollows = await db
        .select()
        .from(follows)
        .where(eq(follows.followerId, req.profile.id));
      for (const f of myFollows) {
        if (f.status === 'accepted') followingSet.add(f.followingId);
        if (f.status === 'pending') pendingSet.add(f.followingId);
      }
    }

    res.json({
      members: rows.map((m) => ({
        ...m,
        isFollowing: followingSet.has(m.id),
        isPending: pendingSet.has(m.id),
        isSelf: req.profile?.id === m.id,
      })),
    });
  } catch (err) {
    console.error('Members error:', err);
    res.status(500).json({error: 'Gagal memuat daftar anggota.'});
  }
});

// Follow / Unfollow
router.post('/follow/:targetId', requireAuth, async (req: AuthRequest, res) => {
  try {
    const targetId = Number(req.params.targetId);
    if (!Number.isInteger(targetId) || targetId <= 0 || targetId === req.profile!.id) {
      res.status(400).json({error: 'Akun tujuan tidak valid.'});
      return;
    }
    const [target] = await db.select().from(profiles).where(eq(profiles.id, targetId)).limit(1);
    if (!target) {
      res.status(404).json({error: 'Pengguna tidak ditemukan.'});
      return;
    }
    const existing = await db
      .select()
      .from(follows)
      .where(and(eq(follows.followerId, req.profile!.id), eq(follows.followingId, targetId)))
      .limit(1);

    if (existing[0]) {
      await db.delete(follows).where(eq(follows.id, existing[0].id));
      res.json({status: 'unfollowed'});
      return;
    }

    const followStatus = target.isPrivate ? 'pending' : 'accepted';
    await db.insert(follows).values({
      followerId: req.profile!.id,
      followingId: targetId,
      status: followStatus,
    });

    await db.insert(notifications).values({
      userId: targetId,
      actorId: req.profile!.id,
      type: target.isPrivate ? 'follow_request' : 'follow',
      referenceId: req.profile!.id,
      title: target.isPrivate ? 'Permintaan mengikuti baru' : 'Pengikut baru',
      body: `@${req.profile!.username} ${target.isPrivate ? 'meminta untuk mengikuti akun Anda.' : 'mulai mengikuti Anda.'}`,
    });

    res.json({status: followStatus});
  } catch (err) {
    console.error('Follow error:', err);
    res.status(500).json({error: 'Gagal memperbarui status mengikuti.'});
  }
});

// Social Feed
router.get('/feed', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const tab = typeof req.query.tab === 'string' ? req.query.tab : 'for_you';
    const tag = typeof req.query.tag === 'string' ? req.query.tag.trim().toLowerCase() : '';

    let blockedIds: number[] = [];
    let followingIds: number[] = [];
    if (req.profile) {
      const myBlocks = await db.select().from(blocks).where(eq(blocks.blockerId, req.profile.id));
      blockedIds = myBlocks.map((b) => b.blockedId);
      const myFollows = await db
        .select()
        .from(follows)
        .where(and(eq(follows.followerId, req.profile.id), eq(follows.status, 'accepted')));
      followingIds = myFollows.map((f) => f.followingId);
    }

    const conditions = [eq(posts.isDraft, false), eq(posts.moderationStatus, 'active')];
    if (tab === 'discussions') conditions.push(eq(posts.postType, 'discussion'));
    if (tab === 'cultural') conditions.push(eq(posts.postType, 'cultural'));
    if (tab === 'questions') conditions.push(eq(posts.postType, 'question'));
    if (tab === 'following') {
      if (!req.profile || followingIds.length === 0) {
        res.json({posts: [], trending: []});
        return;
      }
      conditions.push(inArray(posts.authorId, followingIds));
    }

    const rawPosts = await db
      .select({
        post: posts,
        author: {
          id: profiles.id,
          username: profiles.username,
          displayName: profiles.displayName,
          avatarUrl: profiles.avatarUrl,
          role: profiles.role,
          isPrivate: profiles.isPrivate,
        },
      })
      .from(posts)
      .innerJoin(profiles, eq(posts.authorId, profiles.id))
      .where(and(...conditions))
      .orderBy(desc(posts.isPinned), desc(posts.createdAt))
      .limit(80);

    const visible = rawPosts.filter(({post, author}) => {
      if (blockedIds.includes(author.id)) return false;
      if (req.profile && author.id === req.profile.id) return true;
      if (post.visibility === 'private') return false;
      if (post.visibility === 'followers' && !followingIds.includes(author.id)) return false;
      if (author.isPrivate && !followingIds.includes(author.id)) return false;
      if (tag && !(post.hashtags || []).includes(tag)) return false;
      return true;
    });

    const postIds = visible.map((v) => v.post.id);
    const interactionMap = new Map<number, {likes: number; reposts: number; bookmarks: number; liked: boolean; reposted: boolean; bookmarked: boolean}>();
    const replyMap = new Map<number, Array<{id: number; content: string; createdAt: Date; author: {username: string; displayName: string; avatarUrl: string}}>>();

    if (postIds.length > 0) {
      const ints = await db.select().from(postInteractions).where(inArray(postInteractions.postId, postIds));
      for (const row of ints) {
        const cur = interactionMap.get(row.postId) || {likes: 0, reposts: 0, bookmarks: 0, liked: false, reposted: false, bookmarked: false};
        if (row.type === 'like') {
          cur.likes += 1;
          if (req.profile && row.userId === req.profile.id) cur.liked = true;
        } else if (row.type === 'repost') {
          cur.reposts += 1;
          if (req.profile && row.userId === req.profile.id) cur.reposted = true;
        } else if (row.type === 'bookmark') {
          cur.bookmarks += 1;
          if (req.profile && row.userId === req.profile.id) cur.bookmarked = true;
        }
        interactionMap.set(row.postId, cur);
      }

      const rRows = await db
        .select({
          id: replies.id,
          postId: replies.postId,
          content: replies.content,
          createdAt: replies.createdAt,
          author: {
            username: profiles.username,
            displayName: profiles.displayName,
            avatarUrl: profiles.avatarUrl,
          },
        })
        .from(replies)
        .innerJoin(profiles, eq(replies.authorId, profiles.id))
        .where(inArray(replies.postId, postIds))
        .orderBy(replies.createdAt);

      for (const r of rRows) {
        const list = replyMap.get(r.postId) || [];
        list.push({id: r.id, content: r.content, createdAt: r.createdAt, author: r.author});
        replyMap.set(r.postId, list);
      }
    }

    // Real trending hashtags computed from visible active posts
    const tagCounts = new Map<string, number>();
    for (const v of visible) {
      for (const h of v.post.hashtags || []) {
        tagCounts.set(h, (tagCounts.get(h) || 0) + 1);
      }
    }
    const trending = Array.from(tagCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name, count]) => ({name, count}));

    const enriched = visible.map(({post, author}) => ({
      ...post,
      author,
      stats: interactionMap.get(post.id) || {likes: 0, reposts: 0, bookmarks: 0, liked: false, reposted: false, bookmarked: false},
      replies: replyMap.get(post.id) || [],
    }));

    if (tab === 'for_you') {
      enriched.sort((a, b) => {
        if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
        const scoreA = a.stats.likes * 2 + a.stats.reposts * 3 + a.replies.length * 2;
        const scoreB = b.stats.likes * 2 + b.stats.reposts * 3 + b.replies.length * 2;
        if (scoreB !== scoreA) return scoreB - scoreA;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
    }

    res.json({posts: enriched, trending});
  } catch (err) {
    console.error('Feed error:', err);
    res.status(500).json({error: 'Gagal memuat feed WUNA Social.'});
  }
});

const createPostSchema = z.object({
  content: z.string().trim().min(1).max(1200),
  postType: z.enum(['post', 'cultural', 'question', 'discussion']).optional().default('post'),
  visibility: z.enum(['public', 'followers', 'private']).optional().default('public'),
  imageUrl: z.string().max(2_200_000).optional().default(''),
  linkUrl: z.string().max(300).optional().default(''),
  isDraft: z.boolean().optional().default(false),
});

router.post('/posts', requireAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = createPostSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({error: 'Isi posting belum valid.'});
      return;
    }
    const hashtags = extractHashtags(parsed.data.content);
    const [created] = await db
      .insert(posts)
      .values({
        authorId: req.profile!.id,
        content: parsed.data.content,
        postType: parsed.data.postType,
        visibility: parsed.data.visibility,
        imageUrl: safeUrl(parsed.data.imageUrl),
        linkUrl: safeUrl(parsed.data.linkUrl),
        hashtags,
        isDraft: parsed.data.isDraft,
      })
      .returning();

    res.status(201).json({post: created});
  } catch (err) {
    console.error('Create post error:', err);
    res.status(500).json({error: 'Gagal menerbitkan posting.'});
  }
});

router.delete('/posts/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const postId = Number(req.params.id);
    const [target] = await db.select().from(posts).where(eq(posts.id, postId)).limit(1);
    if (!target) {
      res.status(404).json({error: 'Posting tidak ditemukan.'});
      return;
    }
    const isMod = ['super_admin', 'content_admin', 'moderator'].includes(req.profile!.role);
    if (target.authorId !== req.profile!.id && !isMod) {
      res.status(403).json({error: 'Anda tidak memiliki izin menghapus posting ini.'});
      return;
    }
    await db.delete(posts).where(eq(posts.id, postId));
    res.json({deleted: true});
  } catch (err) {
    console.error('Delete post error:', err);
    res.status(500).json({error: 'Gagal menghapus posting.'});
  }
});

router.post('/posts/:id/pin', requireAuth, async (req: AuthRequest, res) => {
  try {
    const postId = Number(req.params.id);
    const [target] = await db.select().from(posts).where(eq(posts.id, postId)).limit(1);
    if (!target || target.authorId !== req.profile!.id) {
      res.status(403).json({error: 'Hanya pemilik posting yang dapat menyematkan.'});
      return;
    }
    const [updated] = await db
      .update(posts)
      .set({isPinned: !target.isPinned, updatedAt: new Date()})
      .where(eq(posts.id, postId))
      .returning();
    res.json({post: updated});
  } catch (err) {
    console.error('Pin post error:', err);
    res.status(500).json({error: 'Gagal menyematkan posting.'});
  }
});

router.post('/posts/:id/interact', requireAuth, async (req: AuthRequest, res) => {
  try {
    const postId = Number(req.params.id);
    const type = z.enum(['like', 'repost', 'bookmark']).safeParse(req.body?.type);
    if (!type.success || !Number.isInteger(postId)) {
      res.status(400).json({error: 'Interaksi tidak valid.'});
      return;
    }
    const [target] = await db.select().from(posts).where(eq(posts.id, postId)).limit(1);
    if (!target) {
      res.status(404).json({error: 'Posting tidak ditemukan.'});
      return;
    }
    const existing = await db
      .select()
      .from(postInteractions)
      .where(and(eq(postInteractions.postId, postId), eq(postInteractions.userId, req.profile!.id), eq(postInteractions.type, type.data)))
      .limit(1);

    if (existing[0]) {
      await db.delete(postInteractions).where(eq(postInteractions.id, existing[0].id));
      res.json({active: false});
      return;
    }

    await db.insert(postInteractions).values({
      postId,
      userId: req.profile!.id,
      type: type.data,
    });

    if (target.authorId !== req.profile!.id && type.data !== 'bookmark') {
      await db.insert(notifications).values({
        userId: target.authorId,
        actorId: req.profile!.id,
        type: type.data,
        referenceId: postId,
        title: type.data === 'like' ? 'Posting disukai' : 'Posting dibagikan ulang',
        body: `@${req.profile!.username} ${type.data === 'like' ? 'menyukai' : 'membagikan ulang'} kiriman Anda.`,
      });
    }

    res.json({active: true});
  } catch (err) {
    console.error('Interact error:', err);
    res.status(500).json({error: 'Gagal menyimpan interaksi.'});
  }
});

router.post('/posts/:id/reply', requireAuth, async (req: AuthRequest, res) => {
  try {
    const postId = Number(req.params.id);
    const content = z.string().trim().min(1).max(600).safeParse(req.body?.content);
    if (!content.success || !Number.isInteger(postId)) {
      res.status(400).json({error: 'Balasan tidak boleh kosong.'});
      return;
    }
    const [target] = await db.select().from(posts).where(eq(posts.id, postId)).limit(1);
    if (!target) {
      res.status(404).json({error: 'Posting tidak ditemukan.'});
      return;
    }
    const [reply] = await db
      .insert(replies)
      .values({
        postId,
        authorId: req.profile!.id,
        content: content.data,
      })
      .returning();

    if (target.authorId !== req.profile!.id) {
      await db.insert(notifications).values({
        userId: target.authorId,
        actorId: req.profile!.id,
        type: 'reply',
        referenceId: postId,
        title: 'Balasan baru',
        body: `@${req.profile!.username} membalas kiriman Anda.`,
      });
    }

    res.status(201).json({
      reply: {
        ...reply,
        author: {
          username: req.profile!.username,
          displayName: req.profile!.displayName,
          avatarUrl: req.profile!.avatarUrl,
        },
      },
    });
  } catch (err) {
    console.error('Reply error:', err);
    res.status(500).json({error: 'Gagal mengirim balasan.'});
  }
});

// Reports & Blocks
router.post('/reports', requireAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = z
      .object({
        targetType: z.enum(['post', 'reply', 'user', 'message']),
        targetId: z.number().int().positive(),
        reason: z.string().trim().min(3).max(120),
        details: z.string().trim().max(500).optional().default(''),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({error: 'Data laporan tidak lengkap.'});
      return;
    }
    const [report] = await db
      .insert(reports)
      .values({
        reporterId: req.profile!.id,
        ...parsed.data,
      })
      .returning();
    res.status(201).json({report, message: 'Laporan dikirim ke tim moderasi WUNA.'});
  } catch (err) {
    console.error('Report error:', err);
    res.status(500).json({error: 'Gagal mengirim laporan.'});
  }
});

router.post('/blocks/:targetId', requireAuth, async (req: AuthRequest, res) => {
  try {
    const targetId = Number(req.params.targetId);
    if (!Number.isInteger(targetId) || targetId <= 0 || targetId === req.profile!.id) {
      res.status(400).json({error: 'Akun tidak valid.'});
      return;
    }
    const existing = await db
      .select()
      .from(blocks)
      .where(and(eq(blocks.blockerId, req.profile!.id), eq(blocks.blockedId, targetId)))
      .limit(1);
    if (existing[0]) {
      await db.delete(blocks).where(eq(blocks.id, existing[0].id));
      res.json({blocked: false});
      return;
    }
    await db.insert(blocks).values({blockerId: req.profile!.id, blockedId: targetId});
    res.json({blocked: true});
  } catch (err) {
    console.error('Block error:', err);
    res.status(500).json({error: 'Gagal memperbarui status blokir.'});
  }
});

// Notifications
router.get('/notifications', requireAuth, async (req: AuthRequest, res) => {
  try {
    const rows = await db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, req.profile!.id))
      .orderBy(desc(notifications.createdAt))
      .limit(50);
    res.json({notifications: rows});
  } catch (err) {
    console.error('Notifications error:', err);
    res.status(500).json({error: 'Gagal memuat notifikasi.'});
  }
});

router.post('/notifications/read-all', requireAuth, async (req: AuthRequest, res) => {
  try {
    await db
      .update(notifications)
      .set({isRead: true})
      .where(eq(notifications.userId, req.profile!.id));
    res.json({ok: true});
  } catch (err) {
    console.error('Read all notif error:', err);
    res.status(500).json({error: 'Gagal memperbarui notifikasi.'});
  }
});

// WUNA Chat (1:1 private messages — honest: NOT claiming E2EE)
router.get('/chats', requireAuth, async (req: AuthRequest, res) => {
  try {
    const myId = req.profile!.id;
    const myChats = await db
      .select()
      .from(chats)
      .where(or(eq(chats.participantAId, myId), eq(chats.participantBId, myId)))
      .orderBy(desc(chats.updatedAt));

    const peerIds = myChats.map((c) => (c.participantAId === myId ? c.participantBId : c.participantAId));
    const peers = peerIds.length
      ? await db
          .select({
            id: profiles.id,
            username: profiles.username,
            displayName: profiles.displayName,
            avatarUrl: profiles.avatarUrl,
          })
          .from(profiles)
          .where(inArray(profiles.id, peerIds))
      : [];
    const peerMap = new Map(peers.map((p) => [p.id, p]));

    const result = myChats.map((c) => ({
      id: c.id,
      updatedAt: c.updatedAt,
      peer: peerMap.get(c.participantAId === myId ? c.participantBId : c.participantAId) || null,
    }));

    const availablePeers = await db
      .select({
        id: profiles.id,
        username: profiles.username,
        displayName: profiles.displayName,
        avatarUrl: profiles.avatarUrl,
        messagePermission: profiles.messagePermission,
      })
      .from(profiles)
      .where(and(ne(profiles.id, myId), ne(profiles.messagePermission, 'none')))
      .limit(30);

    res.json({chats: result, availablePeers});
  } catch (err) {
    console.error('Chats fetch error:', err);
    res.status(500).json({error: 'Gagal memuat percakapan.'});
  }
});

router.post('/chats/start', requireAuth, async (req: AuthRequest, res) => {
  try {
    const peerId = Number(req.body?.peerId);
    const myId = req.profile!.id;
    if (!Number.isInteger(peerId) || peerId <= 0 || peerId === myId) {
      res.status(400).json({error: 'Penerima tidak valid.'});
      return;
    }
    const [peer] = await db.select().from(profiles).where(eq(profiles.id, peerId)).limit(1);
    if (!peer || peer.messagePermission === 'none') {
      res.status(403).json({error: 'Pengguna ini tidak menerima pesan pribadi.'});
      return;
    }
    const a = Math.min(myId, peerId);
    const b = Math.max(myId, peerId);
    const existing = await db
      .select()
      .from(chats)
      .where(and(eq(chats.participantAId, a), eq(chats.participantBId, b)))
      .limit(1);
    if (existing[0]) {
      res.json({chat: existing[0]});
      return;
    }
    const [created] = await db.insert(chats).values({participantAId: a, participantBId: b}).returning();
    res.status(201).json({chat: created});
  } catch (err) {
    console.error('Start chat error:', err);
    res.status(500).json({error: 'Gagal memulai percakapan.'});
  }
});

router.get('/chats/:chatId/messages', requireAuth, async (req: AuthRequest, res) => {
  try {
    const chatId = Number(req.params.chatId);
    const [chat] = await db.select().from(chats).where(eq(chats.id, chatId)).limit(1);
    if (!chat || (chat.participantAId !== req.profile!.id && chat.participantBId !== req.profile!.id)) {
      res.status(403).json({error: 'Akses percakapan ditolak.'});
      return;
    }
    const rows = await db
      .select()
      .from(messages)
      .where(eq(messages.chatId, chatId))
      .orderBy(messages.createdAt);
    res.json({messages: rows});
  } catch (err) {
    console.error('Messages fetch error:', err);
    res.status(500).json({error: 'Gagal memuat pesan.'});
  }
});

router.post('/chats/:chatId/messages', requireAuth, async (req: AuthRequest, res) => {
  try {
    const chatId = Number(req.params.chatId);
    const [chat] = await db.select().from(chats).where(eq(chats.id, chatId)).limit(1);
    if (!chat || (chat.participantAId !== req.profile!.id && chat.participantBId !== req.profile!.id)) {
      res.status(403).json({error: 'Akses percakapan ditolak.'});
      return;
    }
    const parsed = z
      .object({
        content: z.string().trim().min(1).max(1500),
        imageUrl: z.string().max(2_200_000).optional().default(''),
        replyToMessageId: z.number().int().positive().nullable().optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({error: 'Pesan tidak boleh kosong.'});
      return;
    }
    const [msg] = await db
      .insert(messages)
      .values({
        chatId,
        senderId: req.profile!.id,
        content: parsed.data.content,
        imageUrl: safeUrl(parsed.data.imageUrl),
        replyToMessageId: parsed.data.replyToMessageId ?? null,
      })
      .returning();

    await db.update(chats).set({updatedAt: new Date()}).where(eq(chats.id, chatId));
    const peerId = chat.participantAId === req.profile!.id ? chat.participantBId : chat.participantAId;
    await db.insert(notifications).values({
      userId: peerId,
      actorId: req.profile!.id,
      type: 'message',
      referenceId: chatId,
      title: 'Pesan baru masuk',
      body: `@${req.profile!.username}: ${parsed.data.content.slice(0, 72)}`,
    });

    res.status(201).json({message: msg});
  } catch (err) {
    console.error('Send message error:', err);
    res.status(500).json({error: 'Gagal mengirim pesan.'});
  }
});

router.post('/messages/:messageId/react', requireAuth, async (req: AuthRequest, res) => {
  try {
    const messageId = Number(req.params.messageId);
    const reaction = z.enum(['Setuju', 'Menarik', 'Terima kasih', '']).safeParse(req.body?.reaction ?? '');
    if (!reaction.success) {
      res.status(400).json({error: 'Reaksi tidak valid.'});
      return;
    }
    const [msg] = await db.select().from(messages).where(eq(messages.id, messageId)).limit(1);
    if (!msg) {
      res.status(404).json({error: 'Pesan tidak ditemukan.'});
      return;
    }
    const [chat] = await db.select().from(chats).where(eq(chats.id, msg.chatId)).limit(1);
    if (!chat || (chat.participantAId !== req.profile!.id && chat.participantBId !== req.profile!.id)) {
      res.status(403).json({error: 'Akses ditolak.'});
      return;
    }
    const [updated] = await db
      .update(messages)
      .set({reaction: reaction.data})
      .where(eq(messages.id, messageId))
      .returning();
    res.json({message: updated});
  } catch (err) {
    console.error('Message react error:', err);
    res.status(500).json({error: 'Gagal memberi reaksi pesan.'});
  }
});

export default router;
