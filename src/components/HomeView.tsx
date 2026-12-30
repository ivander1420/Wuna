import React, {useEffect, useMemo, useState} from 'react';
import {motion} from 'framer-motion';
import {Shuffle, Ear, VolumeX, Eye, Heart, Bookmark, ArrowUpRight, Compass} from 'lucide-react';
import {
  type AppSection,
  type CulturalArticle,
  MODULE_META,
  VERIFICATION_LABELS,
  FALLBACK_IMAGES,
} from '../types/wuna.ts';
import {type LangCode, UI_COPY} from '../lib/i18n.ts';
import {WunaIcon, type WunaIconName} from './WunaIcons.tsx';
import {ResilientImage} from './ResilientImage.tsx';

interface HomeViewProps {
  lang: LangCode;
  counts: {articles: number; dictionary: number; locations: number; artifacts: number; lessons: number};
  featured: CulturalArticle[];
  loading: boolean;
  onNavigate: (section: AppSection, moduleKey?: string) => void;
  onOpenArticle: (article: CulturalArticle) => void;
}

const FRAME_COLORS = ['#5FA052', '#F2A53B', '#42A5D8', '#D96857', '#8E6151', '#7A8C47'];

const MODULE_ICONS: Record<string, WunaIconName> = {
  sejarah: 'kingdom',
  tarian: 'dance',
  musik: 'music',
  kuliner: 'culinary',
  pakaian: 'attire',
  wisata: 'tourism',
  adat: 'traditions',
  bahasa: 'language',
  sastra: 'dictionary',
  kehidupan: 'home',
  tokoh: 'profile',
  museum: 'museum',
};

const QUICK_FILTERS = [
  {key: 'all', label: 'Semua'},
  {key: 'sejarah', label: 'Sejarah'},
  {key: 'tarian', label: 'Tarian'},
  {key: 'kuliner', label: 'Kuliner'},
  {key: 'pakaian', label: 'Pakaian'},
  {key: 'wisata', label: 'Wisata'},
  {key: 'sastra', label: 'Sastra'},
];

const CURATOR_HIGHLIGHTS: Array<{
  name: string;
  role: string;
  ring: string;
  bg: string;
  target: AppSection;
  moduleKey?: string;
  icon: WunaIconName;
}> = [
  {name: 'Sejarah', role: 'Kerajaan', ring: '#42A5D8', bg: '#E3F4FC', target: 'explore', moduleKey: 'sejarah', icon: 'kingdom'},
  {name: 'Tarian', role: 'Linda', ring: '#5FA052', bg: '#E6F4E3', target: 'explore', moduleKey: 'tarian', icon: 'dance'},
  {name: 'Kuliner', role: 'Kabuto', ring: '#F2A53B', bg: '#FEF1DC', target: 'explore', moduleKey: 'kuliner', icon: 'culinary'},
  {name: 'Tenun', role: 'Bheta', ring: '#D96857', bg: '#FCE6E2', target: 'explore', moduleKey: 'pakaian', icon: 'attire'},
  {name: 'Musik', role: 'Kabhanti', ring: '#9B72C7', bg: '#F1E8FA', target: 'music', icon: 'music'},
  {name: 'Museum', role: '3D', ring: '#7B4F3E', bg: '#F3E7E1', target: 'museum', icon: 'museum'},
];

const QUICK_SPACES: Array<{key: AppSection; icon: WunaIconName; title: string; titleEn: string; subtitle: string; subtitleEn: string; color: string}> = [
  {key: 'music', icon: 'music', title: 'Musik Muna', titleEn: 'Muna Music', subtitle: 'YouTube Music & Kabhanti', subtitleEn: 'YouTube Music & Kabhanti', color: '#D93025'},
  {key: 'academy', icon: 'academy', title: 'Dongeng & Gim', titleEn: 'Stories & Games', subtitle: '6 gim seru + dongeng suara', subtitleEn: '6 fun games + audio stories', color: '#5FA052'},
  {key: 'dictionary', icon: 'dictionary', title: 'Kamus Muna', titleEn: 'Muna Dictionary', subtitle: 'ID · Muna · EN', subtitleEn: 'ID · Muna · EN', color: '#42A5D8'},
  {key: 'ai', icon: 'ai', title: 'WUNA AI', titleEn: 'WUNA AI', subtitle: 'Obrolan cepat & santai', subtitleEn: 'Fast friendly chat', color: '#8E6151'},
  {key: 'capsules', icon: 'archive', title: 'Time Capsule', titleEn: 'Time Capsule', subtitle: 'Dulu & kini', subtitleEn: 'Past & present', color: '#F2A53B'},
  {key: 'passport', icon: 'passport', title: 'Passport', titleEn: 'Passport', subtitle: 'Jejak eksplorasi', subtitleEn: 'Exploration log', color: '#D96857'},
  {key: 'contribute', icon: 'upload', title: 'Kontribusi', titleEn: 'Contribute', subtitle: 'Kirim cerita & kata', subtitleEn: 'Share stories & words', color: '#7B4F3E'},
  {key: 'world', icon: 'world', title: 'WUNA World', titleEn: 'WUNA World', subtitle: 'Multibahasa', subtitleEn: 'Multilingual', color: '#3B7A43'},
];

export const HomeView: React.FC<HomeViewProps> = ({
  lang,
  counts,
  featured,
  loading,
  onNavigate,
  onOpenArticle,
}) => {
  const copy = UI_COPY[lang];
  const [filterKey, setFilterKey] = useState<string>('all');
  const [catalog, setCatalog] = useState<CulturalArticle[]>(featured);
  const [spotlightId, setSpotlightId] = useState<number | null>(null);
  const [likedIds, setLikedIds] = useState<number[]>([]);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    if (featured.length > 0) {
      setCatalog((prev) => (prev.length === 0 ? featured : prev));
    }
  }, [featured]);

  useEffect(() => {
    let active = true;
    fetch('/api/articles')
      .then((r) => r.json())
      .then((d) => {
        if (active && Array.isArray(d.articles) && d.articles.length > 0) {
          setCatalog(d.articles);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const filteredItems = useMemo(() => {
    const source = catalog.length > 0 ? catalog : featured;
    if (filterKey === 'all') return source;
    const hit = source.filter((a) => a.moduleKey === filterKey);
    return hit.length > 0 ? hit : source;
  }, [catalog, featured, filterKey]);

  const spotlight = useMemo(() => {
    const list = filteredItems.length > 0 ? filteredItems : featured;
    if (!list.length) return null;
    if (spotlightId != null) {
      const found = list.find((item) => item.id === spotlightId);
      if (found) return found;
    }
    return list[0];
  }, [filteredItems, featured, spotlightId]);

  const handleShuffle = () => {
    const list = catalog.length > 0 ? catalog : featured;
    if (!list.length) return;
    const nextIdx = Math.floor(Math.random() * list.length);
    const chosen = list[nextIdx];
    setSpotlightId(chosen.id);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
    }
  };

  const toggleSpeak = (art: CulturalArticle) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const text = `${art.title}. ${art.summary}`;
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang === 'en' ? 'en-US' : 'id-ID';
    utter.rate = 0.96;
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  const toggleLike = (id: number) => {
    setLikedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div className="space-y-10 pb-8">
      {/* Main Reference-Faithful Split: Screen 1 (Home Card) + Screen 2 (Spotlight Story Card) */}
      <section className="grid lg:grid-cols-12 gap-6 items-stretch">
        {/* LEFT — Screen 1: Crisp Rounded White Liquid Glass Discovery Card with Curved Green Wave */}
        <motion.div
          initial={{opacity: 0, y: 14}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.4, ease: [0.16, 1, 0.3, 1]}}
          className="lg:col-span-7 relative rounded-[38px] liquid-glass-strong overflow-hidden p-6 sm:p-8 flex flex-col justify-between gap-7"
        >
          {/* Decorative organic leaf-green & cocoa corner wave matching Screen 1 */}
          <svg
            viewBox="0 0 260 190"
            className="pointer-events-none select-none absolute -top-2 -right-2 w-44 sm:w-56 h-auto"
            aria-hidden="true"
          >
            <path
              d="M90 0H260V172C210 156 178 148 148 124C112 96 116 40 90 0Z"
              fill="#5FA052"
            />
            <path
              d="M150 0H260V116C232 96 196 86 174 58C158 38 156 16 150 0Z"
              fill="#7B4F3E"
            />
          </svg>

          {/* Header row: bold friendly display wordmark + floating white shuffle button */}
          <div className="relative z-10 flex items-start justify-between gap-4">
            <div className="space-y-1">
              <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#1E1916] dark:text-[#FFF6EB] leading-none">
                WUNA
              </h1>
              <p className="text-sm font-bold text-[#6E625A] dark:text-[#D5BEAD]">
                {copy.homeTagline}
              </p>
            </div>
            <motion.button
              whileHover={{scale: 1.08, rotate: 12}}
              whileTap={{scale: 0.92}}
              onClick={handleShuffle}
              aria-label="Acak cerita budaya pilihan"
              title="Acak cerita budaya"
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-white text-[#1E1916] shadow-lg border-2 border-white flex items-center justify-center cursor-pointer shrink-0"
            >
              <Shuffle className="w-5 h-5" />
            </motion.button>
          </div>

          {/* Recommendations Row — colorful square rounded frames */}
          <div className="relative z-10 space-y-3.5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1E1916] dark:text-[#FFF6EB]">
                {copy.homeRecTitle}
              </h2>
              <button
                onClick={() => onNavigate('explore')}
                className="text-xs font-extrabold text-[#5FA052] dark:text-[#8CD47E] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copy.homeSeeAll}
              </button>
            </div>

            {loading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="space-y-2">
                    <div className="aspect-square rounded-[26px] bg-black/5 dark:bg-white/10 animate-pulse" />
                    <div className="h-4 w-3/4 rounded-full bg-black/5 dark:bg-white/10 animate-pulse" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2 snap-x">
                {filteredItems.slice(0, 6).map((art, idx) => {
                  const frameColor = FRAME_COLORS[idx % FRAME_COLORS.length];
                  const isActive = spotlight?.id === art.id;
                  return (
                    <motion.button
                      key={art.id}
                      whileHover={{y: -4}}
                      whileTap={{scale: 0.96}}
                      onClick={() => {
                        setSpotlightId(art.id);
                        if (window.innerWidth < 1024) onOpenArticle(art);
                      }}
                      className="snap-start shrink-0 w-36 sm:w-40 text-left group cursor-pointer focus-visible:outline-none"
                    >
                      <div
                        className={`aspect-square rounded-[28px] p-1.5 transition-all shadow-md ${
                          isActive ? 'ring-4 ring-[#7B4F3E]/40 scale-[1.02]' : ''
                        }`}
                        style={{backgroundColor: frameColor}}
                      >
                        <div className="w-full h-full rounded-[22px] overflow-hidden bg-[#FFF8EE]">
                          <ResilientImage
                            src={art.imageUrl || FALLBACK_IMAGES.coast}
                            alt={art.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            fallbackLabel={art.title}
                          />
                        </div>
                      </div>
                      <h3 className="font-display text-sm font-bold text-[#1E1916] dark:text-[#FFF6EB] mt-2.5 line-clamp-1">
                        {lang === 'en' && art.titleEn ? art.titleEn : art.title}
                      </h3>
                      <p className="text-xs font-semibold text-[#8C8178] dark:text-[#C5AE9B] font-mono-tabular">
                        {art.readingMinutes} mnt baca
                      </p>
                    </motion.button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Top Curators / Cultural Modules colorful circular avatars */}
          <div className="relative z-10 space-y-3">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1E1916] dark:text-[#FFF6EB]">
              {copy.homeTopicsTitle}
            </h2>
            <div className="flex items-start gap-4 overflow-x-auto no-scrollbar pb-1">
              {CURATOR_HIGHLIGHTS.map((item) => (
                <motion.button
                  key={item.name}
                  whileHover={{y: -3, scale: 1.04}}
                  whileTap={{scale: 0.94}}
                  onClick={() => onNavigate(item.target, item.moduleKey)}
                  className="flex flex-col items-center gap-1.5 shrink-0 cursor-pointer group"
                >
                  <div
                    className="w-15 h-15 sm:w-16 sm:h-16 rounded-full p-1 shadow-md transition-transform"
                    style={{backgroundColor: item.ring}}
                  >
                    <div
                      className="w-full h-full rounded-full flex items-center justify-center text-[#1E1916]"
                      style={{backgroundColor: item.bg}}
                    >
                      <WunaIcon name={item.icon} active className="w-7 h-7" />
                    </div>
                  </div>
                  <span className="text-xs font-extrabold text-[#1E1916] dark:text-[#FFF6EB] whitespace-nowrap">
                    {item.name}
                  </span>
                </motion.button>
              ))}
            </div>
          </div>

          {/* Interactive rounded filter pill buttons */}
          <div className="relative z-10 flex items-center gap-2 overflow-x-auto no-scrollbar pt-1">
            {QUICK_FILTERS.map((f) => {
              const active = filterKey === f.key;
              return (
                <button
                  key={f.key}
                  onClick={() => setFilterKey(f.key)}
                  className={`px-4 py-2 rounded-full text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer transition-all min-h-[38px] ${
                    active
                      ? 'bg-[#7B4F3E] text-white shadow-md scale-[1.03]'
                      : 'bg-[#EDEAE6]/90 dark:bg-white/10 text-[#6E625A] dark:text-[#E5D2C2] hover:bg-white dark:hover:bg-white/20'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </motion.div>

        {/* RIGHT — Screen 2: Warm Cocoa Wavy Spotlight Story Card */}
        <motion.div
          initial={{opacity: 0, y: 18}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.48, ease: [0.16, 1, 0.3, 1]}}
          className="lg:col-span-5 relative rounded-[38px] overflow-hidden shadow-2xl bg-[#7B4F3E] text-white flex flex-col min-h-[500px] border-2 border-white/40"
        >
          {spotlight ? (
            <>
              {/* Upper vibrant image area */}
              <div className="relative h-64 sm:h-72 lg:h-68 shrink-0 overflow-hidden bg-[#4A2E23]">
                <ResilientImage
                  src={spotlight.imageUrl || FALLBACK_IMAGES.coast}
                  alt={spotlight.title}
                  className="w-full h-full object-cover"
                  fallbackLabel={spotlight.title}
                />
                {/* Soft top glass buttons */}
                <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
                  <span className="px-3 py-1.5 rounded-full liquid-glass-dark text-[11px] font-bold text-white inline-flex items-center gap-1.5">
                    <Compass className="w-3.5 h-3.5 text-[#F4C465]" />
                    {copy.homePickLabel}
                  </span>
                  <button
                    onClick={() => onOpenArticle(spotlight)}
                    aria-label="Simpan dan baca artikel"
                    className="w-10 h-10 rounded-full liquid-glass-dark flex items-center justify-center cursor-pointer hover:scale-105 transition"
                  >
                    <Bookmark className="w-4 h-4" />
                  </button>
                </div>

                {/* Wavy curved edge transitioning smoothly into cocoa card body */}
                <svg
                  viewBox="0 0 400 44"
                  preserveAspectRatio="none"
                  className="absolute bottom-0 left-0 right-0 w-full h-10"
                  aria-hidden="true"
                >
                  <path
                    d="M0 24C58 4 118 42 192 20C270 -2 332 34 400 16V44H0Z"
                    fill="#7B4F3E"
                  />
                </svg>
              </div>

              {/* Lower rich cocoa story body */}
              <div className="flex-1 px-6 sm:px-7 pb-7 pt-2 flex flex-col justify-between gap-4 bg-[#7B4F3E]">
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1 min-w-0">
                      <h2 className="font-display text-2xl sm:text-3xl font-bold leading-tight text-white">
                        {lang === 'en' && spotlight.titleEn ? spotlight.titleEn : spotlight.title}
                      </h2>
                      <p className="text-xs font-bold text-white/75">
                        {lang === 'en' ? 'by' : 'oleh'} {spotlight.authorName}
                      </p>
                    </div>
                    <motion.button
                      whileHover={{scale: 1.08}}
                      whileTap={{scale: 0.92}}
                      onClick={() => toggleSpeak(spotlight)}
                      aria-label={speaking ? 'Hentikan narasi audio' : 'Dengarkan ringkasan cerita'}
                      title={speaking ? 'Hentikan audio' : 'Dengarkan cerita'}
                      className={`w-13 h-13 rounded-full flex items-center justify-center shrink-0 cursor-pointer shadow-lg transition ${
                        speaking ? 'bg-[#F2A53B] text-[#1E1916]' : 'bg-[#2C1B15] text-white hover:bg-[#3E241B]'
                      }`}
                    >
                      {speaking ? <VolumeX className="w-5 h-5" /> : <Ear className="w-5 h-5" />}
                    </motion.button>
                  </div>

                  {/* Interactive dark cocoa rounded pills */}
                  <div className="flex flex-wrap gap-2">
                    <span className="px-3.5 py-1.5 rounded-full bg-[#4F3126]/80 text-xs font-bold text-white/95 capitalize">
                      {spotlight.moduleKey}
                    </span>
                    <span className="px-3.5 py-1.5 rounded-full bg-[#4F3126]/80 text-xs font-bold text-white/95">
                      {spotlight.subcategory}
                    </span>
                    <span className="px-3.5 py-1.5 rounded-full bg-[#4F3126]/80 text-xs font-bold text-[#F8D89E]">
                      {VERIFICATION_LABELS[spotlight.verificationStatus]?.[lang === 'en' ? 'en' : 'id'] || 'Arsip'}
                    </span>
                  </div>

                  {/* Read / Loved / Saved stat row */}
                  <div className="flex items-center gap-4 text-xs font-bold text-white/85 pt-1 border-t border-white/15">
                    <span className="inline-flex items-center gap-1.5 font-mono-tabular">
                      <Eye className="w-4 h-4 opacity-85" />
                      {spotlight.viewsCount || 124} {copy.homeReadCount}
                    </span>
                    <button
                      onClick={() => toggleLike(spotlight.id)}
                      className="inline-flex items-center gap-1.5 cursor-pointer hover:text-[#FFD6C9] transition font-mono-tabular"
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          likedIds.includes(spotlight.id) ? 'fill-[#FF8A75] text-[#FF8A75]' : 'opacity-85'
                        }`}
                      />
                      {likedIds.includes(spotlight.id) ? 1 : 0} {copy.homeLiked}
                    </button>
                    <span className="inline-flex items-center gap-1.5 font-mono-tabular">
                      <Bookmark className="w-4 h-4 opacity-85" />
                      {spotlight.readingMinutes} mnt
                    </span>
                  </div>

                  <p className="text-sm leading-relaxed text-white/90 line-clamp-3">
                    {spotlight.summary}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-3 pt-1">
                  <button
                    onClick={() => onOpenArticle(spotlight)}
                    className="underline underline-offset-4 text-sm font-extrabold text-[#FFE5BE] hover:text-white cursor-pointer"
                  >
                    {copy.homeReadMore}
                  </button>
                  <button
                    onClick={() => onOpenArticle(spotlight)}
                    className="px-5 py-2.5 rounded-full bg-white text-[#3E241B] text-xs font-extrabold shadow-lg hover:scale-[1.03] active:scale-[0.97] transition cursor-pointer"
                  >
                    {copy.homeOpenReader}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center p-8 text-center text-white/80 font-bold">
              Memuat cerita budaya pilihan...
            </div>
          )}
        </motion.div>
      </section>

      {/* Fun Liquid Glass Quick Counts Strip */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        {[
          {value: counts.articles, label: copy.statArticles, color: '#5FA052', action: () => onNavigate('explore')},
          {value: counts.dictionary, label: copy.statDictionary, color: '#42A5D8', action: () => onNavigate('dictionary')},
          {value: counts.locations, label: copy.statLocations, color: '#F2A53B', action: () => onNavigate('atlas')},
          {value: counts.artifacts, label: copy.statArtifacts, color: '#D96857', action: () => onNavigate('museum')},
          {value: counts.lessons, label: copy.statLessons, color: '#7B4F3E', action: () => onNavigate('academy')},
        ].map((stat) => (
          <motion.button
            key={stat.label}
            whileHover={{y: -3}}
            whileTap={{scale: 0.97}}
            onClick={stat.action}
            className="liquid-glass rounded-[26px] p-4 sm:p-5 text-left cursor-pointer group flex items-center justify-between gap-2"
          >
            <div>
              <div className="font-mono-tabular text-2xl sm:text-3xl font-bold text-[#1E1916] dark:text-[#FFF6EB]">
                {loading ? '—' : stat.value}
              </div>
              <div className="text-xs font-bold text-[#6E625A] dark:text-[#D5BEAD] mt-0.5">{stat.label}</div>
            </div>
            <span
              className="w-3.5 h-3.5 rounded-full shrink-0 shadow-sm"
              style={{backgroundColor: stat.color}}
              aria-hidden="true"
            />
          </motion.button>
        ))}
      </section>

      {/* 12 Cultural Modules Directory inside frosted liquid glass tiles */}
      <section className="liquid-glass-strong rounded-[36px] p-6 sm:p-8 space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1E1916] dark:text-[#FFF6EB]">
              {copy.homeModulesTitle}
            </h2>
            <p className="text-xs sm:text-sm font-semibold text-[#6E625A] dark:text-[#D5BEAD] mt-1">
              {copy.homeModulesDesc}
            </p>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {MODULE_META.map((mod, idx) => {
            const accent = FRAME_COLORS[idx % FRAME_COLORS.length];
            return (
              <motion.button
                key={mod.key}
                whileHover={{y: -3}}
                whileTap={{scale: 0.97}}
                onClick={() => {
                  if (mod.key === 'museum') onNavigate('museum');
                  else if (mod.key === 'bahasa') onNavigate('dictionary');
                  else if (mod.key === 'musik') onNavigate('music');
                  else onNavigate('explore', mod.key);
                }}
                className="group text-left p-5 rounded-[28px] bg-white/80 dark:bg-white/8 border border-white/80 dark:border-white/12 shadow-sm hover:shadow-md transition-all cursor-pointer flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <span
                    className="p-3 rounded-2xl text-white shadow-sm"
                    style={{backgroundColor: accent}}
                  >
                    <WunaIcon name={MODULE_ICONS[mod.key] || 'archive'} active className="w-5 h-5" />
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-[#8C8178] group-hover:text-[#1E1916] dark:group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition" />
                </div>
                <div>
                  <h3 className="font-display text-lg font-bold text-[#1E1916] dark:text-[#FFF6EB]">
                    {lang === 'en' ? mod.labelEn : lang === 'muna' ? mod.labelMuna : mod.labelId}
                  </h3>
                  <p className="text-xs font-semibold leading-relaxed text-[#6E625A] dark:text-[#D5BEAD] mt-1">
                    {mod.desc}
                  </p>
                </div>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* Ecosystem Quick Spaces */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-bold text-[#1E1916] dark:text-[#FFF6EB] px-1">
          {copy.homeSpacesTitle}
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {QUICK_SPACES.map((space) => (
            <motion.button
              key={space.key}
              whileHover={{y: -3}}
              whileTap={{scale: 0.97}}
              onClick={() => onNavigate(space.key)}
              className="liquid-glass flex items-center gap-4 p-4 rounded-[26px] cursor-pointer text-left min-h-[74px]"
            >
              <span
                className="p-3 rounded-2xl text-white shadow-md shrink-0"
                style={{backgroundColor: space.color}}
              >
                <WunaIcon name={space.icon} active className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <div className="font-display font-bold text-base text-[#1E1916] dark:text-[#FFF6EB] truncate">
                  {lang === 'en' ? space.titleEn : space.title}
                </div>
                <div className="text-xs font-semibold text-[#6E625A] dark:text-[#D5BEAD] truncate">
                  {lang === 'en' ? space.subtitleEn : space.subtitle}
                </div>
              </div>
            </motion.button>
          ))}
        </div>
      </section>
    </div>
  );
};
