import React, {useEffect, useState} from 'react';
import {type UserProfile} from '../types/wuna.ts';
import {authFetch} from '../lib/firebase.ts';

interface ContributionRow {
  id: number;
  type: string;
  title: string;
  status: string;
  reviewerNote: string;
  createdAt: string;
}

interface ContributeViewProps {
  profile: UserProfile | null;
  onRequireAuth: () => void;
  onNotify: (msg: string) => void;
}

export const ContributeView: React.FC<ContributeViewProps> = ({
  profile,
  onRequireAuth,
  onNotify,
}) => {
  const [mine, setMine] = useState<ContributionRow[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    type: 'cerita_rakyat',
    title: '',
    content: '',
    sourceNote: '',
    attributionName: '',
    rightsConsent: false,
  });

  const loadMine = async () => {
    if (!profile) return;
    const res = await authFetch('/api/contributions/mine');
    const data = await res.json();
    setMine(data.contributions || []);
  };

  useEffect(() => {
    loadMine();
  }, [profile?.id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) {
      onRequireAuth();
      return;
    }
    setSubmitting(true);
    try {
      const res = await authFetch('/api/contributions', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengirim kontribusi.');
      onNotify('Kontribusi masuk antrean pemeriksaan kurator WUNA.');
      setForm({
        type: 'cerita_rakyat',
        title: '',
        content: '',
        sourceNote: '',
        attributionName: '',
        rightsConsent: false,
      });
      loadMine();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal mengirim kontribusi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8 pb-16">
      <header className="space-y-2">
        <h1 className="text-3xl sm:text-4xl font-medium text-[#242923] dark:text-[#F1E9DC]">
          Kontribusi Masyarakat
        </h1>
        <p className="text-sm text-[#525C54] dark:text-[#C5CFC7] max-w-2xl">
          Ajukan dokumentasi sejarah desa, cerita rakyat, kosakata, catatan wawancara, atau koreksi artikel. Seluruh pengajuan melalui tinjauan editor sebelum diterbitkan.
        </p>
      </header>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 p-6 rounded-3xl bg-white dark:bg-[#202520] border border-[#263D32]/10 dark:border-[#D9E2D8]/10 space-y-4 text-sm"
        >
          <div className="grid sm:grid-cols-2 gap-4">
            <label className="space-y-1">
              <span className="text-xs text-[#525C54] dark:text-[#B8C2B8]">Jenis Kontribusi</span>
              <select
                value={form.type}
                onChange={(e) => setForm({...form, type: e.target.value})}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F3EC] dark:bg-[#293029] border border-[#263D32]/15 dark:border-[#D9E2D8]/15"
              >
                <option value="kosakata">Kosakata Muna</option>
                <option value="cerita_rakyat">Cerita Rakyat / Legenda</option>
                <option value="tradisi">Tradisi & Adat</option>
                <option value="sejarah_desa">Sejarah Desa</option>
                <option value="wawancara">Wawancara Tokoh</option>
                <option value="foto_lama">Catatan Foto Lama</option>
                <option value="koreksi">Koreksi Artikel</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-xs text-[#525C54] dark:text-[#B8C2B8]">Nama Atribusi</span>
              <input
                value={form.attributionName}
                onChange={(e) => setForm({...form, attributionName: e.target.value})}
                placeholder={profile?.displayName || 'Nama narasumber / pengirim'}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F3EC] dark:bg-[#293029] border border-[#263D32]/15 dark:border-[#D9E2D8]/15"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-xs text-[#525C54] dark:text-[#B8C2B8]">Judul *</span>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({...form, title: e.target.value})}
              placeholder="Contoh: Variasi ungkapan tradisional di Desa..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F3EC] dark:bg-[#293029] border border-[#263D32]/15 dark:border-[#D9E2D8]/15"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs text-[#525C54] dark:text-[#B8C2B8]">Isi Dokumentasi *</span>
            <textarea
              required
              rows={5}
              value={form.content}
              onChange={(e) => setForm({...form, content: e.target.value})}
              placeholder="Tuliskan isi dokumentasi secara jelas. Tandai jika merupakan tuturan lisan."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F3EC] dark:bg-[#293029] border border-[#263D32]/15 dark:border-[#D9E2D8]/15"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs text-[#525C54] dark:text-[#B8C2B8]">Sumber Referensi / Narasumber *</span>
            <input
              required
              value={form.sourceNote}
              onChange={(e) => setForm({...form, sourceNote: e.target.value})}
              placeholder="Buku, arsip, lokasi, atau nama narasumber yang memberi izin"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F3EC] dark:bg-[#293029] border border-[#263D32]/15 dark:border-[#D9E2D8]/15"
            />
          </label>

          <label className="flex items-start gap-2.5 text-xs text-[#525C54] dark:text-[#C5CFC7] cursor-pointer">
            <input
              type="checkbox"
              required
              checked={form.rightsConsent}
              onChange={(e) => setForm({...form, rightsConsent: e.target.checked})}
              className="mt-0.5 accent-[#263D32]"
            />
            <span>
              Saya menyatakan memiliki izin untuk membagikan materi ini, memahami bahwa atribusi pemilik hak cipta akan dicantumkan, dan menyetujui peninjauan kurator sebelum publikasi.
            </span>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-full bg-[#263D32] dark:bg-[#F1E9DC] text-[#F1E9DC] dark:text-[#242923] font-medium cursor-pointer disabled:opacity-50 min-h-[44px]"
          >
            {profile ? (submitting ? 'Mengirim...' : 'Ajukan ke Antrean Kurasi') : 'Masuk untuk Mengirim Kontribusi'}
          </button>
        </form>

        <aside className="lg:col-span-5 p-6 rounded-3xl bg-[#EFEAE0]/60 dark:bg-[#202520] border border-[#263D32]/10 dark:border-[#D9E2D8]/10 space-y-4">
          <h2 className="text-xl font-medium">Status Pengajuan Saya</h2>
          {!profile ? (
            <p className="text-xs text-[#525C54] dark:text-[#B8C2B8]">
              Masuk untuk melihat riwayat kontribusi Anda.
            </p>
          ) : mine.length === 0 ? (
            <p className="text-xs text-[#525C54] dark:text-[#B8C2B8]">
              Belum ada kontribusi yang dikirim.
            </p>
          ) : (
            <ul className="divide-y divide-[#263D32]/10 dark:divide-[#D9E2D8]/10 text-xs">
              {mine.map((c) => (
                <li key={c.id} className="py-3 space-y-1">
                  <div className="font-medium text-sm">{c.title}</div>
                  <div className="text-[#525C54] dark:text-[#B8C2B8]">
                    {c.type} · status: <span className="font-semibold">{c.status}</span>
                  </div>
                  {c.reviewerNote && <p className="italic text-[#B69A72]">Catatan editor: {c.reviewerNote}</p>}
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </div>
  );
};
