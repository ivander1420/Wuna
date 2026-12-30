export type AppSection =
  | 'home'
  | 'explore'
  | 'dictionary'
  | 'museum'
  | 'music'
  | 'atlas'
  | 'capsules'
  | 'social'
  | 'chat'
  | 'academy'
  | 'ai'
  | 'passport'
  | 'contribute'
  | 'world'
  | 'profile'
  | 'studio';

export type VerificationStatus =
  | 'verified_document'
  | 'academic_interpretation'
  | 'oral_tradition'
  | 'unverified';

export interface ArticleBlock {
  type: string;
  text?: string;
  heading?: string;
  caption?: string;
  items?: string[];
}

export interface CulturalArticle {
  id: number;
  slug: string;
  moduleKey: string;
  subcategory: string;
  title: string;
  titleEn: string;
  titleMuna: string;
  summary: string;
  content: ArticleBlock[];
  imageUrl: string;
  mediaRights: string;
  authorName: string;
  verificationStatus: VerificationStatus;
  status: 'published' | 'draft' | 'scheduled';
  isSacredRestricted: boolean;
  readingMinutes: number;
  tags: string[];
  viewsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface SourceItem {
  id: number;
  title: string;
  authorOrInstitution: string;
  sourceType: string;
  yearPublished: string;
  notes: string;
}

export interface DictionaryEntry {
  id: number;
  munaWord: string;
  indonesianTranslation: string;
  englishTranslation: string;
  pronunciation: string;
  dialectRegion: string;
  partOfSpeech: string;
  exampleMuna: string;
  exampleId: string;
  verificationStatus: VerificationStatus;
  sourceNote: string;
  status: string;
}

export interface AtlasLocation {
  id: number;
  name: string;
  category: string;
  district: string;
  description: string;
  latitude: number;
  longitude: number;
  imageUrl: string;
  facilities: string;
  accessInfo: string;
  sourceNote: string;
  verificationStatus: VerificationStatus;
}

export interface MuseumArtifact {
  id: number;
  accessionNumber: string;
  title: string;
  category: string;
  period: string;
  material: string;
  dimensions: string;
  originLocation: string;
  description: string;
  provenance: string;
  rightsInfo: string;
  imageUrl: string;
  modelType: 'brass_vessel' | 'woven_headdress' | 'wooden_drum' | 'stone_tablet';
  verificationStatus: VerificationStatus;
}

export interface ArchiveCapsule {
  id: number;
  title: string;
  eraLabel: string;
  yearRange: string;
  category: string;
  description: string;
  ownerOrSource: string;
  rightsPermission: string;
  imageUrl: string;
  compareImageUrl: string;
  compareLabelBefore: string;
  compareLabelAfter: string;
  verificationStatus: VerificationStatus;
}

export interface LearningLesson {
  id: number;
  moduleKey: string;
  title: string;
  level: string;
  durationMinutes: number;
  summary: string;
  content: string;
  quizQuestion: string;
  quizOptions: string[];
  quizAnswerIndex: number;
  quizExplanation: string;
  orderIndex: number;
}

export interface UserProfile {
  id: number;
  uid: string;
  email: string;
  username: string;
  displayName: string;
  bio: string;
  location: string;
  website: string;
  avatarUrl: string;
  isPrivate: boolean;
  role: 'super_admin' | 'content_admin' | 'cultural_editor' | 'research_contributor' | 'moderator' | 'user';
  messagePermission: 'everyone' | 'followers' | 'none';
  replyPermission: 'everyone' | 'followers';
}

export interface SocialPost {
  id: number;
  authorId: number;
  content: string;
  postType: 'post' | 'cultural' | 'question' | 'discussion';
  hashtags: string[];
  visibility: string;
  imageUrl: string;
  linkUrl: string;
  isPinned: boolean;
  createdAt: string;
  author: {
    id: number;
    username: string;
    displayName: string;
    avatarUrl: string;
    role: string;
    isPrivate: boolean;
  };
  stats: {
    likes: number;
    reposts: number;
    bookmarks: number;
    liked: boolean;
    reposted: boolean;
    bookmarked: boolean;
  };
  replies: Array<{
    id: number;
    content: string;
    createdAt: string;
    author: {username: string; displayName: string; avatarUrl: string};
  }>;
}

export const MODULE_META: Array<{key: string; labelId: string; labelEn: string; labelMuna: string; desc: string}> = [
  {key: 'sejarah', labelId: 'Sejarah & Kerajaan', labelEn: 'History & Kingdom', labelMuna: 'Sejarah Wuna', desc: 'Asal-usul, situs karst, dan catatan sejarah Muna.'},
  {key: 'tarian', labelId: 'Tarian Tradisional', labelEn: 'Traditional Dance', labelMuna: 'Lindo & Tari', desc: 'Makna gerak, busana, dan fungsi adat tarian.'},
  {key: 'musik', labelId: 'Musik & Instrumen', labelEn: 'Music & Instruments', labelMuna: 'Rambi & Kantola', desc: 'Tradisi vokal, lagu daerah, dan alat musik.'},
  {key: 'kuliner', labelId: 'Kuliner Khas', labelEn: 'Traditional Culinary', labelMuna: 'Kabuto & Kambuse', desc: 'Pangan pokok tanah karst dan warisan resep.'},
  {key: 'pakaian', labelId: 'Pakaian Adat', labelEn: 'Traditional Attire', labelMuna: 'Bhadu & Bheta', desc: 'Bheta, bhadu, kampurui, dan seni tenun lokal.'},
  {key: 'wisata', labelId: 'Wisata & Destinasi', labelEn: 'Destinations', labelMuna: 'Wisata Wuna', desc: 'Laguna, pantai, gua karst, dan desa budaya.'},
  {key: 'adat', labelId: 'Adat & Tradisi', labelEn: 'Customs & Ethics', labelMuna: 'Adati Wuna', desc: 'Nilai sosial, tata krama, dan etika dokumentasi.'},
  {key: 'bahasa', labelId: 'Bahasa Muna', labelEn: 'Muna Language', labelMuna: 'Wamba Wuna', desc: 'Struktur bahasa, dialek wilayah, dan kamus.'},
  {key: 'sastra', labelId: 'Cerita Rakyat & Sastra', labelEn: 'Folklore & Oral Lit', labelMuna: 'Kalambe Wuna', desc: 'Legenda, peribahasa, dan tradisi lisan.'},
  {key: 'kehidupan', labelId: 'Kehidupan & Pengetahuan', labelEn: 'Local Knowledge', labelMuna: 'Kaghati & Wite', desc: 'Maritim, pertanian, permainan, dan kerajinan.'},
  {key: 'tokoh', labelId: 'Tokoh & Genealogi', labelEn: 'Figures & Records', labelMuna: 'Tokoh Wuna', desc: 'Peneliti, budayawan, dan standar verifikasi.'},
  {key: 'museum', labelId: 'Museum Digital', labelEn: 'Digital Museum', labelMuna: 'Museum Wuna', desc: 'Ruang pamer virtual dan studi artefak 3D.'},
];

export const VERIFICATION_LABELS: Record<VerificationStatus, {id: string; en: string; tone: string}> = {
  verified_document: {id: 'Dokumen Terverifikasi', en: 'Verified Document', tone: 'text-[#263D32] dark:text-[#A9CEB6]'},
  academic_interpretation: {id: 'Interpretasi Akademik', en: 'Academic Interpretation', tone: 'text-[#6B5434] dark:text-[#DFC49C]'},
  oral_tradition: {id: 'Tradisi Lisan', en: 'Oral Tradition', tone: 'text-[#525C54] dark:text-[#C5CFC7]'},
  unverified: {id: 'Belum Terverifikasi', en: 'Unverified', tone: 'text-[#7A422B] dark:text-[#E2A98E]'},
};

export const FALLBACK_IMAGES: Record<string, string> = {
  coast: '/src/assets/images/cartoon_muna_napabale_1798625939342.jpg',
  tenun: '/src/assets/images/cartoon_muna_tenun_1798625940474.jpg',
  cave: '/src/assets/images/cartoon_liang_kabori_1798625938783.jpg',
  lagoon: '/src/assets/images/cartoon_muna_napabale_1798625939342.jpg',
  culinary: '/src/assets/images/cartoon_muna_kuliner_1798625939651.jpg',
  artifact: '/src/assets/images/cartoon_muna_artifact_1798625941704.jpg',
  dance: '/src/assets/images/cartoon_muna_dance_1798625941758.jpg',
};
