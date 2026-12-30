import React, {useEffect, useRef, useState} from 'react';
import {AnimatePresence, motion} from 'framer-motion';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  History,
  ImagePlus,
  MessageCircle,
  Plus,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import {type LangCode, UI_COPY} from '../lib/i18n.ts';
import {WunaBrandMark} from './WunaIcons.tsx';

interface AiAssistantViewProps {
  lang?: LangCode;
  onBack?: () => void;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  imageUrl?: string;
  verificationLabel?: string;
  sources?: string[];
  caveat?: string;
  suggestedQueries?: string[];
  confidenceMeta?: string;
  createdAt: string;
}

interface ChatThread {
  id: string;
  title: string;
  updatedAt: string;
  messages: ChatMessage[];
}

const STORAGE_KEY = 'wuna_ai_threads_v1';

const STARTER_PROMPTS: Record<LangCode, string[]> = {
  id: [
    'Halo! Lagi santai nih, cerita seru tentang Muna dong.',
    'Apa bedanya bheta, bhadu, dan kampurui?',
    'Rekomendasi tempat wisata keren di Pulau Muna?',
    'Ajarin 3 kata Bahasa Muna buat sehari-hari.',
  ],
  en: [
    'Hey! Tell me a fun fact about Muna Island.',
    'What is the difference between bheta, bhadu, and kampurui?',
    'Best places to visit on Muna Island?',
    'Teach me 3 everyday Muna words.',
  ],
  muna: [
    'Halo! Cerita ringan soal budaya Wite Wuna dong.',
    'Jelaskan arti bheta, bhadu bhake kampurui.',
    'Wisata apa saja yang indah di Pulau Muna?',
    'Ajarin kosakata wamba Wuna sehari-hari.',
  ],
};

function createEmptyThread(lang: LangCode): ChatThread {
  return {
    id: `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    title: lang === 'en' ? 'New Chat' : 'Obrolan Baru',
    updatedAt: new Date().toISOString(),
    messages: [],
  };
}

function loadThreads(lang: LangCode): ChatThread[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [createEmptyThread(lang)];
    const parsed = JSON.parse(raw) as ChatThread[];
    if (!Array.isArray(parsed) || parsed.length === 0) return [createEmptyThread(lang)];
    return parsed;
  } catch {
    return [createEmptyThread(lang)];
  }
}

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString('id-ID', {hour: '2-digit', minute: '2-digit'});
  } catch {
    return '';
  }
}

export const AiAssistantView: React.FC<AiAssistantViewProps> = ({lang = 'id', onBack}) => {
  const copy = UI_COPY[lang];
  const [threads, setThreads] = useState<ChatThread[]>(() => loadThreads(lang));
  const [activeThreadId, setActiveThreadId] = useState<string>(() => loadThreads(lang)[0].id);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [streamingMsgId, setStreamingMsgId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [openSources, setOpenSources] = useState<Record<string, boolean>>({});
  const [attachedImg, setAttachedImg] = useState<{dataUrl: string; base64: string; mimeType: string} | null>(null);

  const fileRef = useRef<HTMLInputElement | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  const activeThread = threads.find((t) => t.id === activeThreadId) || threads[0];

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(threads.slice(0, 25)));
    } catch {
      // ignore storage errors
    }
  }, [threads]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({behavior: 'smooth', block: 'end'});
  }, [activeThread?.messages.length, loading, streamingMsgId]);

  const startNewThread = () => {
    const fresh = createEmptyThread(lang);
    setThreads((prev) => [fresh, ...prev]);
    setActiveThreadId(fresh.id);
    setDrawerOpen(false);
    setError('');
    setAttachedImg(null);
  };

  const deleteThread = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setThreads((prev) => {
      const next = prev.filter((t) => t.id !== id);
      if (next.length === 0) {
        const fresh = createEmptyThread(lang);
        setActiveThreadId(fresh.id);
        return [fresh];
      }
      if (id === activeThreadId) setActiveThreadId(next[0].id);
      return next;
    });
  };

  const appendMessage = (threadId: string, msg: ChatMessage, autoTitle?: string) => {
    setThreads((prev) =>
      prev.map((t) => {
        if (t.id !== threadId) return t;
        const isDefaultTitle = t.title === 'Obrolan Baru' || t.title === 'New Chat' || t.messages.length === 0;
        const nextTitle =
          autoTitle && isDefaultTitle
            ? autoTitle.slice(0, 38) + (autoTitle.length > 38 ? '...' : '')
            : t.title;
        return {
          ...t,
          title: nextTitle,
          updatedAt: msg.createdAt,
          messages: [...t.messages, msg],
        };
      })
    );
  };

  const patchMessage = (threadId: string, msgId: string, updater: (m: ChatMessage) => ChatMessage) => {
    setThreads((prev) =>
      prev.map((t) =>
        t.id !== threadId ? t : {...t, messages: t.messages.map((m) => (m.id === msgId ? updater(m) : m))}
      )
    );
  };

  const handleSelectImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Gunakan berkas gambar JPG, PNG, atau WebP.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const base64 = dataUrl.split(',')[1] || '';
      setAttachedImg({dataUrl, base64, mimeType: file.type});
      setError('');
    };
    reader.readAsDataURL(file);
  };

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    const img = attachedImg;
    if ((!text && !img) || loading) return;

    const tid = activeThread.id;
    const recentHistory = activeThread.messages
      .filter((m) => !m.imageUrl && m.text.trim().length > 0)
      .slice(-8)
      .map((m) => ({role: m.role, text: m.text}));

    setError('');
    setInput('');
    setAttachedImg(null);

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: text || 'Bantu jelaskan foto budaya ini dong.',
      imageUrl: img?.dataUrl,
      createdAt: new Date().toISOString(),
    };
    appendMessage(tid, userMsg, text || 'Analisis Foto Budaya');
    setLoading(true);

    try {
      if (img) {
        const res = await fetch('/api/ai/analyze-image', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({imageBase64: img.base64, mimeType: img.mimeType, note: text}),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Gagal menganalisis foto.');
        appendMessage(tid, {
          id: `a_${Date.now()}`,
          role: 'assistant',
          text: `${data.objectName ? `${data.objectName}\n\n` : ''}${data.analysis || ''}`,
          verificationLabel: data.verificationLabel,
          confidenceMeta: `${data.confidenceLevel} (${data.confidencePercent}%)`,
          caveat: data.caveat,
          sources: ['Analisis visual arsip WUNA'],
          createdAt: new Date().toISOString(),
        });
      } else {
        // Real-time SSE stream for blazing-fast response feel!
        const res = await fetch('/api/ai/ask-stream', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({question: text, language: lang, history: recentHistory}),
        });

        if (!res.ok || !res.body) {
          throw new Error('Gagal terhubung ke WUNA AI.');
        }

        const aiMsgId = `a_${Date.now()}`;
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let createdBubble = false;

        while (true) {
          const {value, done} = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, {stream: true});

          const blocks = buffer.split('\n\n');
          buffer = blocks.pop() || '';

          for (const block of blocks) {
            const lines = block.split('\n');
            const eventLine = lines.find((l) => l.startsWith('event: '));
            const dataLine = lines.find((l) => l.startsWith('data: '));
            if (!eventLine || !dataLine) continue;
            const eventName = eventLine.slice(7).trim();
            let payload: Record<string, unknown> = {};
            try {
              payload = JSON.parse(dataLine.slice(6));
            } catch {
              continue;
            }

            if (eventName === 'token' && typeof payload.text === 'string') {
              if (!createdBubble) {
                createdBubble = true;
                setLoading(false);
                setStreamingMsgId(aiMsgId);
                appendMessage(tid, {
                  id: aiMsgId,
                  role: 'assistant',
                  text: payload.text,
                  createdAt: new Date().toISOString(),
                });
              } else {
                patchMessage(tid, aiMsgId, (m) => ({...m, text: m.text + String(payload.text)}));
              }
            } else if (eventName === 'meta' && createdBubble) {
              patchMessage(tid, aiMsgId, (m) => ({
                ...m,
                verificationLabel: typeof payload.verificationLabel === 'string' ? payload.verificationLabel : '',
                sources: Array.isArray(payload.sources) ? (payload.sources as string[]) : [],
                caveat: typeof payload.caveat === 'string' ? payload.caveat : '',
                suggestedQueries: Array.isArray(payload.suggestedQueries) ? (payload.suggestedQueries as string[]) : [],
              }));
            } else if (eventName === 'error') {
              setError(typeof payload.error === 'string' ? payload.error : 'Terjadi gangguan singkat.');
            }
          }
        }
        setStreamingMsgId(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Layanan AI sedang tidak tersedia.');
      setStreamingMsgId(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative h-[calc(100dvh-5.5rem)] sm:h-[calc(100dvh-7rem)] max-h-[820px] flex rounded-[32px] overflow-hidden liquid-glass-strong">
      {/* Desktop Thread History Sidebar */}
      <aside className="hidden md:flex w-72 shrink-0 flex-col border-r border-white/60 dark:border-white/10 bg-white/40 dark:bg-[#231712]/50">
        <div className="p-4 border-b border-white/50 dark:border-white/10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-[#2C211C] dark:text-[#FFF6EB]">
            <History className="w-4 h-4 text-[#5FA052]" />
            {lang === 'en' ? 'Chat History' : 'Riwayat Obrolan'}
          </div>
          <motion.button
            whileTap={{scale: 0.92}}
            onClick={startNewThread}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#5FA052] text-white text-xs font-bold shadow-sm cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            {lang === 'en' ? 'New' : 'Baru'}
          </motion.button>
        </div>

        <div className="flex-1 overflow-y-auto no-scrollbar p-2.5 space-y-1.5">
          {threads.map((t) => {
            const active = t.id === activeThread.id;
            return (
              <div
                key={t.id}
                onClick={() => setActiveThreadId(t.id)}
                className={`group flex items-center gap-2.5 px-3 py-2.5 rounded-2xl cursor-pointer transition ${
                  active
                    ? 'bg-[#7B4F3E] text-white shadow-sm'
                    : 'hover:bg-white/60 dark:hover:bg-white/10 text-[#2C211C] dark:text-[#F5E6D3]'
                }`}
              >
                <MessageCircle className={`w-4 h-4 shrink-0 ${active ? 'text-[#FFE2B8]' : 'text-[#8E6151] dark:text-[#D5BEAD]'}`} />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold truncate">{t.title}</div>
                  <div className={`text-[10px] truncate ${active ? 'text-white/75' : 'text-[#6E625A] dark:text-[#C5AE9B]'}`}>
                    {t.messages.length > 0 ? `${t.messages.length} pesan` : lang === 'en' ? 'Empty' : 'Kosong'}
                  </div>
                </div>
                <button
                  onClick={(e) => deleteThread(t.id, e)}
                  className={`p-1.5 rounded-full opacity-70 hover:opacity-100 transition cursor-pointer ${
                    active ? 'hover:bg-white/15 text-white' : 'hover:bg-rose-500/15 text-rose-700 dark:text-rose-300'
                  }`}
                  aria-label="Hapus riwayat"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </aside>

      {/* Mobile History Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            className="fixed inset-0 z-50 md:hidden bg-black/40 backdrop-blur-xs flex"
            onClick={() => setDrawerOpen(false)}
          >
            <motion.div
              initial={{x: -290}}
              animate={{x: 0}}
              exit={{x: -290}}
              transition={{type: 'spring', stiffness: 360, damping: 32}}
              onClick={(e) => e.stopPropagation()}
              className="w-[280px] h-full bg-[#FFF9F0] dark:bg-[#2B1D17] shadow-2xl flex flex-col p-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#7B4F3E]/15 dark:border-white/10">
                <div className="font-display font-bold text-base text-[#2C211C] dark:text-[#FFF6EB]">
                  {lang === 'en' ? 'Chat History' : 'Riwayat Chat'}
                </div>
                <button
                  onClick={() => setDrawerOpen(false)}
                  className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                  aria-label="Tutup"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <motion.button
                whileTap={{scale: 0.96}}
                onClick={startNewThread}
                className="mt-3 w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-2xl bg-[#5FA052] text-white text-xs font-bold cursor-pointer shadow-sm"
              >
                <Plus className="w-4 h-4" />
                {lang === 'en' ? 'New Chat' : 'Obrolan Baru'}
              </motion.button>

              <div className="mt-3 flex-1 overflow-y-auto no-scrollbar space-y-1.5">
                {threads.map((t) => {
                  const active = t.id === activeThread.id;
                  return (
                    <div
                      key={t.id}
                      onClick={() => {
                        setActiveThreadId(t.id);
                        setDrawerOpen(false);
                      }}
                      className={`flex items-center gap-2.5 px-3 py-2.5 rounded-2xl cursor-pointer ${
                        active ? 'bg-[#7B4F3E] text-white' : 'bg-white/70 dark:bg-white/5 text-[#2C211C] dark:text-[#F5E6D3]'
                      }`}
                    >
                      <MessageCircle className="w-4 h-4 shrink-0" />
                      <span className="text-xs font-bold truncate flex-1">{t.title}</span>
                      <button
                        onClick={(e) => deleteThread(t.id, e)}
                        className="p-1 rounded-full hover:bg-black/10 cursor-pointer"
                        aria-label="Hapus"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Messaging Column */}
      <div className="flex-1 flex flex-col min-w-0 bg-gradient-to-b from-white/35 via-white/20 to-[#F3E4CE]/45 dark:from-[#2E1E18]/40 dark:to-[#1F1410]/60">
        {/* Chat Header */}
        <header className="px-4 py-3 border-b border-white/60 dark:border-white/10 bg-white/55 dark:bg-[#2E1E18]/65 backdrop-blur-md flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {onBack && (
              <motion.button
                whileTap={{scale: 0.9}}
                onClick={onBack}
                className="p-2 rounded-full liquid-glass-chip text-[#2C211C] dark:text-[#FFF6EB] cursor-pointer md:hidden"
                aria-label="Kembali"
              >
                <ArrowLeft className="w-4 h-4" />
              </motion.button>
            )}
            <div className="w-10 h-10 rounded-2xl bg-white/90 dark:bg-[#3A2720] p-1 shadow-sm shrink-0 flex items-center justify-center">
              <WunaBrandMark className="w-8 h-8" />
            </div>
            <div className="min-w-0">
              <h1 className="font-display font-bold text-base text-[#2C211C] dark:text-[#FFF6EB] leading-tight truncate">
                WUNA AI
              </h1>
              <p className="text-[11px] text-[#6E625A] dark:text-[#D5BEAD] truncate">
                {copy.aiSubtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <motion.button
              whileTap={{scale: 0.92}}
              onClick={() => setDrawerOpen(true)}
              className="md:hidden p-2.5 rounded-full liquid-glass-chip text-[#2C211C] dark:text-[#FFF6EB] cursor-pointer"
              aria-label="Riwayat obrolan"
            >
              <History className="w-4 h-4" />
            </motion.button>
            <motion.button
              whileTap={{scale: 0.92}}
              onClick={startNewThread}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full liquid-glass-chip text-xs font-bold text-[#2C211C] dark:text-[#FFF6EB] cursor-pointer"
              aria-label="Obrolan baru"
            >
              <Plus className="w-3.5 h-3.5 text-[#5FA052]" />
              <span className="hidden sm:inline">{lang === 'en' ? 'New' : 'Baru'}</span>
            </motion.button>
          </div>
        </header>

        {/* Scrollable Message Stream */}
        <div className="flex-1 overflow-y-auto no-scrollbar px-3 sm:px-6 py-4 space-y-4">
          {activeThread.messages.length === 0 ? (
            <motion.div
              initial={{opacity: 0, y: 12}}
              animate={{opacity: 1, y: 0}}
              transition={{type: 'spring', stiffness: 260, damping: 24}}
              className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto py-8 space-y-5"
            >
              <motion.div
                animate={{y: [0, -6, 0]}}
                transition={{duration: 4, repeat: Infinity, ease: 'easeInOut'}}
                className="w-20 h-20 rounded-[28px] liquid-glass flex items-center justify-center p-3 shadow-lg"
              >
                <WunaBrandMark className="w-14 h-14" />
              </motion.div>
              <div className="space-y-1.5">
                <h2 className="font-display text-xl font-bold text-[#2C211C] dark:text-[#FFF6EB]">
                  {lang === 'en' ? 'Hi! Ready to chat or explore Muna?' : 'Hai! Mau ngobrol santai atau bahas Muna?'}
                </h2>
                <p className="text-xs leading-relaxed text-[#6E625A] dark:text-[#D5BEAD]">
                  {lang === 'en'
                    ? 'Chat casually about anything, learn Muna culture, or send a photo to inspect together.'
                    : 'Ajak ngobrol apa aja, tanya sejarah & bahasa Muna, atau kirim foto budaya untuk kita lihat bareng.'}
                </p>
              </div>
              <div className="grid sm:grid-cols-2 gap-2 w-full">
                {STARTER_PROMPTS[lang].map((prompt) => (
                  <motion.button
                    key={prompt}
                    whileHover={{scale: 1.02, y: -1}}
                    whileTap={{scale: 0.96}}
                    onClick={() => sendMessage(prompt)}
                    className="text-left text-xs font-semibold leading-snug p-3 rounded-2xl liquid-glass-chip text-[#2C211C] dark:text-[#FFF6EB] hover:bg-white/90 dark:hover:bg-white/15 cursor-pointer"
                  >
                    {prompt}
                  </motion.button>
                ))}
              </div>
            </motion.div>
          ) : (
            <>
              <AnimatePresence initial={false}>
                {activeThread.messages.map((msg) => {
                  const isUser = msg.role === 'user';
                  const srcOpen = Boolean(openSources[msg.id]);
                  const hasMeta =
                    (msg.sources && msg.sources.length > 0) ||
                    Boolean(msg.verificationLabel) ||
                    Boolean(msg.caveat);

                  return (
                    <motion.div
                      key={msg.id}
                      initial={{opacity: 0, y: 10, scale: 0.97}}
                      animate={{opacity: 1, y: 0, scale: 1}}
                      transition={{type: 'spring', stiffness: 380, damping: 28}}
                      className={`flex items-end gap-2 ${isUser ? 'justify-end' : 'justify-start'}`}
                    >
                      {!isUser && (
                        <div className="w-7 h-7 rounded-xl bg-white/90 dark:bg-[#3B2820] p-1 shadow-sm shrink-0 mb-1">
                          <WunaBrandMark className="w-5 h-5" />
                        </div>
                      )}

                      <div className={`max-w-[85%] sm:max-w-[74%] space-y-1.5 ${isUser ? 'items-end' : 'items-start'} flex flex-col`}>
                        <div
                          className={`px-4 py-3 text-sm leading-relaxed whitespace-pre-line shadow-sm ${
                            isUser
                              ? 'rounded-3xl rounded-br-lg bg-[#5FA052] text-white'
                              : 'rounded-3xl rounded-bl-lg bg-white/90 dark:bg-[#36241D]/92 text-[#2C211C] dark:text-[#FFF6EB] border border-white/80 dark:border-white/12'
                          }`}
                        >
                          {msg.imageUrl && (
                            <img
                              src={msg.imageUrl}
                              alt="Lampiran gambar"
                              className="w-full max-w-[220px] max-h-48 object-cover rounded-2xl mb-2.5 shadow-sm"
                            />
                          )}
                          <div>{msg.text}</div>

                          <div
                            className={`mt-1.5 flex items-center justify-between gap-3 text-[10px] ${
                              isUser ? 'text-white/75' : 'text-[#8C7B70] dark:text-[#C5AE9B]'
                            }`}
                          >
                            <span>{formatTime(msg.createdAt)}</span>
                            {!isUser && hasMeta && (
                              <button
                                onClick={() =>
                                  setOpenSources((prev) => ({...prev, [msg.id]: !prev[msg.id]}))
                                }
                                className="inline-flex items-center gap-0.5 hover:text-[#5FA052] transition cursor-pointer font-semibold"
                              >
                                {lang === 'en' ? 'Sources' : 'Sumber'}
                                {srcOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                              </button>
                            )}
                          </div>
                        </div>

                        <AnimatePresence>
                          {!isUser && hasMeta && srcOpen && (
                            <motion.div
                              initial={{opacity: 0, height: 0}}
                              animate={{opacity: 1, height: 'auto'}}
                              exit={{opacity: 0, height: 0}}
                              className="overflow-hidden w-full"
                            >
                              <div className="px-3.5 py-2.5 rounded-2xl bg-white/55 dark:bg-black/25 border border-white/60 dark:border-white/10 text-[11px] text-[#5C4E45] dark:text-[#D5BEAD] space-y-1">
                                {msg.verificationLabel && (
                                  <div className="font-semibold text-[#5FA052] dark:text-[#98DA8B]">
                                    {msg.verificationLabel}
                                    {msg.confidenceMeta ? ` · ${msg.confidenceMeta}` : ''}
                                  </div>
                                )}
                                {msg.sources && msg.sources.length > 0 && (
                                  <div>{lang === 'en' ? 'Ref' : 'Rujukan'}: {msg.sources.join(' · ')}</div>
                                )}
                                {msg.caveat && <div className="italic opacity-90">{msg.caveat}</div>}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>

                        {!isUser && msg.suggestedQueries && msg.suggestedQueries.length > 0 && streamingMsgId !== msg.id && (
                          <div className="flex flex-wrap gap-1.5 pt-0.5">
                            {msg.suggestedQueries.slice(0, 3).map((sq) => (
                              <motion.button
                                key={sq}
                                whileTap={{scale: 0.94}}
                                onClick={() => sendMessage(sq)}
                                className="text-[11px] font-semibold px-2.5 py-1 rounded-full liquid-glass-chip text-[#5A4538] dark:text-[#F0DFCE] cursor-pointer"
                              >
                                {sq}
                              </motion.button>
                            ))}
                          </div>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>

              {/* Animated Bouncing Typing Indicator */}
              {loading && (
                <motion.div
                  initial={{opacity: 0, y: 8, scale: 0.92}}
                  animate={{opacity: 1, y: 0, scale: 1}}
                  className="flex items-end gap-2 justify-start"
                >
                  <div className="w-7 h-7 rounded-xl bg-white/90 dark:bg-[#3B2820] p-1 shadow-sm shrink-0">
                    <WunaBrandMark className="w-5 h-5" />
                  </div>
                  <div className="px-4 py-3.5 rounded-3xl rounded-bl-lg bg-white/90 dark:bg-[#36241D]/92 border border-white/80 dark:border-white/12 flex items-center gap-1.5 shadow-sm">
                    <span className="typing-dot w-2 h-2 rounded-full bg-[#7B4F3E] dark:bg-[#F5E2CB]" />
                    <span className="typing-dot w-2 h-2 rounded-full bg-[#5FA052]" />
                    <span className="typing-dot w-2 h-2 rounded-full bg-[#7B4F3E] dark:bg-[#F5E2CB]" />
                  </div>
                </motion.div>
              )}
            </>
          )}

          {error && (
            <div className="mx-auto max-w-md px-4 py-2.5 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-800 dark:text-rose-200 text-center">
              {error}
            </div>
          )}

          <div ref={scrollEndRef} />
        </div>

        {/* Composer */}
        <div className="p-3 sm:p-4 border-t border-white/60 dark:border-white/10 bg-white/55 dark:bg-[#2E1E18]/70 backdrop-blur-md">
          {attachedImg && (
            <div className="mb-2 flex items-center gap-2.5 px-3 py-2 rounded-2xl bg-white/80 dark:bg-black/25 w-fit">
              <img
                src={attachedImg.dataUrl}
                alt="Pratinjau foto"
                className="w-10 h-10 rounded-xl object-cover"
              />
              <span className="text-xs font-semibold text-[#2C211C] dark:text-[#FFF6EB]">
                {lang === 'en' ? 'Photo ready' : 'Foto siap dianalisis'}
              </span>
              <button
                onClick={() => setAttachedImg(null)}
                className="p-1 rounded-full hover:bg-black/10 cursor-pointer"
                aria-label="Hapus foto"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex items-center gap-2"
          >
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleSelectImage}
              className="hidden"
            />
            <motion.button
              type="button"
              whileTap={{scale: 0.9}}
              onClick={() => fileRef.current?.click()}
              disabled={loading}
              className="w-11 h-11 shrink-0 rounded-full liquid-glass-chip flex items-center justify-center text-[#7B4F3E] dark:text-[#F5E2CB] cursor-pointer disabled:opacity-40"
              aria-label="Lampirkan foto budaya"
            >
              <ImagePlus className="w-5 h-5" />
            </motion.button>

            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={copy.aiPlaceholder}
              className="flex-1 h-11 px-4 rounded-full bg-white/90 dark:bg-[#1E130F]/82 border border-white/80 dark:border-white/15 text-sm text-[#2C211C] dark:text-[#FFF6EB] placeholder:text-[#8C7B70] focus:outline-none focus:ring-2 focus:ring-[#5FA052]/40"
            />

            <motion.button
              type="submit"
              whileTap={{scale: 0.88}}
              disabled={loading || (!input.trim() && !attachedImg)}
              className="w-11 h-11 shrink-0 rounded-full bg-[#5FA052] text-white shadow-md flex items-center justify-center cursor-pointer disabled:opacity-40"
              aria-label="Kirim pesan"
            >
              <Send className="w-4 h-4" />
            </motion.button>
          </form>
        </div>
      </div>
    </div>
  );
};
