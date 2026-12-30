import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  real,
  jsonb,
  uniqueIndex,
  index,
} from 'drizzle-orm/pg-core';

export const profiles = pgTable(
  'profiles',
  {
    id: serial('id').primaryKey(),
    uid: text('uid').notNull().unique(),
    email: text('email').notNull(),
    username: text('username').notNull().unique(),
    displayName: text('display_name').notNull(),
    bio: text('bio').notNull().default(''),
    location: text('location').notNull().default(''),
    website: text('website').notNull().default(''),
    avatarUrl: text('avatar_url').notNull().default(''),
    isPrivate: boolean('is_private').notNull().default(false),
    role: text('role').notNull().default('user'), // super_admin | content_admin | cultural_editor | research_contributor | moderator | user
    messagePermission: text('message_permission').notNull().default('everyone'), // everyone | followers | none
    replyPermission: text('reply_permission').notNull().default('everyone'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [index('profiles_username_idx').on(t.username)]
);

export const culturalArticles = pgTable(
  'cultural_articles',
  {
    id: serial('id').primaryKey(),
    slug: text('slug').notNull().unique(),
    moduleKey: text('module_key').notNull(), // sejarah | tarian | musik | kuliner | pakaian | wisata | adat | bahasa | sastra | kehidupan | tokoh | museum
    subcategory: text('subcategory').notNull().default('Umum'),
    title: text('title').notNull(),
    titleEn: text('title_en').notNull().default(''),
    titleMuna: text('title_muna').notNull().default(''),
    summary: text('summary').notNull(),
    content: jsonb('content').$type<Array<{type: string; text?: string; caption?: string; heading?: string; items?: string[]}>>().notNull(),
    imageUrl: text('image_url').notNull().default(''),
    mediaRights: text('media_rights').notNull().default('Arsip Digital WUNA (Illustrasi Editorial)'),
    authorName: text('author_name').notNull().default('Tim Kurasi WUNA'),
    verificationStatus: text('verification_status').notNull().default('unverified'), // verified_document | academic_interpretation | oral_tradition | unverified
    status: text('status').notNull().default('published'), // published | draft | scheduled
    scheduledAt: timestamp('scheduled_at'),
    isSacredRestricted: boolean('is_sacred_restricted').notNull().default(false),
    readingMinutes: integer('reading_minutes').notNull().default(4),
    tags: jsonb('tags').$type<string[]>().notNull().default([]),
    viewsCount: integer('views_count').notNull().default(0),
    createdByUserId: integer('created_by_user_id').references(() => profiles.id, {onDelete: 'set null'}),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [
    index('articles_module_idx').on(t.moduleKey),
    index('articles_status_idx').on(t.status),
  ]
);

export const sources = pgTable('sources', {
  id: serial('id').primaryKey(),
  articleId: integer('article_id').references(() => culturalArticles.id, {onDelete: 'cascade'}),
  title: text('title').notNull(),
  authorOrInstitution: text('author_or_institution').notNull(),
  sourceType: text('source_type').notNull().default('academic'), // archive | academic | museum | oral_interview | government
  yearPublished: text('year_published').notNull().default(''),
  url: text('url').notNull().default(''),
  notes: text('notes').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const revisionHistory = pgTable('revision_history', {
  id: serial('id').primaryKey(),
  articleId: integer('article_id')
    .references(() => culturalArticles.id, {onDelete: 'cascade'})
    .notNull(),
  editorUserId: integer('editor_user_id').references(() => profiles.id, {onDelete: 'set null'}),
  editorName: text('editor_name').notNull().default('Editor'),
  changeSummary: text('change_summary').notNull(),
  previousSnapshot: jsonb('previous_snapshot').$type<Record<string, unknown>>().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const dictionaryEntries = pgTable(
  'dictionary_entries',
  {
    id: serial('id').primaryKey(),
    munaWord: text('muna_word').notNull(),
    indonesianTranslation: text('indonesian_translation').notNull(),
    englishTranslation: text('english_translation').notNull().default(''),
    pronunciation: text('pronunciation').notNull().default(''),
    dialectRegion: text('dialect_region').notNull().default('Muna Utara / Standar'),
    partOfSpeech: text('part_of_speech').notNull().default('Nomina'),
    exampleMuna: text('example_muna').notNull().default(''),
    exampleId: text('example_id').notNull().default(''),
    verificationStatus: text('verification_status').notNull().default('unverified'),
    sourceNote: text('source_note').notNull().default(''),
    contributedByUserId: integer('contributed_by_user_id').references(() => profiles.id, {onDelete: 'set null'}),
    status: text('status').notNull().default('approved'), // approved | pending | rejected
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('dict_word_idx').on(t.munaWord)]
);

export const locations = pgTable('locations', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  category: text('category').notNull(), // wisata | situs_sejarah | desa_adat | bahasa_dialek | tradisi | museum
  district: text('district').notNull().default(''),
  description: text('description').notNull(),
  latitude: real('latitude').notNull(),
  longitude: real('longitude').notNull(),
  imageUrl: text('image_url').notNull().default(''),
  facilities: text('facilities').notNull().default(''),
  accessInfo: text('access_info').notNull().default(''),
  sourceNote: text('source_note').notNull().default(''),
  verificationStatus: text('verification_status').notNull().default('verified_document'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const museumArtifacts = pgTable('museum_artifacts', {
  id: serial('id').primaryKey(),
  accessionNumber: text('accession_number').notNull().unique(),
  title: text('title').notNull(),
  category: text('category').notNull(),
  period: text('period').notNull(),
  material: text('material').notNull(),
  dimensions: text('dimensions').notNull(),
  originLocation: text('origin_location').notNull(),
  description: text('description').notNull(),
  provenance: text('provenance').notNull(),
  rightsInfo: text('rights_info').notNull(),
  imageUrl: text('image_url').notNull().default(''),
  modelType: text('model_type').notNull().default('brass_vessel'), // brass_vessel | woven_headdress | wooden_drum | stone_tablet
  verificationStatus: text('verification_status').notNull().default('academic_interpretation'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const archiveCapsules = pgTable('archive_capsules', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  eraLabel: text('era_label').notNull(),
  yearRange: text('year_range').notNull(),
  category: text('category').notNull(),
  description: text('description').notNull(),
  ownerOrSource: text('owner_or_source').notNull(),
  rightsPermission: text('rights_permission').notNull(),
  imageUrl: text('image_url').notNull().default(''),
  compareImageUrl: text('compare_image_url').notNull().default(''),
  compareLabelBefore: text('compare_label_before').notNull().default('Arsip Masa Lalu'),
  compareLabelAfter: text('compare_label_after').notNull().default('Dokumentasi Kini'),
  verificationStatus: text('verification_status').notNull().default('oral_tradition'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const contributions = pgTable('contributions', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => profiles.id, {onDelete: 'cascade'})
    .notNull(),
  type: text('type').notNull(), // kosakata | foto_lama | cerita_rakyat | tradisi | sejarah_desa | wawancara | koreksi
  title: text('title').notNull(),
  content: text('content').notNull(),
  sourceNote: text('source_note').notNull().default(''),
  rightsConsent: boolean('rights_consent').notNull().default(false),
  attributionName: text('attribution_name').notNull().default(''),
  status: text('status').notNull().default('pending'), // pending | in_review | approved | rejected
  reviewerNote: text('reviewer_note').notNull().default(''),
  reviewedByUserId: integer('reviewed_by_user_id').references(() => profiles.id, {onDelete: 'set null'}),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const follows = pgTable(
  'follows',
  {
    id: serial('id').primaryKey(),
    followerId: integer('follower_id')
      .references(() => profiles.id, {onDelete: 'cascade'})
      .notNull(),
    followingId: integer('following_id')
      .references(() => profiles.id, {onDelete: 'cascade'})
      .notNull(),
    status: text('status').notNull().default('accepted'), // accepted | pending
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [uniqueIndex('follows_pair_idx').on(t.followerId, t.followingId)]
);

export const posts = pgTable(
  'posts',
  {
    id: serial('id').primaryKey(),
    authorId: integer('author_id')
      .references(() => profiles.id, {onDelete: 'cascade'})
      .notNull(),
    content: text('content').notNull(),
    postType: text('post_type').notNull().default('post'), // post | cultural | question | discussion
    hashtags: jsonb('hashtags').$type<string[]>().notNull().default([]),
    visibility: text('visibility').notNull().default('public'), // public | followers | private
    imageUrl: text('image_url').notNull().default(''),
    linkUrl: text('link_url').notNull().default(''),
    quotePostId: integer('quote_post_id'),
    isPinned: boolean('is_pinned').notNull().default(false),
    isDraft: boolean('is_draft').notNull().default(false),
    moderationStatus: text('moderation_status').notNull().default('active'), // active | flagged | removed
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [index('posts_author_idx').on(t.authorId), index('posts_type_idx').on(t.postType)]
);

export const replies = pgTable('replies', {
  id: serial('id').primaryKey(),
  postId: integer('post_id')
    .references(() => posts.id, {onDelete: 'cascade'})
    .notNull(),
  authorId: integer('author_id')
    .references(() => profiles.id, {onDelete: 'cascade'})
    .notNull(),
  content: text('content').notNull(),
  parentReplyId: integer('parent_reply_id'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const postInteractions = pgTable(
  'post_interactions',
  {
    id: serial('id').primaryKey(),
    postId: integer('post_id')
      .references(() => posts.id, {onDelete: 'cascade'})
      .notNull(),
    userId: integer('user_id')
      .references(() => profiles.id, {onDelete: 'cascade'})
      .notNull(),
    type: text('type').notNull(), // like | repost | bookmark
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [uniqueIndex('interaction_unique_idx').on(t.postId, t.userId, t.type)]
);

export const chats = pgTable(
  'chats',
  {
    id: serial('id').primaryKey(),
    participantAId: integer('participant_a_id')
      .references(() => profiles.id, {onDelete: 'cascade'})
      .notNull(),
    participantBId: integer('participant_b_id')
      .references(() => profiles.id, {onDelete: 'cascade'})
      .notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [uniqueIndex('chat_pair_idx').on(t.participantAId, t.participantBId)]
);

export const messages = pgTable('messages', {
  id: serial('id').primaryKey(),
  chatId: integer('chat_id')
    .references(() => chats.id, {onDelete: 'cascade'})
    .notNull(),
  senderId: integer('sender_id')
    .references(() => profiles.id, {onDelete: 'cascade'})
    .notNull(),
  content: text('content').notNull(),
  imageUrl: text('image_url').notNull().default(''),
  replyToMessageId: integer('reply_to_message_id'),
  reaction: text('reaction').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => profiles.id, {onDelete: 'cascade'})
    .notNull(),
  actorId: integer('actor_id').references(() => profiles.id, {onDelete: 'set null'}),
  type: text('type').notNull(),
  referenceId: integer('reference_id'),
  title: text('title').notNull(),
  body: text('body').notNull().default(''),
  isRead: boolean('is_read').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const reports = pgTable('reports', {
  id: serial('id').primaryKey(),
  reporterId: integer('reporter_id')
    .references(() => profiles.id, {onDelete: 'cascade'})
    .notNull(),
  targetType: text('target_type').notNull(), // post | reply | user | message
  targetId: integer('target_id').notNull(),
  reason: text('reason').notNull(),
  details: text('details').notNull().default(''),
  status: text('status').notNull().default('open'), // open | resolved | dismissed | appealed
  resolutionNote: text('resolution_note').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const blocks = pgTable(
  'blocks',
  {
    id: serial('id').primaryKey(),
    blockerId: integer('blocker_id')
      .references(() => profiles.id, {onDelete: 'cascade'})
      .notNull(),
    blockedId: integer('blocked_id')
      .references(() => profiles.id, {onDelete: 'cascade'})
      .notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [uniqueIndex('block_pair_idx').on(t.blockerId, t.blockedId)]
);

export const learningLessons = pgTable('learning_lessons', {
  id: serial('id').primaryKey(),
  moduleKey: text('module_key').notNull(),
  title: text('title').notNull(),
  level: text('level').notNull().default('Dasar'),
  durationMinutes: integer('duration_minutes').notNull().default(8),
  summary: text('summary').notNull(),
  content: text('content').notNull(),
  quizQuestion: text('quiz_question').notNull(),
  quizOptions: jsonb('quiz_options').$type<string[]>().notNull(),
  quizAnswerIndex: integer('quiz_answer_index').notNull(),
  quizExplanation: text('quiz_explanation').notNull(),
  orderIndex: integer('order_index').notNull().default(1),
});

export const learningProgress = pgTable(
  'learning_progress',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => profiles.id, {onDelete: 'cascade'})
      .notNull(),
    lessonId: integer('lesson_id')
      .references(() => learningLessons.id, {onDelete: 'cascade'})
      .notNull(),
    completed: boolean('completed').notNull().default(false),
    score: integer('score').notNull().default(0),
    completedAt: timestamp('completed_at').defaultNow().notNull(),
  },
  (t) => [uniqueIndex('lesson_progress_idx').on(t.userId, t.lessonId)]
);

export const passportStamps = pgTable(
  'passport_stamps',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => profiles.id, {onDelete: 'cascade'})
      .notNull(),
    itemType: text('item_type').notNull(), // location | module | artifact | lesson
    itemKey: text('item_key').notNull(),
    itemTitle: text('item_title').notNull(),
    stampedAt: timestamp('stamped_at').defaultNow().notNull(),
  },
  (t) => [uniqueIndex('passport_stamp_idx').on(t.userId, t.itemType, t.itemKey)]
);

export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  actorUserId: integer('actor_user_id').references(() => profiles.id, {onDelete: 'set null'}),
  actorEmail: text('actor_email').notNull().default('system'),
  action: text('action').notNull(),
  targetType: text('target_type').notNull(),
  targetId: text('target_id').notNull().default(''),
  details: text('details').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
