import React from 'react';
import {type LangCode} from '../lib/i18n.ts';
import {FALLBACK_IMAGES} from '../types/wuna.ts';
import {ResilientImage} from './ResilientImage.tsx';

interface WorldViewProps {
  lang: LangCode;
  onChangeLang: (lang: LangCode) => void;
}

export const WorldView: React.FC<WorldViewProps> = ({lang, onChangeLang}) => {
  return (
    <div className="space-y-10 pb-16">
      <header className="space-y-3">
        <h1 className="text-3xl sm:text-4xl font-medium text-[#242923] dark:text-[#F1E9DC]">
          WUNA World
        </h1>
        <p className="text-sm sm:text-base text-[#525C54] dark:text-[#C5CFC7] max-w-2xl">
          Memperkenalkan warisan budaya Muna kepada masyarakat internasional sambil mempertahankan istilah asli Muna dan konteks kulturalnya.
        </p>
        <div className="flex items-center gap-2 pt-2">
          {([
            {key: 'id', label: 'Bahasa Indonesia'},
            {key: 'en', label: 'English'},
            {key: 'muna', label: 'Wamba Wuna (Istilah Asli)'},
          ] as const).map((opt) => (
            <button
              key={opt.key}
              onClick={() => onChangeLang(opt.key)}
              className={`px-4 py-2 rounded-full text-xs font-medium cursor-pointer min-h-[40px] ${
                lang === opt.key
                  ? 'bg-[#263D32] text-[#F1E9DC] dark:bg-[#F1E9DC] dark:text-[#242923]'
                  : 'bg-[#EFEAE0] dark:bg-[#202520] text-[#525C54] dark:text-[#C5CFC7]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </header>

      <div className="grid lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-6 rounded-3xl overflow-hidden min-h-[280px]">
          <ResilientImage src={FALLBACK_IMAGES.lagoon} alt="Danau Napabale, Muna Island" className="w-full h-full object-cover" />
        </div>
        <div className="lg:col-span-6 p-7 rounded-3xl bg-white dark:bg-[#202520] border border-[#263D32]/10 dark:border-[#D9E2D8]/10 flex flex-col justify-center space-y-4">
          <p className="text-xs text-[#B69A72]">International Cultural Brief</p>
          <h2 className="text-2xl sm:text-3xl font-medium">
            Muna Island (Wite Wuna), Southeast Sulawesi
          </h2>
          <p className="text-sm leading-relaxed text-[#525C54] dark:text-[#C5CFC7]">
            Situated on limestone karst terrain in Southeast Sulawesi, Indonesia, Muna preserves an Austronesian language (<em>Wamba Wuna</em>), prehistoric cave art at <em>Liang Kabori</em>, traditional <em>kaghati</em> kolope-leaf kites, handwoven <em>bheta</em> sarongs, and karst staple foods such as <em>kabuto</em> and <em>kambuse</em>.
          </p>
          <p className="text-xs leading-relaxed text-[#525C54] dark:text-[#B8C2B8]">
            Translations keep original Muna terms intact with concise cultural glosses. All unverified oral accounts are explicitly tagged pending review by native speakers and cultural scholars.
          </p>
        </div>
      </div>
    </div>
  );
};
