import React, {useEffect, useState} from 'react';
import {Share2, CheckCircle2} from 'lucide-react';
import {type UserProfile} from '../types/wuna.ts';
import {authFetch} from '../lib/firebase.ts';
import {WunaBrandMark} from './WunaIcons.tsx';

interface Stamp {
  id: number;
  itemType: string;
  itemKey: string;
  itemTitle: string;
  stampedAt: string;
}

interface PassportViewProps {
  profile: UserProfile | null;
  onRequireAuth: () => void;
  onNotify: (msg: string) => void;
}

export const PassportView: React.FC<PassportViewProps> = ({profile, onRequireAuth, onNotify}) => {
  const [stamps, setStamps] = useState<Stamp[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setLoading(true);
    authFetch('/api/passport')
      .then((r) => r.json())
      .then((d) => setStamps(d.stamps || []))
      .finally(() => setLoading(false));
  }, [profile?.id]);

  const handleShare = async () => {
    const summary = `WUNA Passport — ${profile?.displayName} (@${profile?.username}): ${stamps.length} jejak eksplorasi budaya Muna telah dicatat.`;
    if (navigator.share) {
      try {
        await navigator.share({title: 'WUNA Passport', text: summary});
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    await navigator.clipboard?.writeText(summary);
    onNotify('Ringkasan WUNA Passport disalin ke papan klip.');
  };

  if (!profile) {
    return (
      <div className="py-16 text-center space-y-4">
        <h1 className="text-3xl font-medium">WUNA Passport</h1>
        <p className="text-sm text-[#525C54] dark:text-[#B8C2B8] max-w-md mx-auto">
          Masuk untuk mencatat lokasi budaya, koleksi museum, artikel, dan kelas Academy yang telah Anda pelajari tanpa pelacakan GPS otomatis.
        </p>
        <button
          onClick={onRequireAuth}
          className="px-6 py-3 rounded-full bg-[#263D32] text-[#F1E9DC] text-sm font-medium cursor-pointer"
        >
          Masuk dengan Google
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-16">
      <header className="space-y-2">
        <h1 className="text-3xl sm:text-4xl font-medium text-[#242923] dark:text-[#F1E9DC]">
          WUNA Passport
        </h1>
        <p className="text-sm text-[#525C54] dark:text-[#C5CFC7]">
          Kartu perjalanan budaya digital Anda. Hanya mencatat item yang Anda tandai secara sukarela.
        </p>
      </header>

      <div className="rounded-3xl bg-[#263D32] text-[#F1E9DC] p-7 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6 shadow-lg">
        <div className="flex items-center gap-4">
          <WunaBrandMark className="w-14 h-14 shrink-0" />
          <div>
            <p className="text-xs text-[#B69A72]">Pemegang Paspor Budaya</p>
            <h2 className="font-serif-editorial text-2xl font-medium">{profile.displayName}</h2>
            <p className="text-xs text-[#F1E9DC]/80">@{profile.username}</p>
          </div>
        </div>
        <div className="flex items-center gap-6">
          <div>
            <div className="font-mono-tabular text-3xl font-medium">{stamps.length}</div>
            <div className="text-xs text-[#F1E9DC]/75">Jejak Tercatat</div>
          </div>
          <button
            onClick={handleShare}
            className="inline-flex items-center gap-2 rounded-full bg-[#F1E9DC] text-[#242923] px-4 py-2.5 text-xs font-medium cursor-pointer min-h-[40px]"
          >
            <Share2 className="w-4 h-4" />
            Bagikan
          </button>
        </div>
      </div>

      <section className="space-y-4">
        <h3 className="text-xl font-medium">Koleksi Stempel</h3>
        {loading ? (
          <div className="h-28 rounded-2xl bg-[#EFEAE0] dark:bg-[#293029] animate-pulse" />
        ) : stamps.length === 0 ? (
          <div className="py-12 text-center rounded-2xl border border-dashed border-[#263D32]/20 dark:border-[#D9E2D8]/20 text-sm text-[#525C54]">
            Belum ada stempel tercatat. Tandai artikel di Eksplorasi, koleksi di Museum 3D, titik di Atlas, atau selesaikan kuis di Academy.
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {stamps.map((s) => (
              <div
                key={s.id}
                className="p-4 rounded-2xl bg-white dark:bg-[#202520] border border-[#263D32]/10 dark:border-[#D9E2D8]/10 flex items-start gap-3"
              >
                <CheckCircle2 className="w-5 h-5 text-[#B69A72] mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[11px] uppercase text-[#525C54] dark:text-[#B8C2B8]">
                    {s.itemType}
                  </div>
                  <div className="font-serif-editorial text-base font-medium leading-snug">
                    {s.itemTitle}
                  </div>
                  <div className="text-[11px] font-mono-tabular text-[#525C54] dark:text-[#B8C2B8] mt-1">
                    {new Date(s.stampedAt).toLocaleDateString('id-ID')}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
