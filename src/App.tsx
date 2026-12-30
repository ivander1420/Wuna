import React, {useEffect, useState} from 'react';
import {MotionConfig, AnimatePresence, motion} from 'framer-motion';
import {onAuthStateChanged} from 'firebase/auth';
import {Menu, X} from 'lucide-react';
import {auth, authFetch, signInWithGoogle} from './lib/firebase.ts';
import {type LangCode, UI_COPY} from './lib/i18n.ts';
import {type AppSection, type CulturalArticle, type UserProfile} from './types/wuna.ts';
import {WunaBrandMark, WunaIcon, type WunaIconName} from './components/WunaIcons.tsx';
import {HomeView} from './components/HomeView.tsx';
import {ExploreView} from './components/ExploreView.tsx';
import {DictionaryView} from './components/DictionaryView.tsx';
import {MuseumView} from './components/MuseumView.tsx';
import {MusicView} from './components/MusicView.tsx';
import {AtlasView} from './components/AtlasView.tsx';
import {CapsulesView} from './components/CapsulesView.tsx';
import {AcademyView} from './components/AcademyView.tsx';
import {AiAssistantView} from './components/AiAssistantView.tsx';
import {SocialView} from './components/SocialView.tsx';
import {ChatView} from './components/ChatView.tsx';
import {PassportView} from './components/PassportView.tsx';
import {ContributeView} from './components/ContributeView.tsx';
import {WorldView} from './components/WorldView.tsx';
import {ProfileView} from './components/ProfileView.tsx';
import {StudioView} from './components/StudioView.tsx';
import {OfflineBanner} from './components/PWAInstallButton.tsx';

export default function App() {
  const [section, setSection] = useState<AppSection>('home');
  const [exploreModule, setExploreModule] = useState<string>('all');
  const [selectedArticle, setSelectedArticle] = useState<CulturalArticle | null>(null);
  const [chatPeerId, setChatPeerId] = useState<number | null>(null);

  const [lang, setLang] = useState<LangCode>(() => {
    try {
      const saved = localStorage.getItem('wuna_lang');
      if (saved === 'id' || saved === 'en' || saved === 'muna') return saved;
    } catch {
      // ignore storage errors
    }
    return 'id';
  });

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('wuna_theme') === 'dark';
    } catch {
      return false;
    }
  });
  const [reduceMotion, setReduceMotion] = useState<boolean>(() => {
    try {
      return localStorage.getItem('wuna_reduce_motion') === '1';
    } catch {
      return false;
    }
  });

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [counts, setCounts] = useState({articles: 0, dictionary: 0, locations: 0, artifacts: 0, lessons: 0});
  const [featured, setFeatured] = useState<CulturalArticle[]>([]);
  const [loadingOverview, setLoadingOverview] = useState(true);

  const copy = UI_COPY[lang];

  const MOBILE_TABS: Array<{key: AppSection; icon: WunaIconName; label: string}> = [
    {key: 'home', icon: 'home', label: copy.navHome},
    {key: 'explore', icon: 'search', label: copy.navExplore},
    {key: 'ai', icon: 'ai', label: 'AI'},
    {key: 'academy', icon: 'academy', label: 'Gim'},
    {key: 'profile', icon: 'profile', label: copy.navProfile},
  ];

  const QUICK_MENU_LINKS: Array<{key: AppSection; icon: WunaIconName; label: string}> = [
    {key: 'museum', icon: 'museum', label: copy.navMuseum},
    {key: 'music', icon: 'music', label: copy.navMusic},
    {key: 'social', icon: 'social', label: copy.navSocial},
    {key: 'chat', icon: 'chat', label: copy.navChat},
    {key: 'dictionary', icon: 'dictionary', label: copy.navDictionary},
    {key: 'atlas', icon: 'atlas', label: copy.navAtlas},
    {key: 'academy', icon: 'academy', label: copy.navAcademy},
    {key: 'capsules', icon: 'archive', label: copy.navCapsules},
    {key: 'passport', icon: 'passport', label: copy.navPassport},
    {key: 'contribute', icon: 'upload', label: copy.navContribute},
    {key: 'world', icon: 'world', label: copy.navWorld},
  ];

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((cur) => (cur === msg ? null : cur));
    }, 3400);
  };

  useEffect(() => {
    try {
      localStorage.setItem('wuna_lang', lang);
    } catch {
      // ignore storage errors
    }
    document.documentElement.lang = lang === 'en' ? 'en' : 'id';
  }, [lang]);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem('wuna_theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

  useEffect(() => {
    const root = document.documentElement;
    if (reduceMotion) root.classList.add('reduce-motion');
    else root.classList.remove('reduce-motion');
    try {
      localStorage.setItem('wuna_reduce_motion', reduceMotion ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }, [reduceMotion]);

  useEffect(() => {
    fetch('/api/overview')
      .then((r) => r.json())
      .then((d) => {
        if (d.counts) setCounts(d.counts);
        if (d.featured) setFeatured(d.featured);
      })
      .catch(() => {})
      .finally(() => setLoadingOverview(false));
  }, []);

  useEffect(() => {
    return onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setProfile(null);
        setAuthReady(true);
        return;
      }
      try {
        const res = await authFetch('/api/social/me');
        if (res.ok) {
          const data = await res.json();
          setProfile(data.profile);
        }
      } catch {
        setProfile(null);
      } finally {
        setAuthReady(true);
      }
    });
  }, []);

  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
      notify(lang === 'en' ? 'Signed in to WUNA.' : 'Berhasil masuk ke ekosistem WUNA.');
    } catch {
      notify(lang === 'en' ? 'Sign in cancelled or failed.' : 'Proses masuk dibatalkan atau gagal.');
    }
  };

  const navigate = (next: AppSection, moduleKey?: string) => {
    setSection(next);
    if (moduleKey) setExploreModule(moduleKey);
    if (next !== 'explore') setSelectedArticle(null);
    setMenuOpen(false);
    window.scrollTo({top: 0, behavior: reduceMotion ? 'auto' : 'smooth'});
  };

  const openArticle = (article: CulturalArticle) => {
    setSelectedArticle(article);
    setSection('explore');
    window.scrollTo({top: 0, behavior: reduceMotion ? 'auto' : 'smooth'});
  };

  const isStudioRole =
    profile && ['super_admin', 'content_admin', 'cultural_editor', 'moderator'].includes(profile.role);

  const usesCustomCardShell = section === 'home' || section === 'explore' || section === 'museum' || section === 'ai';
  const hideMobileDock = section === 'social' || section === 'chat' || section === 'ai' || section === 'studio';

  return (
    <MotionConfig reducedMotion={reduceMotion ? 'always' : 'user'}>
      <div className="relative min-h-screen flex flex-col text-[#1E1916] dark:text-[#FFF6EB] transition-colors duration-300">
        {/* Rich animated Muna island-heritage background */}
        <div className="wuna-ambient-bg" aria-hidden="true">
          <div className="wuna-bheta-pattern" />
          <div className="wuna-blob wuna-blob-green" />
          <div className="wuna-blob wuna-blob-amber" />
          <div className="wuna-blob wuna-blob-cocoa" />
          <div className="wuna-blob wuna-blob-sky" />

          {/* Twinkling sunlit dust / stars */}
          <span className="wuna-sparkle w-2 h-2 top-[16%] left-[18%]" style={{animationDelay: '0s'}} />
          <span className="wuna-sparkle w-1.5 h-1.5 top-[28%] right-[22%]" style={{animationDelay: '1.2s'}} />
          <span className="wuna-sparkle w-2.5 h-2.5 top-[60%] left-[32%]" style={{animationDelay: '2.4s'}} />
          <span className="wuna-sparkle w-2 h-2 top-[44%] right-[12%]" style={{animationDelay: '3.1s'}} />
          <span className="wuna-sparkle w-1.5 h-1.5 bottom-[28%] left-[72%]" style={{animationDelay: '1.8s'}} />

          {/* Floating Kaghati leaf kite motif */}
          <svg className="wuna-float-motif w-24 h-28 top-20 right-[6%]" viewBox="0 0 80 96" fill="none">
            <path d="M40 6L70 34L40 68L10 34L40 6Z" fill="#FFF4D6" fillOpacity="0.45" stroke="#FFFFFF" strokeWidth="3.5" />
            <path d="M40 6v62M10 34c18 10 42 10 60 0" stroke="#FFFFFF" strokeWidth="2.5" />
            <path d="M40 68c-4 8 8 12 4 22" stroke="#FFF4D6" strokeWidth="3" strokeLinecap="round" />
          </svg>

          {/* Floating Liang Kabori cave arch & wave motif */}
          <svg
            className="wuna-float-motif w-24 h-24 top-[38%] left-[4%]"
            style={{animationDelay: '-6s'}}
            viewBox="0 0 80 80"
            fill="none"
          >
            <path d="M12 54C18 22 62 22 68 54" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" />
            <circle cx="40" cy="24" r="6" fill="#FFE6A3" />
            <path d="M22 64C32 58 48 58 58 64" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" />
          </svg>

          {/* Floating double bheta diamond */}
          <svg
            className="wuna-float-motif w-20 h-20 bottom-[22%] right-[16%]"
            style={{animationDelay: '-11s'}}
            viewBox="0 0 80 80"
            fill="none"
          >
            <path d="M40 8L70 40L40 72L10 40L40 8Z" stroke="#FFFFFF" strokeWidth="3.5" />
            <path d="M40 22L56 40L40 58L24 40L40 22Z" fill="#FFF4D6" fillOpacity="0.5" />
          </svg>

          {/* Undulating karst hill / coastal sea wave silhouette at horizon bottom */}
          <svg className="wuna-wave-layer" viewBox="0 0 1440 180" preserveAspectRatio="none">
            <path
              d="M0 96C180 42 360 140 560 92C780 40 960 138 1180 84C1310 52 1380 68 1440 82V180H0Z"
              fill="rgba(255,255,255,0.16)"
            />
            <path
              d="M0 124C220 76 420 158 680 112C920 70 1140 150 1440 108V180H0Z"
              fill="rgba(66,165,216,0.18)"
            />
          </svg>
        </div>

        {/* Clean Single-Row Floating Liquid Glass Top Bar */}
        <header className="sticky top-0 z-40 px-3 sm:px-6 pt-2.5 sm:pt-3.5">
          <div className="max-w-7xl mx-auto h-14 px-4 sm:px-6 rounded-full liquid-glass flex items-center justify-between gap-4">
            <motion.button
              whileHover={{scale: 1.04}}
              whileTap={{scale: 0.96}}
              onClick={() => navigate('home')}
              className="flex items-center gap-2.5 text-xl font-display font-bold tracking-tight text-[#1E1916] dark:text-[#FFF6EB] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <WunaBrandMark className="w-9 h-9 drop-shadow-sm" />
              WUNA
            </motion.button>

            <nav className="hidden md:flex items-center gap-1 text-sm font-bold text-[#6E625A] dark:text-[#D5BEAD]">
              {[
                {key: 'home' as AppSection, label: copy.navHome},
                {key: 'explore' as AppSection, label: copy.navExplore},
                {key: 'museum' as AppSection, label: copy.navMuseum},
                {key: 'music' as AppSection, label: copy.navMusic},
                {key: 'academy' as AppSection, label: lang === 'en' ? 'Games' : 'Gim'},
                {key: 'social' as AppSection, label: copy.navSocial},
                {key: 'ai' as AppSection, label: copy.navAi},
              ].map((item) => {
                const active = section === item.key;
                return (
                  <button
                    key={item.key}
                    onClick={() => navigate(item.key)}
                    className={`relative px-3.5 py-1.5 rounded-full whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      active ? 'text-white' : 'hover:text-[#1E1916] dark:hover:text-white'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="desktopNavPill"
                        className="absolute inset-0 rounded-full bg-[#7B4F3E] dark:bg-[#5FA052] shadow-sm"
                        transition={{type: 'spring', stiffness: 420, damping: 32}}
                      />
                    )}
                    <span className="relative z-10">{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="flex items-center gap-2 shrink-0">
              {profile ? (
                <motion.button
                  whileHover={{scale: 1.04}}
                  whileTap={{scale: 0.95}}
                  onClick={() => navigate('profile')}
                  className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#3E241B] dark:bg-[#5FA052] text-white text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer min-h-[38px] shadow-md"
                >
                  {profile.avatarUrl ? (
                    <img
                      src={profile.avatarUrl}
                      alt={profile.displayName}
                      className="w-6 h-6 rounded-full object-cover border border-white/50"
                    />
                  ) : null}
                  <span>{profile.displayName.split(' ')[0]}</span>
                </motion.button>
              ) : (
                <motion.button
                  whileHover={{scale: 1.04}}
                  whileTap={{scale: 0.95}}
                  onClick={handleSignIn}
                  disabled={!authReady}
                  className="px-4 py-2 rounded-full bg-[#3E241B] dark:bg-[#5FA052] text-white text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer min-h-[38px] shadow-md"
                >
                  {copy.signIn}
                </motion.button>
              )}
              <motion.button
                whileTap={{scale: 0.9}}
                onClick={() => setMenuOpen(true)}
                className="md:hidden p-2 rounded-full bg-white/70 dark:bg-white/10 hover:bg-white cursor-pointer min-w-[38px] min-h-[38px] flex items-center justify-center"
                aria-label="Menu fitur lainnya"
              >
                <Menu className="w-5 h-5" />
              </motion.button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main
          className={`relative z-10 flex-1 w-full max-w-7xl mx-auto px-3 sm:px-6 pt-4 sm:pt-6 ${
            hideMobileDock ? 'pb-8' : 'pb-28 md:pb-12'
          }`}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={`${section}-${selectedArticle?.id || 'list'}`}
              initial={{opacity: 0, y: 18, scale: 0.985}}
              animate={{opacity: 1, y: 0, scale: 1}}
              exit={{opacity: 0, y: -12, scale: 0.99}}
              transition={{type: 'spring', stiffness: 320, damping: 28, mass: 0.85}}
              className={usesCustomCardShell ? '' : 'liquid-glass-strong rounded-[34px] p-5 sm:p-8'}
            >
              {section === 'home' && (
                <HomeView
                  lang={lang}
                  counts={counts}
                  featured={featured}
                  loading={loadingOverview}
                  onNavigate={navigate}
                  onOpenArticle={openArticle}
                />
              )}
              {section === 'explore' && (
                <ExploreView
                  lang={lang}
                  initialModule={exploreModule}
                  selectedArticle={selectedArticle}
                  onSelectArticle={setSelectedArticle}
                  isAuthenticated={!!profile}
                  onNotify={notify}
                  onRequireAuth={handleSignIn}
                />
              )}
              {section === 'dictionary' && (
                <DictionaryView
                  isAuthenticated={!!profile}
                  onRequireAuth={handleSignIn}
                  onNotify={notify}
                />
              )}
              {section === 'museum' && (
                <div className="rounded-[34px] p-4 sm:p-6 bg-[#FFFDF8]/92 dark:bg-[#261914]/92 border border-white/75 dark:border-white/10 shadow-xl">
                  <MuseumView
                    isAuthenticated={!!profile}
                    onRequireAuth={handleSignIn}
                    onNotify={notify}
                  />
                </div>
              )}
              {section === 'music' && <MusicView lang={lang} />}
              {section === 'atlas' && (
                <AtlasView
                  isAuthenticated={!!profile}
                  onRequireAuth={handleSignIn}
                  onNotify={notify}
                />
              )}
              {section === 'capsules' && <CapsulesView />}
              {section === 'academy' && (
                <AcademyView
                  lang={lang}
                  isAuthenticated={!!profile}
                  onRequireAuth={handleSignIn}
                  onNotify={notify}
                />
              )}
              {section === 'ai' && <AiAssistantView lang={lang} onBack={() => navigate('home')} />}
              {section === 'social' && (
                <SocialView
                  profile={profile}
                  onRequireAuth={handleSignIn}
                  onNotify={notify}
                  onStartChat={(peerId) => {
                    setChatPeerId(peerId);
                    navigate('chat');
                  }}
                />
              )}
              {section === 'chat' && (
                <ChatView
                  profile={profile}
                  initialPeerId={chatPeerId}
                  onRequireAuth={handleSignIn}
                  onNotify={notify}
                />
              )}
              {section === 'passport' && (
                <PassportView profile={profile} onRequireAuth={handleSignIn} onNotify={notify} />
              )}
              {section === 'contribute' && (
                <ContributeView profile={profile} onRequireAuth={handleSignIn} onNotify={notify} />
              )}
              {section === 'world' && <WorldView lang={lang} onChangeLang={setLang} />}
              {section === 'profile' && (
                <ProfileView
                  profile={profile}
                  lang={lang}
                  onChangeLang={setLang}
                  darkMode={darkMode}
                  onToggleDark={() => setDarkMode((d) => !d)}
                  reduceMotion={reduceMotion}
                  onToggleReduceMotion={() => setReduceMotion((r) => !r)}
                  onRequireAuth={handleSignIn}
                  onProfileUpdated={(p) => setProfile(p)}
                  onNotify={notify}
                  isStudioRole={!!isStudioRole}
                  onOpenStudio={() => navigate('studio')}
                />
              )}
              {section === 'studio' && <StudioView profile={profile} onNotify={notify} />}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Quiet Floating Footer (Desktop) with Developer Credit: Ivander */}
        <footer className="relative z-10 hidden md:block px-6 pb-6">
          <div className="max-w-7xl mx-auto px-6 py-3.5 rounded-full liquid-glass-chip flex items-center justify-between gap-4 text-xs font-bold text-[#5A4D45] dark:text-[#D5BEAD]">
            <div>
              <span className="font-display text-sm text-[#1E1916] dark:text-[#FFF6EB]">WUNA</span>
              <span aria-hidden="true"> · </span>
              <span>{copy.footerTagline}</span>
              <span aria-hidden="true"> · </span>
              <span className="text-[#5FA052] dark:text-[#98DF88] font-extrabold">{copy.footerDevCredit}</span>
            </div>
            <div className="flex flex-wrap gap-5">
              <button onClick={() => navigate('dictionary')} className="hover:text-[#1E1916] dark:hover:text-white cursor-pointer">{copy.navDictionary}</button>
              <button onClick={() => navigate('music')} className="hover:text-[#1E1916] dark:hover:text-white cursor-pointer">{copy.navMusic}</button>
              <button onClick={() => navigate('atlas')} className="hover:text-[#1E1916] dark:hover:text-white cursor-pointer">{copy.navAtlas}</button>
              <button onClick={() => navigate('academy')} className="hover:text-[#1E1916] dark:hover:text-white cursor-pointer">{copy.navAcademy}</button>
              <button onClick={() => navigate('profile')} className="hover:text-[#1E1916] dark:hover:text-white cursor-pointer">{copy.navProfile}</button>
            </div>
          </div>
        </footer>

        {/* Mobile Floating Liquid Glass Bottom Dock */}
        <AnimatePresence>
          {!hideMobileDock && (
            <motion.nav
              initial={{y: 90, opacity: 0}}
              animate={{y: 0, opacity: 1}}
              exit={{y: 90, opacity: 0}}
              transition={{type: 'spring', stiffness: 360, damping: 30}}
              aria-label="Navigasi utama ponsel"
              className="md:hidden fixed bottom-3 left-3 right-3 z-40 h-16 px-2 rounded-[28px] liquid-glass-strong grid grid-cols-5 items-center"
            >
              {MOBILE_TABS.map((t) => {
                const active = section === t.key;
                return (
                  <motion.button
                    key={t.key}
                    whileTap={{scale: 0.88}}
                    onClick={() => navigate(t.key)}
                    className={`relative flex flex-col items-center justify-center h-12 rounded-2xl cursor-pointer transition-colors ${
                      active
                        ? 'text-[#1E1916] dark:text-[#FFF6EB]'
                        : 'text-[#8C8178] dark:text-[#C5AE9B]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="mobileNavIndicator"
                        className="absolute inset-x-1.5 inset-y-0.5 rounded-2xl bg-[#5FA052]/20 dark:bg-white/14"
                        transition={{type: 'spring', stiffness: 450, damping: 30}}
                      />
                    )}
                    <WunaIcon name={t.icon} active={active} className="w-5 h-5 relative z-10" />
                    <span className={`text-[10px] mt-0.5 whitespace-nowrap relative z-10 ${active ? 'font-extrabold' : 'font-semibold'}`}>
                      {t.label}
                    </span>
                  </motion.button>
                );
              })}
            </motion.nav>
          )}
        </AnimatePresence>

        {/* Mobile Quick Features Drawer */}
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={{opacity: 0}}
              animate={{opacity: 1}}
              exit={{opacity: 0}}
              className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm md:hidden flex items-end p-2"
              onClick={() => setMenuOpen(false)}
            >
              <motion.div
                initial={{y: '100%'}}
                animate={{y: 0}}
                exit={{y: '100%'}}
                transition={{type: 'spring', stiffness: 320, damping: 30}}
                className="w-full rounded-[34px] liquid-glass-strong p-6 safe-pb space-y-4 max-h-[82vh] overflow-y-auto"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between">
                  <span className="font-display text-xl font-bold">{copy.menuTitle}</span>
                  <button
                    onClick={() => setMenuOpen(false)}
                    className="p-2 rounded-full bg-black/5 dark:bg-white/10 cursor-pointer min-w-[40px] min-h-[40px] flex items-center justify-center"
                    aria-label="Tutup menu"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2.5 text-sm font-bold">
                  {QUICK_MENU_LINKS.map((link) => (
                    <motion.button
                      key={link.key}
                      whileTap={{scale: 0.95}}
                      onClick={() => navigate(link.key)}
                      className="flex items-center gap-2.5 p-3.5 rounded-2xl bg-white/85 dark:bg-white/10 text-left cursor-pointer min-h-[48px] shadow-sm"
                    >
                      <WunaIcon name={link.icon} active className="w-5 h-5 text-[#5FA052]" />
                      <span className="truncate">{link.label}</span>
                    </motion.button>
                  ))}
                  {isStudioRole && (
                    <motion.button
                      whileTap={{scale: 0.95}}
                      onClick={() => navigate('studio')}
                      className="p-3.5 rounded-2xl bg-[#3E241B] text-white text-left cursor-pointer min-h-[48px] shadow-md col-span-2"
                    >
                      {copy.studio}
                    </motion.button>
                  )}
                </div>
                <p className="text-[11px] font-bold text-center text-[#6E625A] dark:text-[#D5BEAD] pt-1">
                  {copy.footerDevCredit}
                </p>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Feedback Toast */}
        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{opacity: 0, y: 20, scale: 0.92}}
              animate={{opacity: 1, y: 0, scale: 1}}
              exit={{opacity: 0, y: 10, scale: 0.94}}
              transition={{type: 'spring', stiffness: 420, damping: 28}}
              className="fixed bottom-6 right-4 z-50 max-w-sm rounded-full bg-[#3E241B] text-white px-5 py-3 text-xs font-extrabold shadow-2xl border border-white/20"
              role="status"
            >
              {toast}
            </motion.div>
          )}
        </AnimatePresence>

        <OfflineBanner />
      </div>
    </MotionConfig>
  );
}
