import React, {useEffect, useState} from 'react';
import {CheckCircle2, Square, Volume2} from 'lucide-react';
import {type MuseumArtifact, VERIFICATION_LABELS} from '../types/wuna.ts';
import {Museum3DViewer} from './Museum3DViewer.tsx';
import {ResilientImage} from './ResilientImage.tsx';
import {authFetch} from '../lib/firebase.ts';

interface MuseumViewProps {
  isAuthenticated: boolean;
  onRequireAuth: () => void;
  onNotify: (msg: string) => void;
}

export const MuseumView: React.FC<MuseumViewProps> = ({
  isAuthenticated,
  onRequireAuth,
  onNotify,
}) => {
  const [artifacts, setArtifacts] = useState<MuseumArtifact[]>([]);
  const [selected, setSelected] = useState<MuseumArtifact | null>(null);
  const [loading, setLoading] = useState(true);
  const [stampedKeys, setStampedKeys] = useState<Set<string>>(new Set());
  const [speaking, setSpeaking] = useState(false);

  const stopSpeech = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  };

  useEffect(() => {
    fetch('/api/museum')
      .then((r) => r.json())
      .then((d) => {
        const list = d.artifacts || [];
        setArtifacts(list);
        setSelected(list[0] || null);
      })
      .finally(() => setLoading(false));
    return () => stopSpeech();
  }, []);

  const toggleNarrate = (art: MuseumArtifact) => {
    if (speaking) {
      stopSpeech();
      return;
    }
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      onNotify('Perangkat ini belum mendukung narasi suara.');
      return;
    }
    const text = `${art.title}. ${art.description} Berasal dari ${art.originLocation}, periode ${art.period}, berbahan ${art.material}.`;
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'id-ID';
    utter.rate = 0.9;
    utter.pitch = 1.06;
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  const handleStamp = async (art: MuseumArtifact) => {
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }
    const res = await authFetch('/api/passport/stamp', {
      method: 'POST',
      body: JSON.stringify({
        itemType: 'artifact',
        itemKey: art.accessionNumber,
        itemTitle: art.title,
      }),
    });
    if (res.ok) {
      setStampedKeys((prev) => new Set(prev).add(art.accessionNumber));
      onNotify(`Koleksi ${art.accessionNumber} tercatat di WUNA Passport.`);
    }
  };

  if (loading) {
    return <div className="h-96 rounded-[32px] liquid-glass animate-pulse" />;
  }

  return (
    <div className="space-y-8 pb-16">
      <header className="space-y-1.5">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#2C211C] dark:text-[#FFF6EB]">
          Museum Digital WUNA
        </h1>
        <p className="text-sm text-[#5A4D45] dark:text-[#D5BEAD] max-w-2xl">
          Putar detail artefak 3D, dengarkan kisah di balik koleksinya, dan pelajari asal-usul serta bahan pembuatannya.
        </p>
      </header>

      {selected && (
        <section className="space-y-6">
          <Museum3DViewer modelType={selected.modelType} title={selected.title} />

          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 p-6 rounded-[30px] liquid-glass-strong space-y-4">
              <div className="text-xs text-[#6E625A] dark:text-[#D5BEAD]">
                <span className="font-mono-tabular font-bold">{selected.accessionNumber}</span>
                <span aria-hidden="true"> · </span>
                <span>{selected.category}</span>
                <span aria-hidden="true"> · </span>
                <span className={VERIFICATION_LABELS[selected.verificationStatus]?.tone}>
                  {VERIFICATION_LABELS[selected.verificationStatus]?.id}
                </span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#2C211C] dark:text-[#FFF6EB]">
                {selected.title}
              </h2>
              <p className="text-sm leading-relaxed text-[#4E423B] dark:text-[#EEDDCB]">
                {selected.description}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  onClick={() => handleStamp(selected)}
                  className="inline-flex items-center gap-2 rounded-full bg-[#7B4F3E] text-white px-5 py-2.5 text-sm font-bold cursor-pointer min-h-[44px] shadow-sm active:scale-95 transition"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {stampedKeys.has(selected.accessionNumber) ? 'Sudah Dikunjungi' : 'Catat di Passport'}
                </button>
                <button
                  onClick={() => toggleNarrate(selected)}
                  className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold cursor-pointer min-h-[44px] shadow-sm active:scale-95 transition ${
                    speaking ? 'bg-rose-600 text-white' : 'bg-[#5FA052] text-white'
                  }`}
                >
                  {speaking ? <Square className="w-3.5 h-3.5 fill-current" /> : <Volume2 className="w-4 h-4" />}
                  {speaking ? 'Berhenti' : 'Dengarkan Kisah'}
                </button>
              </div>
            </div>

            <dl className="lg:col-span-5 divide-y divide-black/8 dark:divide-white/10 liquid-glass-strong rounded-[30px] px-5 py-2 text-xs">
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-[#6E625A] dark:text-[#D5BEAD]">Periode</dt>
                <dd className="font-bold text-right">{selected.period}</dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-[#6E625A] dark:text-[#D5BEAD]">Material</dt>
                <dd className="font-bold text-right">{selected.material}</dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-[#6E625A] dark:text-[#D5BEAD]">Dimensi Studi</dt>
                <dd className="font-mono-tabular text-right">{selected.dimensions}</dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-[#6E625A] dark:text-[#D5BEAD]">Asal</dt>
                <dd className="font-bold text-right">{selected.originLocation}</dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-[#6E625A] dark:text-[#D5BEAD]">Sumber</dt>
                <dd className="text-right max-w-[260px]">{selected.provenance}</dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-[#6E625A] dark:text-[#D5BEAD]">Hak Penggunaan</dt>
                <dd className="text-right max-w-[260px]">{selected.rightsInfo}</dd>
              </div>
            </dl>
          </div>
        </section>
      )}

      <section className="space-y-4">
        <h3 className="font-display text-xl font-bold text-[#2C211C] dark:text-[#FFF6EB]">
          Koleksi Ruang Pamer
        </h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {artifacts.map((art) => (
            <button
              key={art.id}
              onClick={() => {
                stopSpeech();
                setSelected(art);
              }}
              className={`text-left rounded-[26px] overflow-hidden border transition cursor-pointer liquid-glass-strong active:scale-97 ${
                selected?.id === art.id
                  ? 'border-[#5FA052] ring-2 ring-[#5FA052]/40'
                  : 'border-white/70 dark:border-white/10 hover:border-[#7B4F3E]/50'
              }`}
            >
              <div className="aspect-[4/3] overflow-hidden bg-[#EFEAE0] dark:bg-[#293029]">
                <ResilientImage src={art.imageUrl} alt={art.title} className="w-full h-full object-cover" fallbackIcon="museum" />
              </div>
              <div className="p-4 space-y-1">
                <div className="font-mono-tabular text-[11px] text-[#6E625A] dark:text-[#D5BEAD]">
                  {art.accessionNumber}
                </div>
                <div className="font-display text-sm font-bold leading-snug line-clamp-2 text-[#2C211C] dark:text-[#FFF6EB]">
                  {art.title}
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
