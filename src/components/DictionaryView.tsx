import React, {useEffect, useState} from 'react';
import {Search, Volume2, Plus, X} from 'lucide-react';
import {type DictionaryEntry, VERIFICATION_LABELS} from '../types/wuna.ts';
import {authFetch} from '../lib/firebase.ts';

interface DictionaryViewProps {
  isAuthenticated: boolean;
  onRequireAuth: () => void;
  onNotify: (msg: string) => void;
}

export const DictionaryView: React.FC<DictionaryViewProps> = ({
  isAuthenticated,
  onRequireAuth,
  onNotify,
}) => {
  const [query, setQuery] = useState('');
  const [dialect, setDialect] = useState('all');
  const [entries, setEntries] = useState<DictionaryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [showContribute, setShowContribute] = useState(false);

  const [form, setForm] = useState({
    munaWord: '',
    indonesianTranslation: '',
    englishTranslation: '',
    pronunciation: '',
    dialectRegion: 'Muna Utara / Standar',
    exampleMuna: '',
    exampleId: '',
    sourceNote: '',
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (query.trim()) params.set('q', query.trim());
        if (dialect !== 'all') params.set('dialect', dialect);
        const res = await fetch(`/api/dictionary?${params.toString()}`);
        const data = await res.json();
        if (active) setEntries(data.entries || []);
      } catch {
        if (active) setEntries([]);
      } finally {
        if (active) setLoading(false);
      }
    };
    const timer = window.setTimeout(load, 150);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query, dialect]);

  const speakPreview = (word: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(word);
      utter.lang = 'id-ID';
      utter.rate = 0.85;
      window.speechSynthesis.speak(utter);
      onNotify(`Pratinjau bunyi untuk "${word}" (sintesis suara, bukan rekaman penutur asli).`);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }
    setSubmitting(true);
    try {
      const res = await authFetch('/api/dictionary/contribute', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengirim usulan.');
      onNotify(data.message || 'Usulan kosakata masuk antrean tinjauan editor bahasa.');
      setShowContribute(false);
      setForm({
        munaWord: '',
        indonesianTranslation: '',
        englishTranslation: '',
        pronunciation: '',
        dialectRegion: 'Muna Utara / Standar',
        exampleMuna: '',
        exampleId: '',
        sourceNote: '',
      });
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal mengirim usulan.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8 pb-16">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-3xl sm:text-4xl font-medium text-[#242923] dark:text-[#F1E9DC]">
            Kamus Digital Wamba Wuna
          </h1>
          <p className="text-sm text-[#525C54] dark:text-[#C5CFC7] max-w-2xl">
            Kosakata Muna–Indonesia–Inggris beserta penanda wilayah dialek dan status verifikasi. Rujukan tata bahasa: René van den Berg (1989).
          </p>
        </div>
        <button
          onClick={() => (isAuthenticated ? setShowContribute(true) : onRequireAuth())}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-[#263D32] dark:bg-[#F1E9DC] text-[#F1E9DC] dark:text-[#242923] px-5 py-2.5 text-sm font-medium cursor-pointer whitespace-nowrap min-h-[44px]"
        >
          <Plus className="w-4 h-4" />
          Usulkan Kosakata
        </button>
      </header>

      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#525C54] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari kata Muna, Indonesia, atau Inggris..."
            className="w-full pl-11 pr-4 py-2.5 rounded-full bg-white dark:bg-[#202520] border border-[#263D32]/15 dark:border-[#D9E2D8]/15 text-sm focus:outline-none focus:ring-2 focus:ring-[#263D32]/30 min-h-[44px]"
          />
        </div>
        <select
          value={dialect}
          onChange={(e) => setDialect(e.target.value)}
          className="px-4 py-2.5 rounded-full bg-white dark:bg-[#202520] border border-[#263D32]/15 dark:border-[#D9E2D8]/15 text-sm min-h-[44px]"
          aria-label="Filter wilayah dialek"
        >
          <option value="all">Semua Dialek</option>
          <option value="Umum">Umum</option>
          <option value="Muna Utara / Standar">Muna Utara / Standar</option>
          <option value="Muna Timur">Muna Timur</option>
          <option value="Muna Barat">Muna Barat</option>
        </select>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-24 rounded-2xl bg-[#EFEAE0] dark:bg-[#293029] animate-pulse" />
          ))}
        </div>
      ) : entries.length === 0 ? (
        <div className="py-12 text-center rounded-2xl border border-dashed border-[#263D32]/20 dark:border-[#D9E2D8]/20">
          <p className="text-sm text-[#525C54] dark:text-[#B8C2B8]">
            Kosakata belum ditemukan. Anda dapat mengusulkannya melalui tombol Usulkan Kosakata.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#263D32]/12 dark:divide-[#D9E2D8]/12 bg-white dark:bg-[#202520] rounded-2xl border border-[#263D32]/10 dark:border-[#D9E2D8]/10 px-6">
          {entries.map((entry) => (
            <div key={entry.id} className="py-5 grid md:grid-cols-12 gap-4 items-start">
              <div className="md:col-span-4 space-y-1">
                <div className="flex items-center gap-2">
                  <h2 className="font-serif-editorial text-2xl font-medium text-[#263D32] dark:text-[#F1E9DC]">
                    {entry.munaWord}
                  </h2>
                  <button
                    onClick={() => speakPreview(entry.munaWord)}
                    className="p-2 rounded-full hover:bg-[#EFEAE0] dark:hover:bg-[#293029] text-[#525C54] dark:text-[#B8C2B8] cursor-pointer min-w-[36px] min-h-[36px] flex items-center justify-center"
                    title="Dengar pratinjau pelafalan"
                    aria-label={`Dengar pratinjau pelafalan ${entry.munaWord}`}
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="text-xs text-[#525C54] dark:text-[#B8C2B8]">
                  <span className="font-mono-tabular">{entry.pronunciation || '—'}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{entry.partOfSpeech}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{entry.dialectRegion}</span>
                </div>
              </div>
              <div className="md:col-span-5 space-y-1">
                <div className="text-sm font-medium text-[#242923] dark:text-[#F1E9DC]">
                  {entry.indonesianTranslation}
                </div>
                {entry.englishTranslation && (
                  <div className="text-xs text-[#525C54] dark:text-[#B8C2B8]">
                    EN: {entry.englishTranslation}
                  </div>
                )}
                {entry.exampleMuna && (
                  <div className="text-xs italic text-[#525C54] dark:text-[#C5CFC7] pt-1">
                    “{entry.exampleMuna}” — {entry.exampleId}
                  </div>
                )}
              </div>
              <div className="md:col-span-3 md:text-right text-xs space-y-1">
                <div className={VERIFICATION_LABELS[entry.verificationStatus]?.tone}>
                  {VERIFICATION_LABELS[entry.verificationStatus]?.id}
                </div>
                <div className="text-[#525C54] dark:text-[#B8C2B8]">{entry.sourceNote}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showContribute && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-3xl bg-[#F7F3EC] dark:bg-[#202520] p-6 shadow-2xl border border-[#263D32]/15 dark:border-[#D9E2D8]/15 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-medium">Usulkan Kosakata Bahasa Muna</h2>
              <button
                onClick={() => setShowContribute(false)}
                className="p-2 rounded-full hover:bg-black/5 cursor-pointer min-w-[40px] min-h-[40px] flex items-center justify-center"
                aria-label="Tutup"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3 text-sm">
              <div className="grid sm:grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-xs text-[#525C54] dark:text-[#B8C2B8]">Kata Muna *</span>
                  <input
                    required
                    value={form.munaWord}
                    onChange={(e) => setForm({...form, munaWord: e.target.value})}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#293029] border border-[#263D32]/15 dark:border-[#D9E2D8]/15"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs text-[#525C54] dark:text-[#B8C2B8]">Wilayah Dialek</span>
                  <select
                    value={form.dialectRegion}
                    onChange={(e) => setForm({...form, dialectRegion: e.target.value})}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#293029] border border-[#263D32]/15 dark:border-[#D9E2D8]/15"
                  >
                    <option>Umum</option>
                    <option>Muna Utara / Standar</option>
                    <option>Muna Timur</option>
                    <option>Muna Barat</option>
                  </select>
                </label>
              </div>
              <label className="block space-y-1">
                <span className="text-xs text-[#525C54] dark:text-[#B8C2B8]">Arti Bahasa Indonesia *</span>
                <input
                  required
                  value={form.indonesianTranslation}
                  onChange={(e) => setForm({...form, indonesianTranslation: e.target.value})}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#293029] border border-[#263D32]/15 dark:border-[#D9E2D8]/15"
                />
              </label>
              <div className="grid sm:grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-xs text-[#525C54] dark:text-[#B8C2B8]">Arti Bahasa Inggris</span>
                  <input
                    value={form.englishTranslation}
                    onChange={(e) => setForm({...form, englishTranslation: e.target.value})}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#293029] border border-[#263D32]/15 dark:border-[#D9E2D8]/15"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs text-[#525C54] dark:text-[#B8C2B8]">Pelafalan (opsional)</span>
                  <input
                    value={form.pronunciation}
                    onChange={(e) => setForm({...form, pronunciation: e.target.value})}
                    placeholder="/.../"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#293029] border border-[#263D32]/15 dark:border-[#D9E2D8]/15"
                  />
                </label>
              </div>
              <label className="block space-y-1">
                <span className="text-xs text-[#525C54] dark:text-[#B8C2B8]">Sumber / Narasumber Penutur Asli *</span>
                <input
                  required
                  value={form.sourceNote}
                  onChange={(e) => setForm({...form, sourceNote: e.target.value})}
                  placeholder="Contoh: Wawancara penutur asli di Kec. Lohia"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#293029] border border-[#263D32]/15 dark:border-[#D9E2D8]/15"
                />
              </label>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-full bg-[#263D32] text-[#F1E9DC] font-medium cursor-pointer disabled:opacity-50 min-h-[44px]"
              >
                {submitting ? 'Mengirim...' : 'Kirim ke Antrean Pemeriksaan'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
