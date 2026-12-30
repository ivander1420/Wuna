import React, {useCallback, useEffect, useRef, useState} from 'react';
import {AnimatePresence, motion} from 'framer-motion';
import {
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  Gamepad2,
  Play,
  RotateCcw,
  Square,
  Volume2,
} from 'lucide-react';
import {type LangCode, UI_COPY} from '../lib/i18n.ts';
import {FALLBACK_IMAGES, type LearningLesson} from '../types/wuna.ts';
import {authFetch} from '../lib/firebase.ts';
import {type GameStats, loadGameStats, markStoryCompleted} from '../lib/gameStats.ts';
import {GameCoverArt, type GameKey} from './GameArtwork.tsx';
import {
  BhetaPatternGame,
  KabutoCatchGame,
  KaghatiFlightGame,
  MemoryMatchGame,
  VisualGuessGame,
  WordScrambleGame,
} from './CulturalGames.tsx';

interface AcademyViewProps {
  lang?: LangCode;
  isAuthenticated: boolean;
  onRequireAuth: () => void;
  onNotify: (msg: string) => void;
}

interface StoryNode {
  id: string;
  chapter: string;
  sentences: string[];
  choices?: Array<{label: string; nextId: string}>;
  endingBadge?: string;
}

interface InteractiveStory {
  id: string;
  title: string;
  category: string;
  source: string;
  image: string;
  summary: string;
  nodes: Record<string, StoryNode>;
}

const STORIES: InteractiveStory[] = [
  {
    id: 'misteri-liang-kabori',
    title: 'Misteri Jejak Gua Liang Kabori',
    category: 'Misteri & Edukasi · 2 Bab',
    source: 'Terinspirasi dokumentasi konservasi Gua Liang Kabori, Kabupaten Muna',
    image: FALLBACK_IMAGES.cave,
    summary: 'Bantu menjaga lukisan cadas purba berwarna oker dan pahami makna perahu layar di dinding karst.',
    nodes: {
      start: {
        id: 'start',
        chapter: 'Bab 1 · Cahaya Pagi di Pintu Gua',
        sentences: [
          'Pada suatu pagi berkabut di perbukitan karst Muna, angin membawa wangi daun jati basah menuju mulut Gua Liang Kabori.',
          'Kamu bersama Kakek La Rudi melihat deretan gambar berwarna merah kecokelatan di dinding batu yang tinggi.',
          'Ada gambar perahu bercadik, cap tangan, dan bayangan manusia menari yang seolah berbisik dari masa silam.',
        ],
        choices: [
          {label: 'Amati gambar perahu bercadik dari jarak aman', nextId: 'boat'},
          {label: 'Coba menyentuh cap tangan merah agar lebih jelas', nextId: 'touch'},
        ],
      },
      touch: {
        id: 'touch',
        chapter: 'Bab 2 · Teguran Lembut Kakek',
        sentences: [
          'Kakek segera menahan tanganmu sambil tersenyum bijak.',
          'Minyak alami dari jari manusia bisa memudarkan pigmen oker yang telah bertahan ribuan tahun di dinding gua ini.',
          'Kamu mengangguk mengerti dan mundur selangkah untuk mencatat keindahan itu di buku sketsa saja.',
        ],
        choices: [{label: 'Lanjut amati lukisan perahu bercadik', nextId: 'boat'}],
      },
      boat: {
        id: 'boat',
        chapter: 'Bab 2 · Rahasia Pelaut Purba',
        sentences: [
          'Dari balik senter kecil yang tidak diarahkan terlalu lama, terlihat jelas lengkungan perahu panjang dengan beberapa figur pendayung.',
          'Kakek bercerita bahwa masyarakat Muna sejak dahulu akrab dengan laut, arah angin, dan semangat bekerja bersama.',
          'Tiba-tiba di sudut lantai gua, kamu melihat dua pengunjung hendak memotret dengan lampu kilat yang sangat terang.',
        ],
        choices: [
          {label: 'Ingatkan dengan sopan agar mematikan lampu kilat', nextId: 'win'},
          {label: 'Ajak mereka melihat gambar kuda sambil bercerita', nextId: 'win'},
        ],
      },
      win: {
        id: 'win',
        chapter: 'Akhir Kisah · Penjaga Liang Kabori',
        sentences: [
          'Para pengunjung tersenyum, berterima kasih, lalu mematikan lampu kilat kamera mereka.',
          'Kakek menepuk bahumu bangga: menjaga situs warisan leluhur dimulai dari hal kecil yang penuh hormat.',
          'Angin gua berembus lembut, seolah menyimpan kisah Liang Kabori tetap utuh untuk generasi masa depan.',
        ],
        endingBadge: 'Penjaga Cadas Liang Kabori',
      },
    },
  },
  {
    id: 'wa-ode-kamomoose',
    title: 'Kisah Wa Ode Kamomoose & La Ode Wuna',
    category: 'Tradisi Lisan · 2 Bab',
    source: 'Tradisi lisan masyarakat Muna (dirangkum dari dokumentasi bahasamuna.org)',
    image: FALLBACK_IMAGES.coast,
    summary: 'Dongeng klasik yang diwariskan turun-temurun tentang keteguhan hati, kebijaksanaan, dan ikatan keluarga.',
    nodes: {
      start: {
        id: 'start',
        chapter: 'Bab 1 · Senja di Kampung Lama',
        sentences: [
          'Dahulu kala, di sebuah kampung tenang yang dikelilingi pohon-pohon tua di Pulau Muna, hiduplah cerita yang kerap didongengkan para tetua saat senja tiba.',
          'Kisah Wa Ode Kamomoose dan La Ode Wuna selalu mengingatkan anak-anak agar menjaga janji dan menghormati orang tua.',
          'Ketika malam mulai turun, seorang anak bertanya: mengapa tokoh dalam dongeng selalu diuji dengan perjalanan jauh?',
        ],
        choices: [
          {label: 'Dengarkan kelanjutan tentang keteguhan hati', nextId: 'journey'},
          {label: 'Cari tahu pesan moral di balik cerita lisan', nextId: 'moral'},
        ],
      },
      journey: {
        id: 'journey',
        chapter: 'Bab 2 · Ujian di Tengah Perjalanan',
        sentences: [
          'Sang nenek menuturkan bahwa perjalanan jauh melambangkan kesabaran dan keberanian menghadapi perubahan hidup.',
          'Di setiap persimpangan, tutur kata yang halus dan saling tolong menjadi lentera paling terang.',
          'Begitulah tradisi lisan bekerja: bukan hanya menghibur sebelum tidur, tetapi menanamkan tata krama masyarakat Muna.',
        ],
        choices: [{label: 'Simak penutup dongeng', nextId: 'moral'}],
      },
      moral: {
        id: 'moral',
        chapter: 'Akhir Kisah · Api Unggun & Ingatan',
        sentences: [
          'Cerita rakyat berbeda dengan catatan sejarah resmi, karena versinya dapat beragam dari satu desa ke desa lain.',
          'Namun keduanya sama berharganya: catatan sejarah menjaga jejak waktu, sedangkan dongeng menjaga kehangatan nilai dan bahasa Muna.',
          'Malam itu, kisah Wa Ode Kamomoose dan La Ode Wuna kembali hidup dalam ingatan pendengar mudanya.',
        ],
        endingBadge: 'Pendengar Setia Dongeng Muna',
      },
    },
  },
];

interface GameCatalogItem {
  id: GameKey;
  title: string;
  desc: string;
  genre: string;
  statText: (stats: GameStats) => string;
}

const GAME_CATALOG: GameCatalogItem[] = [
  {
    id: 'kaghati',
    title: 'Terbangkan Kaghati',
    desc: 'Kendalikan layang-layang daun tradisional melewati tebing karst dan kumpulkan bintang emas.',
    genre: 'Arcade',
    statText: (s) => (s.kaghatiBest > 0 ? `Rekor ${s.kaghatiBest}` : 'Belum ada rekor'),
  },
  {
    id: 'catch',
    title: 'Tangkap Kuliner Muna',
    desc: 'Geser keranjang untuk menangkap Kabuto, Kambuse, Lapa-lapa, Kasoami & Katumbu.',
    genre: 'Refleks',
    statText: (s) => (s.catchBest > 0 ? `Rekor ${s.catchBest}` : 'Belum ada rekor'),
  },
  {
    id: 'pattern',
    title: 'Pola Tenun Bheta',
    desc: 'Ikuti urutan kilau wajik tenun dan nada pentatoniknya tanpa salah langkah.',
    genre: 'Memori',
    statText: (s) => (s.bhetaBest > 0 ? `Level ${s.bhetaBest}` : 'Belum ada rekor'),
  },
  {
    id: 'scramble',
    title: 'Susun Kata Muna',
    desc: 'Rangkai kepingan huruf kayu menjadi kosakata asli dan tempat ikonik Muna.',
    genre: 'Bahasa',
    statText: (s) => (s.scrambleBest > 0 ? `Terbaik ${s.scrambleBest}/8` : '8 kata'),
  },
  {
    id: 'memory',
    title: 'Cocokkan Kartu',
    desc: 'Balik kartu bermotif bheta untuk memasangkan kosakata Muna dengan artinya.',
    genre: 'Kartu',
    statText: (s) => (s.memoryBestMoves > 0 ? `Terbaik ${s.memoryBestMoves} langkah` : '6 pasangan'),
  },
  {
    id: 'visual',
    title: 'Tebak Gambar Budaya',
    desc: 'Kenali ilustrasi situs sejarah, tenun, kuliner, dan tarian tradisional Muna.',
    genre: 'Visual',
    statText: (s) => (s.visualBest > 0 ? `Rekor ${s.visualBest}/100` : '5 ilustrasi'),
  },
];

export const AcademyView: React.FC<AcademyViewProps> = ({
  lang = 'id',
  isAuthenticated,
  onRequireAuth,
  onNotify,
}) => {
  const copy = UI_COPY[lang];
  const [mode, setMode] = useState<'games' | 'story' | 'quiz'>('games');
  const [activeGame, setActiveGame] = useState<GameKey | null>(null);
  const [stats, setStats] = useState<GameStats>(() => loadGameStats());

  // Story & storytelling TTS state
  const [activeStory, setActiveStory] = useState<InteractiveStory | null>(null);
  const [nodeId, setNodeId] = useState<string>('start');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [activeSentenceIdx, setActiveSentenceIdx] = useState<number>(-1);
  const [storyImgFailed, setStoryImgFailed] = useState<Record<string, boolean>>({});
  const speakingCancelRef = useRef(false);
  const speechTimerRef = useRef<number | null>(null);

  // Quiz / Lessons DB state
  const [lessons, setLessons] = useState<LearningLesson[]>([]);
  const [progress, setProgress] = useState<Record<number, {completed: boolean; score: number}>>({});
  const [activeLesson, setActiveLesson] = useState<LearningLesson | null>(null);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{correct: boolean; explanation: string} | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submittingQuiz, setSubmittingQuiz] = useState(false);

  const refreshStats = useCallback(() => {
    setStats(loadGameStats());
  }, []);

  const stopSpeech = useCallback(() => {
    speakingCancelRef.current = true;
    if (speechTimerRef.current !== null) {
      window.clearTimeout(speechTimerRef.current);
      speechTimerRef.current = null;
    }
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // ignore speech synthesis cancellation errors
    }
    setIsSpeaking(false);
    setActiveSentenceIdx(-1);
  }, []);

  useEffect(() => {
    return () => stopSpeech();
  }, [stopSpeech]);

  const readStoryAloud = (sentences: string[]) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      onNotify('Perangkat ini belum mendukung fitur pembaca suara.');
      return;
    }
    stopSpeech();
    speakingCancelRef.current = false;
    setIsSpeaking(true);

    const speakStep = (idx: number) => {
      if (speakingCancelRef.current || idx >= sentences.length) {
        setIsSpeaking(false);
        setActiveSentenceIdx(-1);
        return;
      }
      setActiveSentenceIdx(idx);
      const utter = new SpeechSynthesisUtterance(sentences[idx]);
      utter.lang = 'id-ID';
      utter.rate = 0.88;
      utter.pitch = 1.06;
      utter.onend = () => {
        if (!speakingCancelRef.current) {
          speechTimerRef.current = window.setTimeout(() => speakStep(idx + 1), 260);
        }
      };
      utter.onerror = () => {
        setIsSpeaking(false);
        setActiveSentenceIdx(-1);
      };
      try {
        window.speechSynthesis.speak(utter);
      } catch {
        setIsSpeaking(false);
        setActiveSentenceIdx(-1);
      }
    };
    speakStep(0);
  };

  const loadLessons = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await (isAuthenticated ? authFetch('/api/academy') : fetch('/api/academy'));
      if (!res.ok) throw new Error('Gagal memuat daftar kuis.');
      const data = await res.json();
      setLessons(Array.isArray(data.lessons) ? data.lessons : []);
      const map: Record<number, {completed: boolean; score: number}> = {};
      for (const p of data.progress || []) {
        map[p.lessonId] = {completed: Boolean(p.completed), score: Number(p.score) || 0};
      }
      setProgress(map);
    } catch {
      setLoadError('Tidak dapat memuat kelas kuis saat ini. Periksa koneksi lalu coba lagi.');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    void loadLessons();
  }, [loadLessons]);

  const completedLessons = Object.values(progress).filter((p) => p.completed).length;
  const pct = lessons.length ? Math.round((completedLessons / lessons.length) * 100) : 0;

  const gamesWithRecords = [
    stats.kaghatiBest > 0,
    stats.catchBest > 0,
    stats.bhetaBest > 0,
    stats.scrambleBest > 0,
    stats.memoryBestMoves > 0,
    stats.visualBest > 0,
  ].filter(Boolean).length;

  const submitAnswer = async () => {
    if (!activeLesson || selectedOption === null || submittingQuiz) return;
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }
    setSubmittingQuiz(true);
    try {
      const res = await authFetch('/api/academy/submit', {
        method: 'POST',
        body: JSON.stringify({lessonId: activeLesson.id, answerIndex: selectedOption}),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || 'Gagal menyimpan jawaban.');
        return;
      }
      setFeedback({correct: Boolean(data.correct), explanation: String(data.explanation || '')});
      if (data.correct) {
        setProgress((prev) => ({...prev, [activeLesson.id]: {completed: true, score: 100}}));
        onNotify('Jawaban benar! Pencapaian tercatat di WUNA Passport.');
      }
    } catch {
      onNotify('Terjadi gangguan jaringan saat memeriksa jawaban.');
    } finally {
      setSubmittingQuiz(false);
    }
  };

  // Active single mini-game arena
  if (activeGame) {
    return (
      <motion.div
        initial={{opacity: 0, y: 10}}
        animate={{opacity: 1, y: 0}}
        transition={{duration: 0.2}}
        className="space-y-4 pb-16 max-w-3xl mx-auto"
      >
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              refreshStats();
              setActiveGame(null);
            }}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold px-4 py-2.5 rounded-xl liquid-glass-chip text-[#1E1916] dark:text-[#FFF6EB] cursor-pointer hover:scale-[1.02] transition whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali ke Arena Gim
          </button>
        </div>

        {activeGame === 'kaghati' && (
          <KaghatiFlightGame onScoreMsg={onNotify} onStatsChange={refreshStats} />
        )}
        {activeGame === 'catch' && (
          <KabutoCatchGame onScoreMsg={onNotify} onStatsChange={refreshStats} />
        )}
        {activeGame === 'pattern' && (
          <BhetaPatternGame onScoreMsg={onNotify} onStatsChange={refreshStats} />
        )}
        {activeGame === 'scramble' && (
          <WordScrambleGame onScoreMsg={onNotify} onStatsChange={refreshStats} />
        )}
        {activeGame === 'memory' && (
          <MemoryMatchGame onNotify={onNotify} onStatsChange={refreshStats} />
        )}
        {activeGame === 'visual' && (
          <VisualGuessGame onScoreMsg={onNotify} onStatsChange={refreshStats} />
        )}
      </motion.div>
    );
  }

  // Active interactive story reader
  if (activeStory) {
    const node = activeStory.nodes[nodeId] || activeStory.nodes.start;
    const isEnding = Boolean(node.endingBadge);
    return (
      <motion.div
        initial={{opacity: 0, y: 10}}
        animate={{opacity: 1, y: 0}}
        transition={{duration: 0.2}}
        className="space-y-4 pb-16 max-w-3xl mx-auto"
      >
        <button
          type="button"
          onClick={() => {
            stopSpeech();
            setActiveStory(null);
            setNodeId('start');
          }}
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold px-4 py-2.5 rounded-xl liquid-glass-chip text-[#1E1916] dark:text-[#FFF6EB] cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Dongeng
        </button>

        <article className="rounded-[30px] overflow-hidden liquid-glass-strong shadow-xl">
          <div className="relative h-56 sm:h-64 overflow-hidden bg-[#3F261C]">
            {!storyImgFailed[activeStory.id] && (
              <img
                src={activeStory.image}
                alt={activeStory.title}
                referrerPolicy="no-referrer"
                onError={() => setStoryImgFailed((p) => ({...p, [activeStory.id]: true}))}
                className="w-full h-full object-cover"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#261710]/95 via-[#261710]/45 to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 text-white space-y-1">
              <div className="text-xs font-semibold text-white/85">{activeStory.category}</div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold leading-tight">
                {activeStory.title}
              </h1>
            </div>
          </div>

          <div className="p-5 sm:p-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-black/8 dark:border-white/10">
              <span className="text-xs font-bold text-[#7B4F3E] dark:text-[#E5BE71]">{node.chapter}</span>
              <button
                type="button"
                onClick={() => (isSpeaking ? stopSpeech() : readStoryAloud(node.sentences))}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold shadow-sm cursor-pointer transition whitespace-nowrap ${
                  isSpeaking
                    ? 'bg-rose-600 hover:bg-rose-700 text-white'
                    : 'bg-[#5FA052] hover:bg-[#528F46] text-white'
                }`}
              >
                {isSpeaking ? <Square className="w-3.5 h-3.5 fill-current" /> : <Volume2 className="w-4 h-4" />}
                {isSpeaking ? 'Hentikan Narasi' : 'Bacakan Dongeng'}
              </button>
            </div>

            <div className="space-y-3 text-[15px] sm:text-base leading-relaxed text-[#2C211C] dark:text-[#F8EBDC]">
              {node.sentences.map((s, idx) => (
                <p
                  key={idx}
                  className={`px-3.5 py-2.5 rounded-2xl transition-colors duration-200 ${
                    activeSentenceIdx === idx ? 'bg-[#5FA052]/18 text-[#1E1916] dark:text-white' : ''
                  }`}
                >
                  {s}
                </p>
              ))}
            </div>

            {node.choices && (
              <div className="pt-2 space-y-2.5">
                <div className="text-xs font-bold text-[#6E625A] dark:text-[#D5BEAD]">
                  Pilih langkah berikutnya:
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  {node.choices.map((ch) => (
                    <button
                      key={ch.label}
                      type="button"
                      onClick={() => {
                        stopSpeech();
                        const nextNode = activeStory.nodes[ch.nextId];
                        if (nextNode?.endingBadge) {
                          setStats(markStoryCompleted(activeStory.id));
                        }
                        setNodeId(ch.nextId);
                      }}
                      className="text-left px-4 py-3.5 rounded-2xl bg-[#7B4F3E] hover:bg-[#663F30] text-white text-sm font-bold shadow-sm cursor-pointer transition min-h-[48px]"
                    >
                      {ch.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {isEnding && (
              <div className="p-4 sm:p-5 rounded-2xl bg-[#5FA052]/15 border border-[#5FA052]/35 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Award className="w-7 h-7 text-[#3B7334] dark:text-[#98DF88] shrink-0" />
                  <div className="space-y-0.5">
                    <div className="font-display font-bold text-base">
                      Lencana: {node.endingBadge}
                    </div>
                    <div className="text-xs text-[#5E524A] dark:text-[#D5BEAD]">
                      Sumber: {activeStory.source}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    stopSpeech();
                    setNodeId('start');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white dark:bg-[#3A2720] text-[#1E1916] dark:text-[#FFF6EB] text-xs font-extrabold cursor-pointer shadow-sm"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Baca Ulang
                </button>
              </div>
            )}
          </div>
        </article>
      </motion.div>
    );
  }

  // Active Quiz Lesson View
  if (activeLesson) {
    return (
      <div className="space-y-5 pb-16 max-w-3xl mx-auto">
        <button
          type="button"
          onClick={() => {
            setActiveLesson(null);
            setSelectedOption(null);
            setFeedback(null);
          }}
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold px-4 py-2.5 rounded-xl liquid-glass-chip text-[#1E1916] dark:text-[#FFF6EB] cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Kuis
        </button>

        <article className="p-6 rounded-[30px] liquid-glass-strong space-y-3">
          <div className="text-xs font-bold text-[#7B4F3E] dark:text-[#E5BE71]">
            {activeLesson.moduleKey} · {activeLesson.level} · {activeLesson.durationMinutes} menit
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1E1916] dark:text-[#FFF6EB]">
            {activeLesson.title}
          </h1>
          <p className="text-sm sm:text-base leading-relaxed text-[#3E322B] dark:text-[#EDE0D4]">
            {activeLesson.content}
          </p>
        </article>

        <section className="p-6 rounded-[30px] liquid-glass space-y-4">
          <h2 className="font-display text-xl font-bold text-[#1E1916] dark:text-[#FFF6EB]">
            Uji Pemahaman
          </h2>
          <p className="text-sm font-semibold text-[#2C211C] dark:text-[#F8EBDC]">
            {activeLesson.quizQuestion}
          </p>
          <div className="space-y-2.5">
            {activeLesson.quizOptions.map((opt, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setSelectedOption(idx);
                  setFeedback(null);
                }}
                className={`w-full text-left px-4 py-3.5 rounded-2xl text-sm font-semibold border-2 transition cursor-pointer min-h-[48px] flex items-center gap-3 ${
                  selectedOption === idx
                    ? 'bg-[#5FA052] text-white border-[#3B7334] shadow-sm'
                    : 'bg-white/85 dark:bg-white/10 border-black/10 dark:border-white/15 hover:bg-white dark:hover:bg-white/16 text-[#1E1916] dark:text-[#FFF6EB]'
                }`}
              >
                <span className="w-7 h-7 rounded-lg bg-black/8 dark:bg-white/15 flex items-center justify-center text-xs font-mono-tabular shrink-0">
                  {String.fromCharCode(65 + idx)}
                </span>
                <span>{opt}</span>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={submitAnswer}
            disabled={selectedOption === null || submittingQuiz}
            className="px-6 py-3 rounded-2xl bg-[#7B4F3E] hover:bg-[#663F30] text-white font-bold text-sm cursor-pointer disabled:opacity-40 shadow-sm transition"
          >
            {submittingQuiz ? 'Memeriksa...' : 'Periksa Jawaban'}
          </button>

          {feedback && (
            <div
              className={`p-4 rounded-2xl text-sm border ${
                feedback.correct
                  ? 'bg-[#5FA052]/18 border-[#5FA052]/35 text-[#1F3A1A] dark:text-[#DCF5D7]'
                  : 'bg-amber-500/15 border-amber-500/30 text-amber-900 dark:text-amber-100'
              }`}
            >
              <div className="font-bold mb-1">
                {feedback.correct ? 'Tepat sekali!' : 'Belum tepat, coba kembali.'}
              </div>
              <p className="text-xs leading-relaxed">{feedback.explanation}</p>
            </div>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-16">
      {/* Header + Segmented Navigation */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#1E1916] dark:text-[#FFF6EB]">
            {copy.gamesTitle}
          </h1>
          <p className="text-sm text-[#4F433B] dark:text-[#D5BEAD] max-w-2xl leading-relaxed">
            {copy.gamesSubtitle}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Kategori Arena WUNA"
          className="inline-flex p-1 rounded-2xl liquid-glass gap-1 self-start shrink-0"
        >
          {[
            {id: 'games', label: '6 Gim', icon: Gamepad2},
            {id: 'story', label: 'Dongeng', icon: BookOpen},
            {id: 'quiz', label: 'Kuis', icon: Award},
          ].map((tab) => {
            const Icon = tab.icon;
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => {
                  stopSpeech();
                  setMode(tab.id as typeof mode);
                }}
                className={`relative inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#7B4F3E] text-white shadow-sm'
                    : 'text-[#3D3129] dark:text-[#FFF6EB] hover:bg-black/5 dark:hover:bg-white/10'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Clean single-row personal record summary (zero pill clutter) */}
      <section className="flex flex-wrap items-center gap-x-6 gap-y-2 py-3 px-5 rounded-2xl liquid-glass text-xs font-semibold text-[#5A4D45] dark:text-[#D5BEAD]">
        <div>
          Gim punya rekor:{' '}
          <span className="font-mono-tabular font-extrabold text-[#1E1916] dark:text-[#FFF6EB]">
            {gamesWithRecords}/6
          </span>
        </div>
        <span className="text-black/15 dark:text-white/15 hidden sm:inline" aria-hidden="true">|</span>
        <div>
          Rekor Kaghati:{' '}
          <span className="font-mono-tabular font-extrabold text-[#1E1916] dark:text-[#FFF6EB]">
            {stats.kaghatiBest}
          </span>
        </div>
        <span className="text-black/15 dark:text-white/15 hidden sm:inline" aria-hidden="true">|</span>
        <div>
          Dongeng selesai:{' '}
          <span className="font-mono-tabular font-extrabold text-[#1E1916] dark:text-[#FFF6EB]">
            {stats.storiesCompleted.length}/{STORIES.length}
          </span>
        </div>
        <span className="text-black/15 dark:text-white/15 hidden sm:inline" aria-hidden="true">|</span>
        <div>
          Kuis lulus:{' '}
          <span className="font-mono-tabular font-extrabold text-[#1E1916] dark:text-[#FFF6EB]">
            {completedLessons}/{lessons.length || 0}
          </span>
        </div>
      </section>

      <AnimatePresence mode="wait">
        {mode === 'games' && (
          <motion.section
            key="games"
            initial={{opacity: 0, y: 8}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0, y: -6}}
            transition={{duration: 0.18}}
            className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5"
          >
            {GAME_CATALOG.map((game) => (
              <motion.button
                key={game.id}
                type="button"
                whileHover={{y: -4}}
                whileTap={{scale: 0.985}}
                transition={{duration: 0.16}}
                onClick={() => setActiveGame(game.id)}
                className="group text-left rounded-[26px] overflow-hidden liquid-glass-strong shadow-lg flex flex-col cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5FA052]"
              >
                <div className="relative h-40 w-full overflow-hidden border-b border-black/6 dark:border-white/10">
                  <GameCoverArt
                    gameId={game.id}
                    className="w-full h-full transition-transform duration-300 group-hover:scale-105"
                  />
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-bold text-[#7B4F3E] dark:text-[#E5BE71] font-mono-tabular">
                      {game.genre} · {game.statText(stats)}
                    </div>
                    <h2 className="font-display text-xl font-bold text-[#1E1916] dark:text-[#FFF6EB]">
                      {game.title}
                    </h2>
                    <p className="text-xs leading-relaxed text-[#5E524A] dark:text-[#D5BEAD]">
                      {game.desc}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-black/6 dark:border-white/10">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#2D6E26] dark:text-[#98DF88] group-hover:translate-x-0.5 transition-transform">
                      <Play className="w-3.5 h-3.5 fill-current" />
                      Mainkan
                    </span>
                  </div>
                </div>
              </motion.button>
            ))}
          </motion.section>
        )}

        {mode === 'story' && (
          <motion.section
            key="story"
            initial={{opacity: 0, y: 8}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0, y: -6}}
            transition={{duration: 0.18}}
            className="grid md:grid-cols-2 gap-5"
          >
            {STORIES.map((story) => {
              const isDone = stats.storiesCompleted.includes(story.id);
              return (
                <motion.button
                  key={story.id}
                  type="button"
                  whileHover={{y: -4}}
                  whileTap={{scale: 0.985}}
                  transition={{duration: 0.16}}
                  onClick={() => {
                    setNodeId('start');
                    setActiveStory(story);
                  }}
                  className="group text-left rounded-[26px] overflow-hidden liquid-glass-strong cursor-pointer shadow-lg flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5FA052]"
                >
                  <div className="relative h-52 w-full overflow-hidden bg-[#3F261C]">
                    {!storyImgFailed[story.id] && (
                      <img
                        src={story.image}
                        alt={story.title}
                        referrerPolicy="no-referrer"
                        onError={() => setStoryImgFailed((p) => ({...p, [story.id]: true}))}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#261710]/75 via-transparent to-transparent" />
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-[#7B4F3E] dark:text-[#E5BE71]">
                        <span>{story.category}</span>
                        {isDone && (
                          <span className="inline-flex items-center gap-1 text-[#2D6E26] dark:text-[#98DF88]">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Selesai
                          </span>
                        )}
                      </div>
                      <h2 className="font-display text-xl font-bold text-[#1E1916] dark:text-[#FFF6EB]">
                        {story.title}
                      </h2>
                      <p className="text-xs leading-relaxed text-[#5E524A] dark:text-[#D5BEAD]">
                        {story.summary}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-black/6 dark:border-white/10">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5E524A] dark:text-[#D5BEAD]">
                        <Volume2 className="w-4 h-4" /> Mendukung narasi suara
                      </span>
                      <span className="text-xs font-extrabold text-[#2D6E26] dark:text-[#98DF88]">
                        Baca Kisah
                      </span>
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </motion.section>
        )}

        {mode === 'quiz' && (
          <motion.section
            key="quiz"
            initial={{opacity: 0, y: 8}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0, y: -6}}
            transition={{duration: 0.18}}
            className="space-y-5"
          >
            <div className="p-4 rounded-2xl liquid-glass flex items-center justify-between gap-4">
              <div className="text-xs font-bold text-[#5A4D45] dark:text-[#D5BEAD] whitespace-nowrap">
                Progres Kelas
              </div>
              <div className="flex-1 max-w-sm h-2 rounded-full bg-black/10 dark:bg-white/15 overflow-hidden">
                <div
                  className="h-full bg-[#5FA052] transition-all duration-300 rounded-full"
                  style={{width: `${pct}%`}}
                />
              </div>
              <span className="text-xs font-mono-tabular font-bold whitespace-nowrap">
                {completedLessons}/{lessons.length} ({pct}%)
              </span>
            </div>

            {loadError ? (
              <div className="p-6 rounded-2xl liquid-glass-strong text-center space-y-3">
                <p className="text-sm font-semibold text-[#5E524A] dark:text-[#D5BEAD]">{loadError}</p>
                <button
                  type="button"
                  onClick={() => void loadLessons()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#7B4F3E] text-white text-xs font-extrabold cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Muat Ulang
                </button>
              </div>
            ) : loading ? (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-44 rounded-[26px] liquid-glass animate-pulse" />
                ))}
              </div>
            ) : lessons.length === 0 ? (
              <div className="p-8 rounded-2xl liquid-glass-strong text-center text-sm font-semibold text-[#5E524A] dark:text-[#D5BEAD]">
                Belum ada modul kuis yang tersedia saat ini.
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {lessons.map((lesson, idx) => {
                  const done = progress[lesson.id]?.completed;
                  return (
                    <motion.button
                      key={lesson.id}
                      type="button"
                      whileHover={{y: -3}}
                      whileTap={{scale: 0.985}}
                      transition={{duration: 0.16}}
                      onClick={() => setActiveLesson(lesson)}
                      className="text-left p-5 rounded-[26px] liquid-glass-strong hover:shadow-lg transition cursor-pointer flex flex-col justify-between gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5FA052]"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs text-[#6E625A] dark:text-[#D5BEAD]">
                          <span className="font-mono-tabular font-bold">
                            {String(idx + 1).padStart(2, '0')}. {lesson.level}
                          </span>
                          {done && (
                            <span className="inline-flex items-center gap-1 text-[#2D6E26] dark:text-[#98DF88] font-bold">
                              <CheckCircle2 className="w-4 h-4" /> Lulus
                            </span>
                          )}
                        </div>
                        <h2 className="font-display text-xl font-bold text-[#1E1916] dark:text-[#FFF6EB]">
                          {lesson.title}
                        </h2>
                        <p className="text-xs leading-relaxed text-[#5E524A] dark:text-[#D5BEAD]">
                          {lesson.summary}
                        </p>
                      </div>
                      <div className="text-xs text-[#7B4F3E] dark:text-[#E5BE71] font-extrabold pt-3 border-t border-black/6 dark:border-white/10">
                        Mulai kuis · <span className="font-mono-tabular">{lesson.durationMinutes} mnt</span>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            )}
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
};
