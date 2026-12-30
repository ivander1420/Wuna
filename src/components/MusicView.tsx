import React, {useMemo, useState} from 'react';
import {motion} from 'framer-motion';
import {ExternalLink, Music2, Play, Search} from 'lucide-react';
import {type LangCode, UI_COPY} from '../lib/i18n.ts';
import {FALLBACK_IMAGES} from '../types/wuna.ts';

interface MusicViewProps {
  lang: LangCode;
}

interface MunaTrack {
  id: string;
  title: string;
  artistOrCredit: string;
  category: 'Pop Daerah' | 'Tradisional' | 'Kabhanti';
  description: string;
  query: string;
  cover: string;
  color: string;
}

const MUNA_TRACKS: MunaTrack[] = [
  {
    id: 'ina-nokamba',
    title: 'Ina Nokamba Laloku',
    artistOrCredit: 'Cipt. Anton Irwanto · Lagu Daerah Muna',
    category: 'Pop Daerah',
    description: 'Lagu daerah Muna yang sangat menyentuh tentang kerinduan mendalam seorang anak kepada ibunya.',
    query: 'Ina Nokamba Laloku lagu daerah Muna',
    cover: FALLBACK_IMAGES.dance,
    color: '#5FA052',
  },
  {
    id: 'kapusuli-kadea',
    title: 'Kapusuli Kadea',
    artistOrCredit: 'Cipt. Asgar Latif · Lagu Daerah Muna',
    category: 'Pop Daerah',
    description: 'Lagu klasik Muna bertema nostalgia dan kisah cinta yang akrab di masyarakat.',
    query: 'Kapusuli Kadea lagu Muna',
    cover: FALLBACK_IMAGES.coast,
    color: '#42A5D8',
  },
  {
    id: 'lalo-lumara',
    title: 'Lalo Lumara',
    artistOrCredit: 'Cipt. Anton Irwanto & Nawir',
    category: 'Pop Daerah',
    description: 'Menggambarkan perasaan rindu dan haru perpisahan dalam balutan melodi lembut khas Muna.',
    query: 'Lalo Lumara lagu daerah Muna',
    cover: FALLBACK_IMAGES.tenun,
    color: '#D96857',
  },
  {
    id: 'gambus-kabhanti',
    title: 'Gambus Kabhanti Wuna',
    artistOrCredit: 'Tradisi Syair & Gambus Muna',
    category: 'Kabhanti',
    description: 'Syair tradisional Kabhanti yang dilantunkan bersama petikan gambus oleh seniman Muna.',
    query: 'Gambus Kabhanti Wuna Muna',
    cover: FALLBACK_IMAGES.artifact,
    color: '#7B4F3E',
  },
  {
    id: 'ina-koemo',
    title: 'Ina Koemo Moghae',
    artistOrCredit: 'Lagu Daerah Klasik Muna',
    category: 'Tradisional',
    description: 'Salah satu tembang daerah Muna yang penuh kehangatan nasihat keluarga.',
    query: 'Ina Koemo Moghae lagu Muna',
    cover: FALLBACK_IMAGES.culinary,
    color: '#F2A53B',
  },
  {
    id: 'soilaompo',
    title: 'Soilaompo',
    artistOrCredit: 'Lagu Pop Daerah Muna',
    category: 'Pop Daerah',
    description: 'Lagu daerah populer yang kerap dinyanyikan kembali oleh vokalis muda Pulau Muna.',
    query: 'Soilaompo lagu daerah Muna',
    cover: FALLBACK_IMAGES.cave,
    color: '#8E6151',
  },
  {
    id: 'lia-metanduno',
    title: 'Lia Metanduno',
    artistOrCredit: 'Nasti Aswati · Lagu Muna',
    category: 'Pop Daerah',
    description: 'Nuansa lagu daerah Muna modern yang mudah dinikmati lintas generasi.',
    query: 'Lia Metanduno Nasti Aswati Muna',
    cover: FALLBACK_IMAGES.coast,
    color: '#3B7A43',
  },
  {
    id: 'matatou',
    title: 'Matatou & Musik Tradisi Muna',
    artistOrCredit: 'Rekaman Budaya Sulawesi Tenggara',
    category: 'Tradisional',
    description: 'Kumpulan alunan musik instrumen dan lagu tradisional masyarakat Muna tempo dulu.',
    query: 'Matatou musik tradisional Muna',
    cover: FALLBACK_IMAGES.artifact,
    color: '#634334',
  },
];

function extractYouTubeVideoId(url: string): string | null {
  try {
    const trimmed = url.trim();
    if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
    const u = new URL(trimmed);
    if (u.hostname.includes('youtu.be')) {
      return u.pathname.slice(1).split('/')[0] || null;
    }
    const v = u.searchParams.get('v');
    if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
    return null;
  } catch {
    return null;
  }
}

export const MusicView: React.FC<MusicViewProps> = ({lang}) => {
  const copy = UI_COPY[lang];
  const [selected, setSelected] = useState<MunaTrack>(MUNA_TRACKS[0]);
  const [category, setCategory] = useState<'Semua' | 'Pop Daerah' | 'Tradisional' | 'Kabhanti'>('Semua');
  const [customQuery, setCustomQuery] = useState('');
  const [activeQuery, setActiveQuery] = useState(MUNA_TRACKS[0].query);
  const [customVideoId, setCustomVideoId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (category === 'Semua') return MUNA_TRACKS;
    return MUNA_TRACKS.filter((t) => t.category === category);
  }, [category]);

  const ytMusicSearchUrl = `https://music.youtube.com/search?q=${encodeURIComponent(activeQuery)}`;
  const ytWatchSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(activeQuery)}`;

  const embedSrc = customVideoId
    ? `https://www.youtube-nocookie.com/embed/${customVideoId}?rel=0`
    : `https://www.youtube-nocookie.com/embed?listType=search&list=${encodeURIComponent(activeQuery)}&rel=0`;

  const handlePlayTrack = (track: MunaTrack) => {
    setSelected(track);
    setCustomVideoId(null);
    setActiveQuery(track.query);
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = customQuery.trim();
    if (!val) return;
    const vid = extractYouTubeVideoId(val);
    if (vid) {
      setCustomVideoId(vid);
      setActiveQuery(val);
    } else {
      setCustomVideoId(null);
      setActiveQuery(`${val} lagu Muna`);
    }
  };

  return (
    <div className="space-y-6 pb-16">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#1E1916] dark:text-[#FFF6EB]">
            {copy.musicTitle}
          </h1>
          <p className="text-sm text-[#6E625A] dark:text-[#D5BEAD] max-w-2xl">
            {copy.musicSubtitle}
          </p>
        </div>

        <form onSubmit={handleCustomSubmit} className="flex items-center gap-2 w-full md:w-auto md:min-w-[320px]">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8C7B70]" />
            <input
              value={customQuery}
              onChange={(e) => setCustomQuery(e.target.value)}
              placeholder={lang === 'en' ? 'Search Muna song or paste link...' : 'Cari lagu Muna / tempel tautan...'}
              className="w-full h-11 pl-10 pr-4 rounded-full bg-white/88 dark:bg-[#1E130F]/80 border border-white/80 dark:border-white/15 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#5FA052]/40"
            />
          </div>
          <motion.button
            whileTap={{scale: 0.94}}
            type="submit"
            className="h-11 px-4 rounded-full bg-[#5FA052] text-white text-xs font-extrabold cursor-pointer shadow-sm shrink-0"
          >
            {lang === 'en' ? 'Play' : 'Putar'}
          </motion.button>
        </form>
      </header>

      {/* Main Embedded Player Card */}
      <section className="rounded-[34px] overflow-hidden liquid-glass-strong shadow-xl grid lg:grid-cols-12">
        <div className="lg:col-span-7 bg-[#1A120E] aspect-video w-full">
          <iframe
            key={embedSrc}
            src={embedSrc}
            title={`Pemutar Musik Muna - ${selected.title}`}
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
        <div className="lg:col-span-5 p-6 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#D93025]/12 text-[#B3261E] dark:text-[#FF8A80] text-[11px] font-extrabold">
              <Music2 className="w-3.5 h-3.5" />
              YouTube Music · {selected.category}
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1E1916] dark:text-[#FFF6EB]">
              {selected.title}
            </h2>
            <p className="text-xs font-bold text-[#7B4F3E] dark:text-[#E5BE71]">
              {selected.artistOrCredit}
            </p>
            <p className="text-sm leading-relaxed text-[#5A4D45] dark:text-[#DEC9B5]">
              {selected.description}
            </p>
          </div>

          <div className="space-y-2.5 pt-2">
            <a
              href={ytMusicSearchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-full bg-[#D93025] text-white text-xs font-extrabold shadow-md hover:opacity-95 transition"
            >
              <ExternalLink className="w-4 h-4" />
              {lang === 'en' ? 'Open in YouTube Music' : 'Putar Penuh di YouTube Music'}
            </a>
            <a
              href={ytWatchSearchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-full liquid-glass-chip text-xs font-bold text-[#1E1916] dark:text-[#FFF6EB]"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              {lang === 'en' ? 'Search Video on YouTube' : 'Lihat Daftar di YouTube'}
            </a>
          </div>
        </div>
      </section>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {(['Semua', 'Pop Daerah', 'Tradisional', 'Kabhanti'] as const).map((cat) => (
          <motion.button
            key={cat}
            whileTap={{scale: 0.94}}
            onClick={() => setCategory(cat)}
            className={`px-4 py-2 rounded-full text-xs font-extrabold cursor-pointer transition ${
              category === cat
                ? 'bg-[#7B4F3E] text-white shadow-sm'
                : 'liquid-glass-chip text-[#5A4D45] dark:text-[#E5D2C2]'
            }`}
          >
            {cat}
          </motion.button>
        ))}
      </div>

      {/* Track Library Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {filtered.map((track) => {
          const isCurrent = selected.id === track.id && !customVideoId;
          return (
            <motion.button
              key={track.id}
              whileHover={{y: -4}}
              whileTap={{scale: 0.97}}
              onClick={() => handlePlayTrack(track)}
              className={`text-left rounded-[28px] overflow-hidden liquid-glass-strong cursor-pointer border-2 transition shadow-md flex flex-col ${
                isCurrent ? 'border-[#5FA052] ring-2 ring-[#5FA052]/30' : 'border-transparent'
              }`}
            >
              <div className="relative aspect-[4/3] overflow-hidden">
                <img src={track.cover} alt={track.title} className="w-full h-full object-cover" />
                <div
                  className="absolute inset-0 opacity-35 mix-blend-multiply"
                  style={{backgroundColor: track.color}}
                />
                <div className="absolute bottom-3 right-3 w-10 h-10 rounded-full bg-white text-[#1E1916] shadow-lg flex items-center justify-center">
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                </div>
              </div>
              <div className="p-4 space-y-1 flex-1">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#5FA052]">
                  {track.category}
                </div>
                <h3 className="font-display text-base font-bold text-[#1E1916] dark:text-[#FFF6EB] leading-snug">
                  {track.title}
                </h3>
                <p className="text-[11px] font-semibold text-[#6E625A] dark:text-[#D5BEAD] line-clamp-1">
                  {track.artistOrCredit}
                </p>
              </div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
};
