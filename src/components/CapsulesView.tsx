import React, {useEffect, useState} from 'react';
import {type ArchiveCapsule, VERIFICATION_LABELS} from '../types/wuna.ts';
import {ResilientImage} from './ResilientImage.tsx';

export const CapsulesView: React.FC = () => {
  const [capsules, setCapsules] = useState<ArchiveCapsule[]>([]);
  const [loading, setLoading] = useState(true);
  const [sliderMap, setSliderMap] = useState<Record<number, number>>({});

  useEffect(() => {
    fetch('/api/capsules')
      .then((r) => r.json())
      .then((d) => setCapsules(d.capsules || []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="h-80 rounded-3xl bg-[#EFEAE0] dark:bg-[#293029] animate-pulse" />;
  }

  return (
    <div className="space-y-10 pb-16">
      <header className="space-y-2">
        <h1 className="text-3xl sm:text-4xl font-medium text-[#242923] dark:text-[#F1E9DC]">
          WUNA Time Capsule
        </h1>
        <p className="text-sm sm:text-base text-[#525C54] dark:text-[#C5CFC7] max-w-2xl">
          Arsip kenangan budaya, perbandingan visual masa lalu dan masa kini, beserta keterangan pemilik dan izin penggunaan materi.
        </p>
      </header>

      <div className="space-y-10">
        {capsules.map((cap) => {
          const split = sliderMap[cap.id] ?? 50;
          return (
            <section
              key={cap.id}
              className="grid lg:grid-cols-12 gap-8 items-center bg-white dark:bg-[#202520] p-5 sm:p-7 rounded-3xl border border-[#263D32]/10 dark:border-[#D9E2D8]/10"
            >
              <div className="lg:col-span-7 space-y-3">
                <div className="relative aspect-[16/10] rounded-2xl overflow-hidden bg-[#242923] select-none">
                  {/* After layer */}
                  <ResilientImage
                    src={cap.compareImageUrl || cap.imageUrl}
                    alt={`${cap.title} - ${cap.compareLabelAfter}`}
                    className="w-full h-full object-cover"
                  />
                  {/* Before layer clipped */}
                  <div
                    className="absolute inset-0 overflow-hidden"
                    style={{clipPath: `inset(0 ${100 - split}% 0 0)`}}
                  >
                    <ResilientImage
                      src={cap.imageUrl}
                      alt={`${cap.title} - ${cap.compareLabelBefore}`}
                      className="w-full h-full object-cover sepia-[0.45] contrast-[0.95]"
                    />
                  </div>
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-[#F1E9DC]"
                    style={{left: `${split}%`}}
                  />
                  <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded bg-black/65 text-[11px] text-[#F1E9DC]">
                    {cap.compareLabelBefore}
                  </div>
                  <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded bg-black/65 text-[11px] text-[#F1E9DC]">
                    {cap.compareLabelAfter}
                  </div>
                </div>
                <label className="flex items-center gap-3 text-xs text-[#525C54] dark:text-[#B8C2B8]">
                  <span>Geser perbandingan</span>
                  <input
                    type="range"
                    min={5}
                    max={95}
                    value={split}
                    onChange={(e) =>
                      setSliderMap((prev) => ({...prev, [cap.id]: Number(e.target.value)}))
                    }
                    className="flex-1 accent-[#263D32]"
                  />
                </label>
              </div>

              <div className="lg:col-span-5 space-y-4">
                <div className="text-xs text-[#525C54] dark:text-[#B8C2B8]">
                  <span>{cap.category}</span>
                  <span aria-hidden="true"> · </span>
                  <span className={VERIFICATION_LABELS[cap.verificationStatus]?.tone}>
                    {VERIFICATION_LABELS[cap.verificationStatus]?.id}
                  </span>
                </div>
                <h2 className="text-2xl font-medium text-[#242923] dark:text-[#F1E9DC]">{cap.title}</h2>
                <p className="text-sm leading-relaxed text-[#525C54] dark:text-[#C5CFC7]">{cap.description}</p>
                <dl className="divide-y divide-[#263D32]/10 dark:divide-[#D9E2D8]/10 text-xs pt-2">
                  <div className="py-2 flex justify-between gap-4">
                    <dt className="text-[#525C54] dark:text-[#B8C2B8]">Periode</dt>
                    <dd className="font-medium text-right">{cap.yearRange}</dd>
                  </div>
                  <div className="py-2 flex justify-between gap-4">
                    <dt className="text-[#525C54] dark:text-[#B8C2B8]">Sumber / Pemilik</dt>
                    <dd className="text-right">{cap.ownerOrSource}</dd>
                  </div>
                  <div className="py-2 flex justify-between gap-4">
                    <dt className="text-[#525C54] dark:text-[#B8C2B8]">Izin & Hak</dt>
                    <dd className="text-right">{cap.rightsPermission}</dd>
                  </div>
                </dl>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
