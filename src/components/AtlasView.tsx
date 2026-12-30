import React, {useEffect, useRef, useState} from 'react';
import L from 'leaflet';
import {CheckCircle2, MapPin} from 'lucide-react';
import {type AtlasLocation, VERIFICATION_LABELS} from '../types/wuna.ts';
import {ResilientImage} from './ResilientImage.tsx';
import {authFetch} from '../lib/firebase.ts';

interface AtlasViewProps {
  isAuthenticated: boolean;
  onRequireAuth: () => void;
  onNotify: (msg: string) => void;
}

const CATS = [
  {key: 'all', label: 'Semua Titik'},
  {key: 'wisata', label: 'Wisata Alam'},
  {key: 'situs_sejarah', label: 'Situs Sejarah'},
  {key: 'desa_adat', label: 'Kota & Kawasan'},
  {key: 'bahasa_dialek', label: 'Sebaran Dialek'},
];

export const AtlasView: React.FC<AtlasViewProps> = ({
  isAuthenticated,
  onRequireAuth,
  onNotify,
}) => {
  const [category, setCategory] = useState('all');
  const [locations, setLocations] = useState<AtlasLocation[]>([]);
  const [selected, setSelected] = useState<AtlasLocation | null>(null);
  const [loading, setLoading] = useState(true);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    setLoading(true);
    const params = category !== 'all' ? `?category=${encodeURIComponent(category)}` : '';
    fetch(`/api/locations${params}`)
      .then((r) => r.json())
      .then((d) => {
        const list = d.locations || [];
        setLocations(list);
        if (list.length && (!selected || !list.some((x: AtlasLocation) => x.id === selected.id))) {
          setSelected(list[0]);
        }
      })
      .finally(() => setLoading(false));
  }, [category]);

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;
    const map = L.map(mapContainerRef.current, {
      center: [-4.915, 122.65],
      zoom: 10,
      scrollWheelZoom: false,
    });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 18,
    }).addTo(map);
    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!layerGroupRef.current || !mapRef.current) return;
    layerGroupRef.current.clearLayers();

    locations.forEach((loc) => {
      const isSelected = selected?.id === loc.id;
      const color =
        loc.category === 'situs_sejarah'
          ? '#B69A72'
          : loc.category === 'bahasa_dialek'
          ? '#52735E'
          : '#263D32';

      const marker = L.circleMarker([loc.latitude, loc.longitude], {
        radius: isSelected ? 11 : 8,
        fillColor: color,
        color: '#F1E9DC',
        weight: isSelected ? 3 : 2,
        opacity: 1,
        fillOpacity: 0.92,
      });
      marker.bindTooltip(loc.name, {direction: 'top', offset: [0, -8]});
      marker.on('click', () => {
        setSelected(loc);
        mapRef.current?.panTo([loc.latitude, loc.longitude], {animate: true});
      });
      marker.addTo(layerGroupRef.current!);
    });
  }, [locations, selected]);

  const handleSelectList = (loc: AtlasLocation) => {
    setSelected(loc);
    mapRef.current?.flyTo([loc.latitude, loc.longitude], 12, {duration: 0.6});
  };

  const handleStamp = async (loc: AtlasLocation) => {
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }
    const res = await authFetch('/api/passport/stamp', {
      method: 'POST',
      body: JSON.stringify({
        itemType: 'location',
        itemKey: `loc_${loc.id}`,
        itemTitle: loc.name,
      }),
    });
    if (res.ok) onNotify(`${loc.name} dicatat di WUNA Passport Anda.`);
  };

  return (
    <div className="space-y-8 pb-16">
      <header className="space-y-2">
        <h1 className="text-3xl sm:text-4xl font-medium text-[#242923] dark:text-[#F1E9DC]">
          WUNA Atlas — Peta Budaya Pulau Muna
        </h1>
        <p className="text-sm text-[#525C54] dark:text-[#C5CFC7] max-w-2xl">
          Eksplorasi destinasi wisata, situs sejarah, kawasan permukiman, dan sebaran variasi dialek tanpa melacak lokasi perangkat Anda.
        </p>
      </header>

      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {CATS.map((c) => (
          <button
            key={c.key}
            onClick={() => setCategory(c.key)}
            className={`px-3.5 py-2 rounded-full text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] ${
              category === c.key
                ? 'bg-[#263D32] text-[#F1E9DC] dark:bg-[#F1E9DC] dark:text-[#242923]'
                : 'bg-[#EFEAE0] dark:bg-[#202520] text-[#525C54] dark:text-[#C5CFC7]'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-4">
          <div
            ref={mapContainerRef}
            className="w-full h-[380px] sm:h-[460px] rounded-3xl overflow-hidden border border-[#263D32]/15 dark:border-[#D9E2D8]/15 shadow-sm"
          />
          <div className="grid sm:grid-cols-2 gap-3">
            {loading
              ? [1, 2].map((i) => <div key={i} className="h-20 rounded-2xl bg-[#EFEAE0] dark:bg-[#293029] animate-pulse" />)
              : locations.map((loc) => (
                  <button
                    key={loc.id}
                    onClick={() => handleSelectList(loc)}
                    className={`p-3.5 rounded-2xl text-left border transition cursor-pointer flex items-start gap-3 ${
                      selected?.id === loc.id
                        ? 'bg-white dark:bg-[#202520] border-[#263D32] dark:border-[#B69A72]'
                        : 'bg-white/70 dark:bg-[#202520]/70 border-[#263D32]/10 dark:border-[#D9E2D8]/10 hover:border-[#B69A72]/60'
                    }`}
                  >
                    <MapPin className="w-4 h-4 text-[#B69A72] mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate">{loc.name}</div>
                      <div className="text-xs text-[#525C54] dark:text-[#B8C2B8] truncate">{loc.district}</div>
                    </div>
                  </button>
                ))}
          </div>
        </div>

        <div className="lg:col-span-5">
          {selected ? (
            <div className="rounded-3xl overflow-hidden bg-white dark:bg-[#202520] border border-[#263D32]/10 dark:border-[#D9E2D8]/10">
              <div className="aspect-[16/10] bg-[#EFEAE0] dark:bg-[#293029]">
                <ResilientImage src={selected.imageUrl} alt={selected.name} className="w-full h-full object-cover" fallbackIcon="atlas" />
              </div>
              <div className="p-6 space-y-4">
                <div className="text-xs text-[#525C54] dark:text-[#B8C2B8]">
                  <span>{selected.district}</span>
                  <span aria-hidden="true"> · </span>
                  <span className={VERIFICATION_LABELS[selected.verificationStatus]?.tone}>
                    {VERIFICATION_LABELS[selected.verificationStatus]?.id}
                  </span>
                </div>
                <h2 className="text-2xl font-medium text-[#242923] dark:text-[#F1E9DC]">{selected.name}</h2>
                <p className="text-sm leading-relaxed text-[#525C54] dark:text-[#C5CFC7]">{selected.description}</p>
                <dl className="divide-y divide-[#263D32]/10 dark:divide-[#D9E2D8]/10 text-xs">
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[#525C54] dark:text-[#B8C2B8]">Koordinat</dt>
                    <dd className="font-mono-tabular">
                      {selected.latitude.toFixed(4)}, {selected.longitude.toFixed(4)}
                    </dd>
                  </div>
                  <div className="py-2.5 space-y-0.5">
                    <dt className="text-[#525C54] dark:text-[#B8C2B8]">Akses & Panduan</dt>
                    <dd>{selected.accessInfo}</dd>
                  </div>
                  <div className="py-2.5 space-y-0.5">
                    <dt className="text-[#525C54] dark:text-[#B8C2B8]">Fasilitas</dt>
                    <dd>{selected.facilities}</dd>
                  </div>
                  <div className="py-2.5 space-y-0.5">
                    <dt className="text-[#525C54] dark:text-[#B8C2B8]">Sumber</dt>
                    <dd className="italic">{selected.sourceNote}</dd>
                  </div>
                </dl>
                <button
                  onClick={() => handleStamp(selected)}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#263D32] dark:bg-[#F1E9DC] text-[#F1E9DC] dark:text-[#242923] py-3 text-sm font-medium cursor-pointer min-h-[44px]"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Tandai Pernah Dipelajari di Passport
                </button>
              </div>
            </div>
          ) : (
            <div className="p-8 rounded-2xl border border-dashed border-[#263D32]/20 text-center text-sm text-[#525C54]">
              Pilih salah satu titik di peta untuk melihat detail lokasi.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
