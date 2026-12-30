import React, {useEffect, useState} from 'react';
import {motion} from 'framer-motion';
import {Download, Plus, Trash2, Edit3, ShieldCheck, Users, MessageSquare, BookOpen} from 'lucide-react';
import {type CulturalArticle, type UserProfile, MODULE_META} from '../types/wuna.ts';
import {authFetch} from '../lib/firebase.ts';

interface StudioViewProps {
  profile: UserProfile | null;
  onNotify: (msg: string) => void;
}

type StudioTab = 'dashboard' | 'articles' | 'dictionary' | 'posts' | 'contributions' | 'reports' | 'users';

interface DictRow {
  id: number;
  munaWord: string;
  indonesianTranslation: string;
  englishTranslation?: string;
  pronunciation?: string;
  dialectRegion?: string;
  partOfSpeech?: string;
  exampleMuna?: string;
  exampleId?: string;
  sourceNote?: string;
  status: string;
  verificationStatus: string;
}

interface SocialModRow {
  id: number;
  content: string;
  postType: string;
  moderationStatus: string;
  createdAt: string;
  authorName: string;
  authorUsername: string;
  authorEmail: string;
}

interface AdminUserRow {
  id: number;
  email: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  role: string;
  isProtected?: boolean;
  postCount?: number;
  replyCount?: number;
  createdAt: string;
  updatedAt: string;
}

export const StudioView: React.FC<StudioViewProps> = ({profile, onNotify}) => {
  const [tab, setTab] = useState<StudioTab>('dashboard');
  const [stats, setStats] = useState<Record<string, number>>({});
  const [logs, setLogs] = useState<Array<{id: number; actorEmail: string; action: string; details: string; createdAt: string}>>([]);
  const [articles, setArticles] = useState<CulturalArticle[]>([]);
  const [socialPosts, setSocialPosts] = useState<SocialModRow[]>([]);
  const [contributions, setContributions] = useState<Array<{contribution: {id: number; title: string; type: string; status: string; content: string}; submitter: {displayName: string}}>>([]);
  const [dictEntries, setDictEntries] = useState<DictRow[]>([]);
  const [reports, setReports] = useState<Array<{id: number; targetType: string; targetId: number; reason: string; status: string}>>([]);
  const [users, setUsers] = useState<AdminUserRow[]>([]);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [editor, setEditor] = useState({
    title: '',
    moduleKey: 'sejarah',
    subcategory: 'Umum',
    summary: '',
    bodyText: '',
    verificationStatus: 'academic_interpretation',
    status: 'published',
    isSacredRestricted: false,
    changeSummary: 'Pembaruan melalui WUNA Studio',
  });

  // Dictionary add/edit form
  const [editingWordId, setEditingWordId] = useState<number | null>(null);
  const [showWordForm, setShowWordForm] = useState(false);
  const [wordForm, setWordForm] = useState({
    munaWord: '',
    indonesianTranslation: '',
    englishTranslation: '',
    pronunciation: '',
    dialectRegion: 'Umum',
    partOfSpeech: 'Nomina',
    exampleMuna: '',
    exampleId: '',
    sourceNote: 'Kurasi WUNA Studio',
    verificationStatus: 'academic_interpretation',
    status: 'approved',
  });

  const canAccess =
    profile && ['super_admin', 'content_admin', 'cultural_editor', 'moderator'].includes(profile.role);

  const loadData = async () => {
    if (!canAccess) return;
    if (tab === 'dashboard') {
      const r = await authFetch('/api/studio/dashboard');
      const d = await r.json();
      setStats(d.stats || {});
      setLogs(d.recentLogs || []);
    } else if (tab === 'articles') {
      const r = await authFetch('/api/studio/articles');
      const d = await r.json();
      setArticles(d.articles || []);
    } else if (tab === 'posts') {
      const r = await authFetch('/api/studio/posts');
      const d = await r.json();
      setSocialPosts(d.posts || []);
    } else if (tab === 'contributions') {
      const r = await authFetch('/api/studio/contributions');
      const d = await r.json();
      setContributions(d.contributions || []);
    } else if (tab === 'dictionary') {
      const r = await authFetch('/api/studio/dictionary');
      const d = await r.json();
      setDictEntries(d.entries || []);
    } else if (tab === 'reports') {
      const r = await authFetch('/api/studio/reports');
      const d = await r.json();
      setReports(d.reports || []);
    } else if (tab === 'users' && profile.role === 'super_admin') {
      const r = await authFetch('/api/studio/users');
      const d = await r.json();
      setUsers(d.users || []);
    }
  };

  useEffect(() => {
    loadData();
  }, [tab, profile?.id]);

  if (!canAccess) {
    return (
      <div className="py-16 text-center space-y-3">
        <h1 className="font-display text-3xl font-bold">WUNA Studio</h1>
        <p className="text-sm font-semibold text-[#6E625A] dark:text-[#D5BEAD]">
          Panel admin ini hanya dapat diakses oleh akun admin/kurator resmi.
        </p>
      </div>
    );
  }

  const saveArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editingId ? `/api/studio/articles/${editingId}` : '/api/studio/articles';
    const method = editingId ? 'PUT' : 'POST';
    const res = await authFetch(url, {method, body: JSON.stringify(editor)});
    const data = await res.json();
    if (!res.ok) {
      onNotify(data.error || 'Gagal menyimpan artikel.');
      return;
    }
    onNotify(editingId ? 'Artikel diperbarui.' : 'Artikel baru tersimpan.');
    setShowEditor(false);
    setEditingId(null);
    loadData();
  };

  const openEditArticle = (a: CulturalArticle) => {
    setEditingId(a.id);
    const bodyText = (a.content || [])
      .map((b) => {
        if (b.type === 'heading') return `## ${b.heading}`;
        if (b.type === 'quote') return `> ${b.text}`;
        if (b.type === 'list') return (b.items || []).map((i) => `- ${i}`).join('\n');
        return b.text || '';
      })
      .join('\n\n');
    setEditor({
      title: a.title,
      moduleKey: a.moduleKey,
      subcategory: a.subcategory,
      summary: a.summary,
      bodyText,
      verificationStatus: a.verificationStatus,
      status: a.status,
      isSacredRestricted: a.isSacredRestricted,
      changeSummary: 'Revisi kuratorial',
    });
    setShowEditor(true);
  };

  const deleteArticle = async (id: number) => {
    const res = await authFetch(`/api/studio/articles/${id}`, {method: 'DELETE'});
    if (res.ok) {
      onNotify('Informasi berhasil dihapus.');
      loadData();
    }
  };

  const saveWord = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editingWordId ? `/api/studio/dictionary/${editingWordId}` : '/api/studio/dictionary';
    const method = editingWordId ? 'PUT' : 'POST';
    const res = await authFetch(url, {method, body: JSON.stringify(wordForm)});
    const data = await res.json();
    if (!res.ok) {
      onNotify(data.error || 'Gagal menyimpan kosakata.');
      return;
    }
    onNotify(editingWordId ? 'Kata kamus diperbarui.' : 'Kata baru ditambahkan ke kamus.');
    setShowWordForm(false);
    setEditingWordId(null);
    loadData();
  };

  const deleteWord = async (id: number) => {
    const res = await authFetch(`/api/studio/dictionary/${id}`, {method: 'DELETE'});
    if (res.ok) {
      onNotify('Kata kamus dihapus.');
      loadData();
    }
  };

  const deleteSocialPost = async (id: number) => {
    const res = await authFetch(`/api/studio/posts/${id}`, {method: 'DELETE'});
    if (res.ok) {
      onNotify('Postingan sosial berhasil dihapus.');
      loadData();
    }
  };

  const downloadBackup = async () => {
    const res = await authFetch('/api/studio/backup');
    if (!res.ok) {
      onNotify('Hanya Super Admin yang dapat mengunduh cadangan.');
      return;
    }
    const data = await res.json();
    const blob = new Blob([JSON.stringify(data, null, 2)], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wuna-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Cadangan JSON berhasil diunduh.');
  };

  return (
    <div className="space-y-6 pb-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#5FA052]">
            <ShieldCheck className="w-4 h-4" />
            Akses Admin Terverifikasi · {profile.email}
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold">WUNA Studio</h1>
          <p className="text-xs font-semibold text-[#6E625A] dark:text-[#D5BEAD]">
            Kontrol penuh dari HP &amp; desktop · Peran aktif: {profile.role}
          </p>
        </div>
        {profile.role === 'super_admin' && (
          <motion.button
            whileTap={{scale: 0.95}}
            onClick={downloadBackup}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#3E241B] text-white text-xs font-extrabold cursor-pointer min-h-[42px] shadow-md"
          >
            <Download className="w-4 h-4" />
            Backup JSON
          </motion.button>
        )}
      </header>

      {/* Mobile-friendly horizontal tab grid */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {([
          {key: 'dashboard', label: 'Ringkasan'},
          {key: 'articles', label: 'Informasi'},
          {key: 'dictionary', label: 'Kamus'},
          {key: 'posts', label: 'Tweet / Sosial'},
          {key: 'contributions', label: 'Kontribusi'},
          {key: 'reports', label: 'Laporan'},
          ...(profile.role === 'super_admin' ? [{key: 'users', label: 'Pengguna & Admin'}] : []),
        ] as Array<{key: StudioTab; label: string}>).map((t) => (
          <motion.button
            key={t.key}
            whileTap={{scale: 0.95}}
            onClick={() => setTab(t.key)}
            className={`px-4 py-2.5 rounded-full text-xs font-extrabold whitespace-nowrap cursor-pointer min-h-[40px] transition ${
              tab === t.key
                ? 'bg-[#7B4F3E] text-white shadow-md'
                : 'bg-white/80 dark:bg-white/10 text-[#6E625A] dark:text-[#E5D2C2]'
            }`}
          >
            {t.label}
          </motion.button>
        ))}
      </div>

      {tab === 'dashboard' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              {label: 'Total Pengguna', val: stats.users ?? 0, icon: Users},
              {label: 'Artikel Terbit', val: stats.published ?? 0, icon: BookOpen},
              {label: 'Posting Sosial', val: stats.posts ?? 0, icon: MessageSquare},
              {label: 'Laporan Terbuka', val: stats.openReports ?? 0, icon: ShieldCheck},
              {label: 'Draft Artikel', val: stats.drafts ?? 0, icon: BookOpen},
              {label: 'Usulan Kamus', val: stats.pendingDictionary ?? 0, icon: BookOpen},
              {label: 'Kontribusi Masuk', val: stats.pendingContributions ?? 0, icon: Users},
              {label: 'Total Pembacaan', val: stats.totalArticleViews ?? 0, icon: Users},
            ].map((s) => (
              <div key={s.label} className="p-4 rounded-[24px] bg-white/88 dark:bg-white/8 border border-white/80 dark:border-white/12 shadow-sm">
                <div className="font-mono-tabular text-2xl font-bold text-[#7B4F3E] dark:text-[#FFE5A3]">{s.val}</div>
                <div className="text-xs font-bold text-[#6E625A] dark:text-[#D5BEAD] mt-0.5">{s.label}</div>
              </div>
            ))}
          </div>

          <section className="space-y-3">
            <h2 className="font-display text-xl font-bold">Aktivitas &amp; Audit Terbaru</h2>
            <div className="divide-y divide-black/8 dark:divide-white/10 bg-white/88 dark:bg-white/8 rounded-[26px] border border-white/80 dark:border-white/12 px-5 text-xs">
              {logs.length === 0 ? (
                <p className="py-6 font-semibold text-[#6E625A]">Belum ada aktivitas admin tercatat.</p>
              ) : (
                logs.map((l) => (
                  <div key={l.id} className="py-3 flex flex-col sm:flex-row sm:justify-between gap-1">
                    <div>
                      <span className="font-extrabold text-[#5FA052]">{l.action}</span> — {l.details}
                      <span className="opacity-70"> ({l.actorEmail})</span>
                    </div>
                    <span className="font-mono-tabular opacity-65 shrink-0">
                      {new Date(l.createdAt).toLocaleString('id-ID')}
                    </span>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      )}

      {tab === 'articles' && (
        <div className="space-y-5">
          <button
            onClick={() => {
              setEditingId(null);
              setEditor({
                title: '',
                moduleKey: 'sejarah',
                subcategory: 'Umum',
                summary: '',
                bodyText: '',
                verificationStatus: 'academic_interpretation',
                status: 'published',
                isSacredRestricted: false,
                changeSummary: 'Artikel baru',
              });
              setShowEditor(true);
            }}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#5FA052] text-white text-xs font-extrabold cursor-pointer min-h-[44px] shadow-md"
          >
            <Plus className="w-4 h-4" />
            Tambah Informasi Baru
          </button>

          {showEditor && (
            <form onSubmit={saveArticle} className="p-5 rounded-[28px] bg-white/92 dark:bg-white/10 space-y-3 text-sm shadow-md">
              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  required
                  value={editor.title}
                  onChange={(e) => setEditor({...editor, title: e.target.value})}
                  placeholder="Judul informasi budaya"
                  className="px-4 py-2.5 rounded-2xl bg-[#F4F0EA] dark:bg-white/10 font-semibold"
                />
                <select
                  value={editor.moduleKey}
                  onChange={(e) => setEditor({...editor, moduleKey: e.target.value})}
                  className="px-4 py-2.5 rounded-2xl bg-[#F4F0EA] dark:bg-white/10 font-semibold"
                >
                  {MODULE_META.map((m) => (
                    <option key={m.key} value={m.key}>{m.labelId}</option>
                  ))}
                </select>
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                <input
                  value={editor.subcategory}
                  onChange={(e) => setEditor({...editor, subcategory: e.target.value})}
                  placeholder="Subkategori"
                  className="px-4 py-2.5 rounded-2xl bg-[#F4F0EA] dark:bg-white/10 font-semibold"
                />
                <select
                  value={editor.verificationStatus}
                  onChange={(e) => setEditor({...editor, verificationStatus: e.target.value})}
                  className="px-4 py-2.5 rounded-2xl bg-[#F4F0EA] dark:bg-white/10 font-semibold"
                >
                  <option value="verified_document">Dokumen Terverifikasi</option>
                  <option value="academic_interpretation">Interpretasi Akademik</option>
                  <option value="oral_tradition">Tradisi Lisan</option>
                  <option value="unverified">Belum Terverifikasi</option>
                </select>
                <select
                  value={editor.status}
                  onChange={(e) => setEditor({...editor, status: e.target.value})}
                  className="px-4 py-2.5 rounded-2xl bg-[#F4F0EA] dark:bg-white/10 font-semibold"
                >
                  <option value="published">Terbit</option>
                  <option value="draft">Draft</option>
                  <option value="scheduled">Terjadwal</option>
                </select>
              </div>
              <textarea
                required
                rows={2}
                value={editor.summary}
                onChange={(e) => setEditor({...editor, summary: e.target.value})}
                placeholder="Ringkasan singkat"
                className="w-full px-4 py-2.5 rounded-2xl bg-[#F4F0EA] dark:bg-white/10 font-semibold"
              />
              <textarea
                required
                rows={5}
                value={editor.bodyText}
                onChange={(e) => setEditor({...editor, bodyText: e.target.value})}
                placeholder="Isi lengkap (pisahkan paragraf dengan baris kosong, ## subjudul, > kutipan, - daftar)"
                className="w-full px-4 py-2.5 rounded-2xl bg-[#F4F0EA] dark:bg-white/10 font-semibold"
              />
              <div className="flex gap-2">
                <button type="submit" className="px-5 py-2.5 rounded-full bg-[#5FA052] text-white text-xs font-extrabold cursor-pointer">
                  Simpan Informasi
                </button>
                <button type="button" onClick={() => setShowEditor(false)} className="px-5 py-2.5 rounded-full bg-[#EFEAE0] dark:bg-white/10 text-xs font-bold cursor-pointer">
                  Batal
                </button>
              </div>
            </form>
          )}

          <div className="divide-y divide-black/8 dark:divide-white/10 bg-white/88 dark:bg-white/8 rounded-[26px] border border-white/80 dark:border-white/12 px-4 sm:px-5">
            {articles.map((a) => (
              <div key={a.id} className="py-3.5 flex items-center justify-between gap-3 text-sm">
                <div className="min-w-0">
                  <div className="font-bold truncate">{a.title}</div>
                  <div className="text-xs font-semibold text-[#6E625A] dark:text-[#D5BEAD]">
                    {a.moduleKey} · {a.status} · {a.viewsCount} dibaca
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button onClick={() => openEditArticle(a)} className="p-2.5 rounded-full bg-[#F4F0EA] dark:bg-white/10 cursor-pointer" title="Edit">
                    <Edit3 className="w-4 h-4" />
                  </button>
                  {['super_admin', 'content_admin'].includes(profile.role) && (
                    <button onClick={() => deleteArticle(a.id)} className="p-2.5 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 cursor-pointer" title="Hapus">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'dictionary' && (
        <div className="space-y-4">
          <button
            onClick={() => {
              setEditingWordId(null);
              setWordForm({
                munaWord: '',
                indonesianTranslation: '',
                englishTranslation: '',
                pronunciation: '',
                dialectRegion: 'Umum',
                partOfSpeech: 'Nomina',
                exampleMuna: '',
                exampleId: '',
                sourceNote: 'Kurasi WUNA Studio',
                verificationStatus: 'academic_interpretation',
                status: 'approved',
              });
              setShowWordForm(true);
            }}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#42A5D8] text-white text-xs font-extrabold cursor-pointer min-h-[44px] shadow-md"
          >
            <Plus className="w-4 h-4" />
            Tambah Kata Baru
          </button>

          {showWordForm && (
            <form onSubmit={saveWord} className="p-5 rounded-[28px] bg-white/92 dark:bg-white/10 space-y-3 text-sm shadow-md">
              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  required
                  value={wordForm.munaWord}
                  onChange={(e) => setWordForm({...wordForm, munaWord: e.target.value})}
                  placeholder="Kata Bahasa Muna"
                  className="px-4 py-2.5 rounded-2xl bg-[#F4F0EA] dark:bg-white/10 font-semibold"
                />
                <input
                  required
                  value={wordForm.indonesianTranslation}
                  onChange={(e) => setWordForm({...wordForm, indonesianTranslation: e.target.value})}
                  placeholder="Arti Bahasa Indonesia"
                  className="px-4 py-2.5 rounded-2xl bg-[#F4F0EA] dark:bg-white/10 font-semibold"
                />
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                <input
                  value={wordForm.pronunciation}
                  onChange={(e) => setWordForm({...wordForm, pronunciation: e.target.value})}
                  placeholder="Pelafalan (mis. /wu.na/)"
                  className="px-4 py-2.5 rounded-2xl bg-[#F4F0EA] dark:bg-white/10 font-semibold"
                />
                <input
                  value={wordForm.dialectRegion}
                  onChange={(e) => setWordForm({...wordForm, dialectRegion: e.target.value})}
                  placeholder="Wilayah dialek"
                  className="px-4 py-2.5 rounded-2xl bg-[#F4F0EA] dark:bg-white/10 font-semibold"
                />
                <select
                  value={wordForm.status}
                  onChange={(e) => setWordForm({...wordForm, status: e.target.value})}
                  className="px-4 py-2.5 rounded-2xl bg-[#F4F0EA] dark:bg-white/10 font-semibold"
                >
                  <option value="approved">Disetujui (Tampil)</option>
                  <option value="pending">Menunggu</option>
                  <option value="rejected">Ditolak</option>
                </select>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  value={wordForm.exampleMuna}
                  onChange={(e) => setWordForm({...wordForm, exampleMuna: e.target.value})}
                  placeholder="Contoh frasa/kalimat Muna"
                  className="px-4 py-2.5 rounded-2xl bg-[#F4F0EA] dark:bg-white/10 font-semibold"
                />
                <input
                  value={wordForm.exampleId}
                  onChange={(e) => setWordForm({...wordForm, exampleId: e.target.value})}
                  placeholder="Terjemahan contoh"
                  className="px-4 py-2.5 rounded-2xl bg-[#F4F0EA] dark:bg-white/10 font-semibold"
                />
              </div>
              <div className="flex gap-2">
                <button type="submit" className="px-5 py-2.5 rounded-full bg-[#42A5D8] text-white text-xs font-extrabold cursor-pointer">
                  {editingWordId ? 'Perbarui Kata' : 'Simpan Kata'}
                </button>
                <button type="button" onClick={() => setShowWordForm(false)} className="px-5 py-2.5 rounded-full bg-[#EFEAE0] dark:bg-white/10 text-xs font-bold cursor-pointer">
                  Batal
                </button>
              </div>
            </form>
          )}

          <div className="divide-y divide-black/8 dark:divide-white/10 bg-white/88 dark:bg-white/8 rounded-[26px] border border-white/80 dark:border-white/12 px-4 sm:px-5 text-xs">
            {dictEntries.map((d) => (
              <div key={d.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <span className="font-display text-base font-bold">{d.munaWord}</span>
                  <span className="opacity-70"> — {d.indonesianTranslation}</span>
                  <div className="text-[11px] font-bold text-[#5FA052]">{d.status}</div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => {
                      setEditingWordId(d.id);
                      setWordForm({
                        munaWord: d.munaWord,
                        indonesianTranslation: d.indonesianTranslation,
                        englishTranslation: d.englishTranslation || '',
                        pronunciation: d.pronunciation || '',
                        dialectRegion: d.dialectRegion || 'Umum',
                        partOfSpeech: d.partOfSpeech || 'Nomina',
                        exampleMuna: d.exampleMuna || '',
                        exampleId: d.exampleId || '',
                        sourceNote: d.sourceNote || 'Kurasi WUNA Studio',
                        verificationStatus: d.verificationStatus || 'academic_interpretation',
                        status: d.status || 'approved',
                      });
                      setShowWordForm(true);
                    }}
                    className="p-2 rounded-full bg-[#F4F0EA] dark:bg-white/10 cursor-pointer"
                    title="Edit kata"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => deleteWord(d.id)}
                    className="p-2 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 cursor-pointer"
                    title="Hapus kata"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'posts' && (
        <div className="space-y-3">
          {socialPosts.length === 0 ? (
            <p className="text-sm font-semibold text-[#6E625A]">Belum ada postingan sosial.</p>
          ) : (
            socialPosts.map((p) => (
              <div key={p.id} className="p-4 rounded-[24px] bg-white/88 dark:bg-white/8 border border-white/80 dark:border-white/12 flex items-start justify-between gap-3 text-sm">
                <div className="min-w-0 space-y-1">
                  <div className="text-xs font-extrabold text-[#7B4F3E] dark:text-[#FFE5A3]">
                    {p.authorName} (@{p.authorUsername}) · {new Date(p.createdAt).toLocaleString('id-ID')}
                  </div>
                  <p className="text-sm leading-relaxed">{p.content}</p>
                </div>
                <button
                  onClick={() => deleteSocialPost(p.id)}
                  className="p-2.5 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 cursor-pointer shrink-0"
                  title="Hapus postingan"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'contributions' && (
        <div className="space-y-3">
          {contributions.length === 0 ? (
            <p className="text-sm font-semibold text-[#6E625A]">Belum ada kontribusi masuk.</p>
          ) : (
            contributions.map((row) => (
              <div key={row.contribution.id} className="p-5 rounded-[24px] bg-white/88 dark:bg-white/8 space-y-2 text-xs">
                <div className="font-bold text-sm">{row.contribution.title}</div>
                <div className="text-[#6E625A]">
                  {row.contribution.type} · oleh {row.submitter.displayName} · status: {row.contribution.status}
                </div>
                <p className="text-sm">{row.contribution.content}</p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {['approved', 'in_review', 'rejected'].map((st) => (
                    <button
                      key={st}
                      onClick={async () => {
                        await authFetch(`/api/studio/contributions/${row.contribution.id}`, {
                          method: 'PATCH',
                          body: JSON.stringify({status: st}),
                        });
                        onNotify(`Status kontribusi diubah ke ${st}.`);
                        loadData();
                      }}
                      className="px-3 py-1.5 rounded-full bg-[#EFEAE0] dark:bg-white/10 font-bold cursor-pointer"
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'reports' && (
        <div className="space-y-3 text-xs">
          {reports.length === 0 ? (
            <p className="font-semibold text-[#6E625A]">Tidak ada laporan moderasi saat ini.</p>
          ) : (
            reports.map((r) => (
              <div key={r.id} className="p-4 rounded-[24px] bg-white/88 dark:bg-white/8 flex flex-wrap justify-between gap-3">
                <div>
                  <div className="font-bold">{r.targetType} #{r.targetId} — {r.reason}</div>
                  <div className="text-[#6E625A]">Status: {r.status}</div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={async () => {
                      await authFetch(`/api/studio/reports/${r.id}`, {
                        method: 'PATCH',
                        body: JSON.stringify({status: 'resolved', removeTargetPost: true}),
                      });
                      loadData();
                    }}
                    className="px-3 py-1.5 rounded-full bg-rose-700 text-white font-bold cursor-pointer"
                  >
                    Tindak &amp; Hapus
                  </button>
                  <button
                    onClick={async () => {
                      await authFetch(`/api/studio/reports/${r.id}`, {
                        method: 'PATCH',
                        body: JSON.stringify({status: 'dismissed'}),
                      });
                      loadData();
                    }}
                    className="px-3 py-1.5 rounded-full bg-[#EFEAE0] dark:bg-white/10 font-bold cursor-pointer"
                  >
                    Abaikan
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'users' && profile.role === 'super_admin' && (
        <div className="space-y-4">
          <div className="p-4 rounded-[22px] bg-[#E6F4E3]/90 dark:bg-[#5FA052]/20 text-xs font-semibold text-[#264D34] dark:text-[#C5F0BD]">
            Keamanan Akun: WUNA menggunakan login Google (Firebase Auth), sehingga password pengguna <strong>tidak pernah disimpan atau ditampilkan</strong> di server demi melindungi privasi semua anggota. Anda tetap memiliki kendali penuh atas peran, aktivitas, dan moderasi.
          </div>
          <div className="divide-y divide-black/8 dark:divide-white/10 bg-white/88 dark:bg-white/8 rounded-[26px] border border-white/80 dark:border-white/12 px-4 sm:px-5 text-xs">
            {users.map((u) => (
              <div key={u.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-[#7B4F3E] text-white flex items-center justify-center font-display font-bold overflow-hidden shrink-0">
                    {u.avatarUrl ? <img src={u.avatarUrl} alt={u.displayName} className="w-full h-full object-cover" /> : u.displayName.slice(0, 1).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-sm truncate">
                      {u.displayName}
                      {u.isProtected && (
                        <span className="ml-2 text-[10px] font-extrabold text-[#5FA052]">Admin Utama</span>
                      )}
                    </div>
                    <div className="text-[#6E625A] dark:text-[#D5BEAD] truncate">{u.email}</div>
                    <div className="text-[11px] opacity-75 font-mono-tabular">
                      {u.postCount || 0} pos · {u.replyCount || 0} balasan · aktif {new Date(u.updatedAt).toLocaleDateString('id-ID')}
                    </div>
                  </div>
                </div>
                <select
                  value={u.role}
                  disabled={!!u.isProtected}
                  onChange={async (e) => {
                    const res = await authFetch(`/api/studio/users/${u.id}/role`, {
                      method: 'PATCH',
                      body: JSON.stringify({role: e.target.value}),
                    });
                    const data = await res.json();
                    if (!res.ok) {
                      onNotify(data.error || 'Gagal memperbarui peran.');
                      return;
                    }
                    onNotify(`Peran ${u.displayName} diubah menjadi ${e.target.value}.`);
                    loadData();
                  }}
                  className="px-3 py-2 rounded-xl bg-[#F4F0EA] dark:bg-white/10 font-bold disabled:opacity-60"
                >
                  <option value="user">Pengguna Biasa</option>
                  <option value="research_contributor">Kontributor Riset</option>
                  <option value="moderator">Moderator</option>
                  <option value="cultural_editor">Editor Budaya</option>
                  <option value="content_admin">Admin Konten</option>
                  <option value="super_admin">Super Admin</option>
                </select>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
