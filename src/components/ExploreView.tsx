import React, {useEffect, useState} from 'react';
import {AnimatePresence, motion} from 'framer-motion';
import {
  Search,
  ChevronLeft,
  Bookmark,
  CheckCircle2,
  Lock,
  Ear,
  VolumeX,
  Eye,
  Heart,
  Settings,
  Sun,
  SunMedium,
  Minus,
  Plus,
  AlignLeft,
  AlignCenter,
  AlignJustify,
  Play,
  Square,
  Menu,
} from 'lucide-react';
import {
  type CulturalArticle,
  type SourceItem,
  MODULE_META,
  VERIFICATION_LABELS,
  FALLBACK_IMAGES,
} from '../types/wuna.ts';
import {type LangCode} from '../lib/i18n.ts';
import {ResilientImage} from './ResilientImage.tsx';
import {authFetch} from '../lib/firebase.ts';

interface ExploreViewProps {
  lang: LangCode;
  initialModule?: string;
  selectedArticle: CulturalArticle | null;
  onSelectArticle: (article: CulturalArticle | null) => void;
  isAuthenticated: boolean;
  onNotify: (msg: string) => void;
  onRequireAuth: () => void;
}

const FRAME_COLORS = ['#5FA052', '#F2A53B', '#42A5D8', '#D96857', '#8E6151', '#7A8C47'];

const READER_THEMES = [
  {id: 'cocoa', label: 'Cocoa Hangat', bg: '#926657', text: '#FFF7F0', muted: '#F3DFD3', pill: '#4A2E23'},
  {id: 'chestnut', label: 'Kayu Manis', bg: '#674033', text: '#FFF5EB', muted: '#E8CFC0', pill: '#3E241B'},
  {id: 'espresso', label: 'Espresso Gelap', bg: '#41261D', text: '#FAF0E6', muted: '#D8BFAF', pill: '#291711'},
];

export const ExploreView: React.FC<ExploreViewProps> = ({
  lang,
  initialModule = 'all',
  selectedArticle,
  onSelectArticle,
  isAuthenticated,
  onNotify,
  onRequireAuth,
}) => {
  const [moduleKey, setModuleKey] = useState(initialModule);
  const [query, setQuery] = useState('');
  const [articles, setArticles] = useState<CulturalArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sources, setSources] = useState<SourceItem[]>([]);
  const [stamped, setStamped] = useState(false);
  const [liked, setLiked] = useState(false);

  // Screen 2 (cover) -> Screen 3 (reader) state
  const [viewMode, setViewMode] = useState<'cover' | 'reader'>('cover');
  const [readerTab, setReaderTab] = useState<'audio' | 'text'>('text');
  const [settingsOpen, setSettingsOpen] = useState(true);
  const [readerThemeIdx, setReaderThemeIdx] = useState(0);
  const [brightness, setBrightness] = useState(100);
  const [fontSize, setFontSize] = useState(20);
  const [textAlign, setTextAlign] = useState<'left' | 'center' | 'justify'>('left');
  const [lineSpacing, setLineSpacing] = useState<'normal' | 'relaxed' | 'loose'>('relaxed');
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    setModuleKey(initialModule);
  }, [initialModule]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const params = new URLSearchParams();
        if (moduleKey && moduleKey !== 'all') params.set('module', moduleKey);
        if (query.trim()) params.set('q', query.trim());
        const res = await fetch(`/api/articles?${params.toString()}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Gagal memuat arsip.');
        if (active) setArticles(data.articles || []);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Terjadi kesalahan jaringan.');
      } finally {
        if (active) setLoading(false);
      }
    };
    const timer = window.setTimeout(load, 150);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [moduleKey, query]);

  useEffect(() => {
    if (!selectedArticle) return;
    setStamped(false);
    setLiked(false);
    setViewMode('cover');
    setReaderTab('text');
    stopSpeaking();
    fetch(`/api/articles/${selectedArticle.id}`)
      .then((r) => r.json())
      .then((d) => setSources(d.sources || []))
      .catch(() => setSources([]));
    return () => stopSpeaking();
  }, [selectedArticle?.id]);

  const stopSpeaking = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  };

  const toggleSpeak = (art: CulturalArticle, full = false) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      onNotify('Browser ini belum mendukung pembaca suara otomatis.');
      return;
    }
    if (speaking) {
      stopSpeaking();
      return;
    }
    window.speechSynthesis.cancel();
    const bodyText = full
      ? (art.content || [])
          .map((b) => b.heading || b.text || (Array.isArray(b.items) ? b.items.join('. ') : ''))
          .join(' ')
      : art.summary;
    const utter = new SpeechSynthesisUtterance(`${art.title}. ${bodyText}`);
    utter.lang = lang === 'en' ? 'en-US' : 'id-ID';
    utter.rate = 0.95;
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  const handleStampModule = async (article: CulturalArticle) => {
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }
    try {
      const res = await authFetch('/api/passport/stamp', {
        method: 'POST',
        body: JSON.stringify({
          itemType: 'module',
          itemKey: `article_${article.slug}`,
          itemTitle: article.title,
        }),
      });
      if (res.ok) {
        setStamped(true);
        onNotify('Tercatat di WUNA Passport Anda.');
      }
    } catch {
      onNotify('Gagal menyimpan catatan Passport.');
    }
  };

  // ================= ARTICLE DETAIL: SCREEN 2 (COVER) & SCREEN 3 (READER) =================
  if (selectedArticle) {
    const vInfo = VERIFICATION_LABELS[selectedArticle.verificationStatus];
    const theme = READER_THEMES[readerThemeIdx];
    const firstParagraphIdx = (selectedArticle.content || []).findIndex(
      (b) => (!b.type || b.type === 'paragraph') && !!b.text
    );

    if (viewMode === 'reader') {
      const alignClass =
        textAlign === 'center' ? 'text-center' : textAlign === 'justify' ? 'text-justify' : 'text-left';
      const lineClass =
        lineSpacing === 'normal' ? 'leading-[1.55]' : lineSpacing === 'loose' ? 'leading-[2.05]' : 'leading-[1.78]';

      return (
        <div className="max-w-2xl mx-auto pb-8">
          <div
            className="relative rounded-[38px] overflow-hidden shadow-2xl border-2 border-white/25 flex flex-col min-h-[78vh] transition-colors duration-300"
            style={{
              backgroundColor: theme.bg,
              color: theme.text,
              filter: `brightness(${brightness / 100})`,
            }}
          >
            {/* Top Bar: Back, Segmented Audio/Text pill, Settings gear */}
            <div className="px-5 pt-5 pb-3 flex items-center justify-between gap-3">
              <button
                onClick={() => {
                  stopSpeaking();
                  setViewMode('cover');
                }}
                aria-label="Kembali ke sampul cerita"
                className="w-10 h-10 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer transition"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>

              <div className="flex items-center p-1 rounded-full bg-black/22 backdrop-blur-md">
                <button
                  onClick={() => setReaderTab('audio')}
                  className={`px-4 py-1.5 rounded-full text-xs font-extrabold cursor-pointer transition ${
                    readerTab === 'audio' ? 'text-white shadow-sm' : 'text-white/70 hover:text-white'
                  }`}
                  style={{backgroundColor: readerTab === 'audio' ? theme.pill : 'transparent'}}
                >
                  Audio
                </button>
                <button
                  onClick={() => {
                    stopSpeaking();
                    setReaderTab('text');
                  }}
                  className={`px-4 py-1.5 rounded-full text-xs font-extrabold cursor-pointer transition ${
                    readerTab === 'text' ? 'text-white shadow-sm' : 'text-white/70 hover:text-white'
                  }`}
                  style={{backgroundColor: readerTab === 'text' ? theme.pill : 'transparent'}}
                >
                  Teks
                </button>
              </div>

              <button
                onClick={() => setSettingsOpen((o) => !o)}
                aria-label="Pengaturan tampilan baca"
                className={`w-10 h-10 rounded-full flex items-center justify-center cursor-pointer transition ${
                  settingsOpen ? 'bg-white/22' : 'hover:bg-white/15'
                }`}
              >
                <Settings className="w-5 h-5" />
              </button>
            </div>

            {/* Reader Content */}
            <div className={`flex-1 px-7 sm:px-10 pt-4 ${settingsOpen ? 'pb-64' : 'pb-10'} overflow-y-auto space-y-6`}>
              <div className="text-center space-y-1">
                <p className="text-xs font-bold uppercase tracking-wider opacity-75">
                  {selectedArticle.subcategory}
                </p>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-white leading-tight">
                  {lang === 'en' && selectedArticle.titleEn ? selectedArticle.titleEn : selectedArticle.title}
                </h1>
              </div>

              {selectedArticle.isSacredRestricted && (
                <div className="flex items-start gap-3 p-4 rounded-2xl bg-black/22 text-xs leading-relaxed">
                  <Lock className="w-4 h-4 shrink-0 mt-0.5 text-[#F8D89E]" />
                  <p>
                    Dokumen ini berisi pengetahuan adat terbatas yang dilindungi. Akses penuh memerlukan persetujuan pemangku adat.
                  </p>
                </div>
              )}

              {readerTab === 'audio' ? (
                <div className="py-8 flex flex-col items-center text-center gap-6">
                  <div className="w-40 h-40 rounded-[32px] overflow-hidden shadow-2xl border-4 border-white/20">
                    <ResilientImage
                      src={selectedArticle.imageUrl || FALLBACK_IMAGES.coast}
                      alt={selectedArticle.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-white">Narasi Suara Otomatis</p>
                    <p className="text-xs opacity-75 max-w-xs">
                      Menggunakan sintesis suara browser (bukan rekaman penutur asli).
                    </p>
                  </div>
                  <button
                    onClick={() => toggleSpeak(selectedArticle, true)}
                    className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-white text-[#2C1B15] font-extrabold text-sm shadow-xl cursor-pointer hover:scale-105 active:scale-95 transition"
                  >
                    {speaking ? <Square className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
                    {speaking ? 'Hentikan Narasi' : 'Putar Narasi'}
                  </button>
                </div>
              ) : (
                <div
                  className={`space-y-5 ${alignClass} ${lineClass}`}
                  style={{fontSize: `${fontSize}px`, color: theme.text}}
                >
                  {(selectedArticle.content || []).map((block, idx) => {
                    if (block.type === 'heading') {
                      return (
                        <h2 key={idx} className="font-display font-bold pt-3 text-white text-[1.25em]">
                          {block.heading}
                        </h2>
                      );
                    }
                    if (block.type === 'quote') {
                      return (
                        <blockquote
                          key={idx}
                          className="my-5 p-4 rounded-2xl bg-black/18 italic font-semibold text-white"
                        >
                          “{block.text}”
                        </blockquote>
                      );
                    }
                    if (block.type === 'list' && Array.isArray(block.items)) {
                      return (
                        <ul key={idx} className="space-y-2 pl-5 list-disc text-left">
                          {block.items.map((item, i) => (
                            <li key={i}>{item}</li>
                          ))}
                        </ul>
                      );
                    }
                    return (
                      <p
                        key={idx}
                        className={
                          idx === firstParagraphIdx && textAlign !== 'center'
                            ? 'first-letter:text-[2.8em] first-letter:font-display first-letter:font-bold first-letter:float-left first-letter:mr-2.5 first-letter:leading-[0.9] first-letter:text-white'
                            : ''
                        }
                      >
                        {block.text}
                      </p>
                    );
                  })}

                  {/* References */}
                  <div className="pt-6 border-t border-white/18 text-xs text-left space-y-2 opacity-90">
                    <div className="font-display font-bold text-sm text-white">Sumber Referensi</div>
                    {sources.length === 0 ? (
                      <p>
                        Entri ini memerlukan penambahan sitasi arsip primer dari Balai Pelestarian Kebudayaan, publikasi akademik, atau wawancara narasumber lokal.
                      </p>
                    ) : (
                      <ul className="space-y-1.5">
                        {sources.map((s) => (
                          <li key={s.id}>
                            <span className="font-bold">{s.title}</span> — {s.authorOrInstitution} ({s.yearPublished})
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Floating White Liquid Glass Reader Controls Sheet — matches Reference Screen 3 */}
            <AnimatePresence>
              {settingsOpen && (
                <motion.div
                  initial={{y: 40, opacity: 0}}
                  animate={{y: 0, opacity: 1}}
                  exit={{y: 60, opacity: 0}}
                  transition={{duration: 0.24, ease: [0.16, 1, 0.3, 1]}}
                  className="absolute bottom-3 left-3 right-3 rounded-[30px] liquid-glass-strong p-5 space-y-4 text-[#1E1916]"
                >
                  {/* Brightness slider */}
                  <div className="flex items-center gap-3">
                    <SunMedium className="w-4 h-4 text-[#6E625A] shrink-0" />
                    <input
                      type="range"
                      min={65}
                      max={115}
                      value={brightness}
                      onChange={(e) => setBrightness(Number(e.target.value))}
                      aria-label="Kecerahan baca"
                      className="wuna-slider flex-1"
                    />
                    <Sun className="w-5 h-5 text-[#1E1916] shrink-0" />
                  </div>

                  {/* 3 Cocoa Theme Swatches */}
                  <div className="grid grid-cols-3 gap-2.5">
                    {READER_THEMES.map((t, idx) => (
                      <button
                        key={t.id}
                        onClick={() => setReaderThemeIdx(idx)}
                        aria-label={t.label}
                        title={t.label}
                        className={`h-10 rounded-xl cursor-pointer transition-all ${
                          readerThemeIdx === idx ? 'ring-3 ring-[#5FA052] scale-[1.03] shadow-md' : 'opacity-90 hover:opacity-100'
                        }`}
                        style={{backgroundColor: t.bg}}
                      />
                    ))}
                  </div>

                  {/* Font size stepper: - [20] + */}
                  <div className="flex items-center justify-between gap-3">
                    <button
                      onClick={() => setFontSize((s) => Math.max(15, s - 1))}
                      aria-label="Perkecil huruf"
                      className="w-11 h-10 rounded-xl bg-[#EAE6E2] hover:bg-[#DDD7D0] flex items-center justify-center cursor-pointer transition"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <div className="min-w-[68px] h-10 rounded-xl bg-[#F4F2EF] flex items-center justify-center font-display font-bold text-lg font-mono-tabular">
                      {fontSize}
                    </div>
                    <button
                      onClick={() => setFontSize((s) => Math.min(30, s + 1))}
                      aria-label="Perbesar huruf"
                      className="w-11 h-10 rounded-xl bg-[#EAE6E2] hover:bg-[#DDD7D0] flex items-center justify-center cursor-pointer transition"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Alignment & Spacing controls */}
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <div className="flex items-center gap-1.5">
                      {[
                        {id: 'left' as const, icon: AlignLeft, label: 'Rata kiri'},
                        {id: 'center' as const, icon: AlignCenter, label: 'Rata tengah'},
                        {id: 'justify' as const, icon: AlignJustify, label: 'Rata kanan-kiri'},
                      ].map((a) => {
                        const Icon = a.icon;
                        return (
                          <button
                            key={a.id}
                            onClick={() => setTextAlign(a.id)}
                            aria-label={a.label}
                            className={`w-9 h-9 rounded-lg flex items-center justify-center cursor-pointer transition ${
                              textAlign === a.id ? 'bg-[#1E1916] text-white' : 'text-[#8C8178] hover:bg-black/5'
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {(['normal', 'relaxed', 'loose'] as const).map((sp) => (
                        <button
                          key={sp}
                          onClick={() => setLineSpacing(sp)}
                          aria-label={`Spasi baris ${sp}`}
                          className={`w-9 h-9 rounded-lg flex items-center justify-center cursor-pointer transition ${
                            lineSpacing === sp ? 'bg-[#1E1916] text-white' : 'text-[#8C8178] hover:bg-black/5'
                          }`}
                        >
                          <Menu className={`w-4 h-4 ${sp === 'normal' ? 'scale-y-75' : sp === 'loose' ? 'scale-y-125' : ''}`} />
                        </button>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      );
    }

    // SCREEN 2: Story / Article Hero Cover Card
    return (
      <div className="grid lg:grid-cols-12 gap-6 items-start pb-8">
        <div className="lg:col-span-7 xl:col-span-6 lg:col-start-2 rounded-[38px] overflow-hidden shadow-2xl bg-[#7B4F3E] text-white border-2 border-white/35">
          {/* Upper full-bleed photo with liquid glass top buttons & wavy edge */}
          <div className="relative h-80 sm:h-96 bg-[#4A2E23] overflow-hidden">
            <ResilientImage
              src={selectedArticle.imageUrl || FALLBACK_IMAGES.coast}
              alt={selectedArticle.title}
              className="w-full h-full object-cover"
              fallbackLabel={selectedArticle.title}
            />
            <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
              <button
                onClick={() => {
                  stopSpeaking();
                  onSelectArticle(null);
                }}
                aria-label="Kembali ke daftar arsip"
                className="w-11 h-11 rounded-full liquid-glass-dark flex items-center justify-center cursor-pointer hover:scale-105 transition"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                onClick={() => handleStampModule(selectedArticle)}
                aria-label="Simpan ke WUNA Passport"
                className="w-11 h-11 rounded-full liquid-glass-dark flex items-center justify-center cursor-pointer hover:scale-105 transition"
              >
                {stamped ? (
                  <CheckCircle2 className="w-5 h-5 text-[#8CD47E]" />
                ) : (
                  <Bookmark className="w-5 h-5" />
                )}
              </button>
            </div>
            <svg
              viewBox="0 0 400 44"
              preserveAspectRatio="none"
              className="absolute bottom-0 left-0 right-0 w-full h-11"
              aria-hidden="true"
            >
              <path
                d="M0 20C64 2 132 42 210 18C284 -4 344 30 400 14V44H0Z"
                fill="#7B4F3E"
              />
            </svg>
          </div>

          {/* Warm cocoa story details */}
          <div className="px-7 pb-8 pt-2 space-y-5 bg-[#7B4F3E]">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <h1 className="font-display text-3xl sm:text-4xl font-bold leading-tight text-white">
                  {lang === 'en' && selectedArticle.titleEn ? selectedArticle.titleEn : selectedArticle.title}
                </h1>
                <p className="text-sm font-bold text-white/80">
                  oleh {selectedArticle.authorName}
                </p>
              </div>
              <button
                onClick={() => toggleSpeak(selectedArticle, false)}
                aria-label={speaking ? 'Hentikan narasi' : 'Dengarkan ringkasan'}
                className={`w-14 h-14 rounded-full flex items-center justify-center shrink-0 shadow-lg cursor-pointer transition ${
                  speaking ? 'bg-[#F2A53B] text-[#1E1916]' : 'bg-[#2B1B15] text-white hover:scale-105'
                }`}
              >
                {speaking ? <VolumeX className="w-6 h-6" /> : <Ear className="w-6 h-6" />}
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              <span className="px-4 py-1.5 rounded-full bg-[#4F3126]/80 text-xs font-bold capitalize">
                {selectedArticle.moduleKey}
              </span>
              <span className="px-4 py-1.5 rounded-full bg-[#4F3126]/80 text-xs font-bold">
                {selectedArticle.subcategory}
              </span>
              <span className="px-4 py-1.5 rounded-full bg-[#4F3126]/80 text-xs font-bold text-[#F8D89E]">
                {vInfo?.[lang === 'en' ? 'en' : 'id']}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-5 text-xs font-bold text-white/90 py-3 border-y border-white/15">
              <span className="inline-flex items-center gap-1.5 font-mono-tabular">
                <Eye className="w-4 h-4" />
                {selectedArticle.viewsCount} Dibaca
              </span>
              <button
                onClick={() => setLiked((l) => !l)}
                className="inline-flex items-center gap-1.5 cursor-pointer hover:text-[#FFD6C9] font-mono-tabular"
              >
                <Heart className={`w-4 h-4 ${liked ? 'fill-[#FF8A75] text-[#FF8A75]' : ''}`} />
                {liked ? '1 Disukai' : 'Sukai'}
              </button>
              <button
                onClick={() => handleStampModule(selectedArticle)}
                className="inline-flex items-center gap-1.5 cursor-pointer hover:text-[#FFE5BE]"
              >
                <Bookmark className="w-4 h-4" />
                {stamped ? 'Tersimpan' : 'Simpan'}
              </button>
            </div>

            <p className="text-sm sm:text-base leading-relaxed text-white/92">
              {selectedArticle.summary}
            </p>

            <div className="flex items-center justify-between gap-4 pt-2">
              <button
                onClick={() => setViewMode('reader')}
                className="underline underline-offset-4 text-sm font-extrabold text-[#FFE5BE] hover:text-white cursor-pointer"
              >
                baca selengkapnya
              </button>
              <button
                onClick={() => setViewMode('reader')}
                className="px-6 py-3 rounded-full bg-white text-[#3E241B] text-sm font-extrabold shadow-xl hover:scale-[1.03] active:scale-[0.97] transition cursor-pointer"
              >
                Mulai Membaca ({selectedArticle.readingMinutes} mnt)
              </button>
            </div>
          </div>
        </div>

        {/* Desktop companion card: Sources & Rights */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="liquid-glass-strong rounded-[32px] p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-[#1E1916] dark:text-[#FFF6EB]">
              Catatan Kuratorial
            </h2>
            <p className="text-xs font-semibold leading-relaxed text-[#6E625A] dark:text-[#D5BEAD]">
              {selectedArticle.mediaRights}
            </p>
            {selectedArticle.titleMuna && (
              <div className="p-3.5 rounded-2xl bg-[#EFE8DF] dark:bg-white/10 text-xs">
                <span className="font-bold text-[#6E625A] dark:text-[#D5BEAD]">Judul Muna:</span>{' '}
                <span className="font-display font-bold text-[#7B4F3E] dark:text-[#FFE5BE]">
                  {selectedArticle.titleMuna}
                </span>
              </div>
            )}
            <div className="space-y-2 pt-2 border-t border-black/8 dark:border-white/10">
              <h3 className="font-display font-bold text-sm">Sumber Referensi</h3>
              {sources.length === 0 ? (
                <p className="text-xs text-[#6E625A] dark:text-[#D5BEAD]">
                  Entri ini memerlukan penambahan sitasi arsip primer lokal.
                </p>
              ) : (
                <ul className="space-y-2 text-xs">
                  {sources.map((s) => (
                    <li key={s.id} className="space-y-0.5">
                      <div className="font-bold">{s.title}</div>
                      <div className="opacity-75">
                        {s.authorOrInstitution} · {s.yearPublished}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </aside>
      </div>
    );
  }

  // ================= EXPLORE ARCHIVE LIST =================
  return (
    <div className="liquid-glass-strong rounded-[36px] p-5 sm:p-8 space-y-7">
      <header className="space-y-2">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#1E1916] dark:text-[#FFF6EB]">
          Eksplorasi Budaya Muna
        </h1>
        <p className="text-sm font-semibold text-[#6E625A] dark:text-[#D5BEAD] max-w-2xl">
          Pilih cerita untuk membuka sampul interaktif &amp; mode baca hangat lengkap dengan kontrol ukuran huruf serta audio.
        </p>
      </header>

      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#6E625A] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari sejarah, Liang Kabori, kabuto, tenun..."
            className="w-full pl-11 pr-4 py-3 rounded-full bg-white/85 dark:bg-white/10 border border-white/80 dark:border-white/15 text-sm font-semibold shadow-sm focus:outline-none focus:ring-2 focus:ring-[#5FA052] min-h-[46px]"
          />
        </div>
        <div className="text-xs font-extrabold text-[#6E625A] dark:text-[#D5BEAD] font-mono-tabular">
          {articles.length} cerita tersedia
        </div>
      </div>

      {/* Fun rounded filter pill buttons */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        <button
          onClick={() => setModuleKey('all')}
          className={`px-4 py-2 rounded-full text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer transition min-h-[38px] ${
            moduleKey === 'all'
              ? 'bg-[#7B4F3E] text-white shadow-md'
              : 'bg-[#EDEAE6]/90 dark:bg-white/10 text-[#6E625A] dark:text-[#E5D2C2] hover:bg-white'
          }`}
        >
          Semua Modul
        </button>
        {MODULE_META.filter((m) => m.key !== 'museum').map((m) => (
          <button
            key={m.key}
            onClick={() => setModuleKey(m.key)}
            className={`px-4 py-2 rounded-full text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer transition min-h-[38px] ${
              moduleKey === m.key
                ? 'bg-[#5FA052] text-white shadow-md'
                : 'bg-[#EDEAE6]/90 dark:bg-white/10 text-[#6E625A] dark:text-[#E5D2C2] hover:bg-white'
            }`}
          >
            {lang === 'en' ? m.labelEn : m.labelId}
          </button>
        ))}
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 text-sm font-semibold border border-amber-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-72 rounded-[30px] bg-black/5 dark:bg-white/10 animate-pulse" />
          ))}
        </div>
      ) : articles.length === 0 ? (
        <div className="py-16 text-center space-y-2 border-2 border-dashed border-[#7B4F3E]/25 rounded-[30px]">
          <p className="font-display text-lg font-bold">Belum ada cerita yang cocok.</p>
          <p className="text-xs font-semibold text-[#6E625A]">Coba kata kunci lain atau pilih Semua Modul.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {articles.map((art, idx) => {
            const frameColor = FRAME_COLORS[idx % FRAME_COLORS.length];
            return (
              <motion.article
                key={art.id}
                whileHover={{y: -4}}
                whileTap={{scale: 0.98}}
                onClick={() => onSelectArticle(art)}
                className="group cursor-pointer rounded-[32px] p-4 bg-white/88 dark:bg-white/8 border border-white/90 dark:border-white/12 shadow-md hover:shadow-xl transition flex flex-col gap-3.5"
              >
                <div
                  className="aspect-[4/3] rounded-[24px] p-1.5 overflow-hidden shadow-inner"
                  style={{backgroundColor: frameColor}}
                >
                  <div className="w-full h-full rounded-[19px] overflow-hidden bg-[#FFF8EE]">
                    <ResilientImage
                      src={art.imageUrl || FALLBACK_IMAGES.coast}
                      alt={art.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                </div>
                <div className="px-1 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-extrabold text-[#6E625A] dark:text-[#D5BEAD]">
                      <span>{art.subcategory}</span>
                      <span aria-hidden="true"> · </span>
                      <span className="text-[#5FA052] dark:text-[#8CD47E]">
                        {VERIFICATION_LABELS[art.verificationStatus]?.[lang === 'en' ? 'en' : 'id']}
                      </span>
                    </div>
                    <h2 className="font-display text-xl font-bold leading-snug text-[#1E1916] dark:text-[#FFF6EB]">
                      {lang === 'en' && art.titleEn ? art.titleEn : art.title}
                    </h2>
                    <p className="text-xs font-semibold leading-relaxed text-[#6E625A] dark:text-[#D5BEAD] line-clamp-2">
                      {art.summary}
                    </p>
                  </div>
                  <div className="pt-2.5 border-t border-black/6 dark:border-white/10 flex items-center justify-between text-xs font-bold text-[#8C8178] dark:text-[#C5AE9B]">
                    <span>{art.authorName}</span>
                    <span className="font-mono-tabular">{art.readingMinutes} mnt</span>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}
    </div>
  );
};
