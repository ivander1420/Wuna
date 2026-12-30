import React from 'react';

export type WunaIconName =
  | 'home'
  | 'history'
  | 'kingdom'
  | 'dance'
  | 'music'
  | 'instruments'
  | 'culinary'
  | 'attire'
  | 'language'
  | 'dictionary'
  | 'tourism'
  | 'traditions'
  | 'museum'
  | 'archive'
  | 'academy'
  | 'atlas'
  | 'social'
  | 'feed'
  | 'chat'
  | 'profile'
  | 'settings'
  | 'search'
  | 'notifications'
  | 'bookmark'
  | 'upload'
  | 'media'
  | 'admin'
  | 'ai'
  | 'passport'
  | 'world'
  | 'navigation';

interface WunaIconProps {
  name: WunaIconName;
  active?: boolean;
  disabled?: boolean;
  className?: string;
}

/**
 * Custom Muna-rooted duotone SVG icon family:
 * Inspired by woven bheta diamonds, Gua Liang Kabori karst arches,
 * Kaghati leaf-kites, Ganda Muna drums, Kampurui crests, and Kotano Wuna gates.
 */
export const WunaIcon: React.FC<WunaIconProps> = ({
  name,
  active = false,
  disabled = false,
  className = 'w-5 h-5',
}) => {
  const sw = active ? 2.05 : 1.7;
  const opacity = disabled ? 'opacity-40' : '';
  const tint = active ? 0.28 : 0.14;

  const renderPaths = () => {
    switch (name) {
      case 'home':
        // Balai / rumah panggung tradisional Muna dengan atap tinggi & motif wajik bheta
        return (
          <>
            <path d="M2.5 11.2L12 3l9.5 8.2L19 12.2H5l-2.5-1Z" fill="currentColor" fillOpacity={tint} />
            <path d="M2.5 11.2L12 3l9.5 8.2" />
            <path d="M5.5 11.5v7.5h13v-7.5M3.5 19h17M7.5 19v2M16.5 19v2" />
            <path d="M12 7.2L14 9.2L12 11.2L10 9.2Z" fill="currentColor" fillOpacity={active ? 0.85 : 0.35} />
            <path d="M10.2 19v-4h3.6v4" />
          </>
        );
      case 'history':
        // Jam pasir / pusaka waktu dengan bingkai wajik bheta
        return (
          <>
            <path d="M12 2.5L21 12L12 21.5L3 12L12 2.5Z" fill="currentColor" fillOpacity={tint} />
            <circle cx="12" cy="12" r="5" />
            <path d="M12 9.5V12l2 1.5" />
          </>
        );
      case 'kingdom':
        // Gerbang benteng batu Kotano Wuna & mahkota kerajaan
        return (
          <>
            <path d="M3 19.5V10h3V7.5h3V10h6V7.5h3V10h3v9.5H3Z" fill="currentColor" fillOpacity={tint} />
            <path d="M9.5 19.5v-4.2a2.5 2.5 0 0 1 5 0v4.2" fill="currentColor" fillOpacity={0.22} />
            <path d="M12 3l1.4 2.2L12 7.2L10.6 5.2Z" fill="currentColor" />
            <path d="M2.5 19.5h19" />
          </>
        );
      case 'dance':
        // Gerak Tari Linda dengan selendang melengkung anggun
        return (
          <>
            <circle cx="12" cy="4.8" r="2.2" fill="currentColor" fillOpacity={active ? 0.85 : 0.25} />
            <path d="M3.5 11.5C6.5 8 9 12.5 12 9.5C15 6.5 17.5 11.5 20.5 8.5" />
            <path d="M9 12.5L6.5 20.5h11L15 12.5" fill="currentColor" fillOpacity={tint} />
            <path d="M12 8.2v5.8" />
          </>
        );
      case 'music':
        // Ganda Muna & gelombang nada gambus
        return (
          <>
            <path d="M8.5 17.5V6l11-2.5v11.5" />
            <path d="M8.5 9.5L19.5 7" />
            <ellipse cx="6.2" cy="17.8" rx="3" ry="2.3" fill="currentColor" fillOpacity={tint + 0.14} />
            <ellipse cx="17.2" cy="15.5" rx="3" ry="2.3" fill="currentColor" fillOpacity={tint + 0.14} />
            <path d="M3.5 8.5c1-1.2 2.2-1.2 3.2 0" />
          </>
        );
      case 'instruments':
        // Ganda Muna horizontal bertali rotan silang
        return (
          <>
            <rect x="4" y="7" width="16" height="10" rx="5" fill="currentColor" fillOpacity={tint} />
            <ellipse cx="6.5" cy="12" rx="2.2" ry="4.8" />
            <ellipse cx="17.5" cy="12" rx="2.2" ry="4.8" />
            <path d="M7.5 7.6L11.5 16.4L15.5 7.6M8.5 16.4L12.5 7.6L16.5 16.4" />
          </>
        );
      case 'culinary':
        // Mangkuk Kabuto / Kambuse mengepul hangat
        return (
          <>
            <path d="M3.5 12.5h17a8.5 7.2 0 0 1-17 0Z" fill="currentColor" fillOpacity={tint} />
            <path d="M6.5 20h11" />
            <path d="M8 9.2c0-1.6 1.6-2 1.6-3.8M12 8.5c0-1.6 1.6-2 1.6-3.8M16 9.2c0-1.6 1.6-2 1.6-3.8" />
          </>
        );
      case 'attire':
        // Tenun Bheta wajik ganda dengan benang emas
        return (
          <>
            <path d="M12 2.8L20.5 12L12 21.2L3.5 12L12 2.8Z" fill="currentColor" fillOpacity={tint} />
            <path d="M12 6.8L16.8 12L12 17.2L7.2 12L12 6.8Z" fill="currentColor" fillOpacity={active ? 0.55 : 0.2} />
            <circle cx="12" cy="12" r="1.4" fill="currentColor" />
            <path d="M3.5 12h3.7M16.8 12h3.7" />
          </>
        );
      case 'language':
        // Balon tutur Wamba Wuna berbingkai daun
        return (
          <>
            <path d="M4 6a2.5 2.5 0 0 1 2.5-2.5h11A2.5 2.5 0 0 1 20 6v8a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 4v-4H6.5A2.5 2.5 0 0 1 4 14V6Z" fill="currentColor" fillOpacity={tint} />
            <path d="M8.5 8.5L10.5 12L12 9.2L13.5 12L15.5 8.5" />
          </>
        );
      case 'dictionary':
        // Buku kamus Wamba Wuna terbuka dengan penanda bheta
        return (
          <>
            <path d="M3 5.5C5.5 4 9.5 4.2 12 6c2.5-1.8 6.5-2 9-0.5v13c-2.5-1.5-6.5-1.2-9 .5-2.5-1.7-6.5-2-9-.5V5.5Z" fill="currentColor" fillOpacity={tint} />
            <path d="M12 6v13" />
            <path d="M6.5 9.5h3M14.5 9.5h3M6.5 12.8h2.5" />
          </>
        );
      case 'tourism':
        // Tebing karst & gelombang Danau Napabale
        return (
          <>
            <path d="M2.5 16.5L8 7.5l4.2 6L15.5 9l6 7.5H2.5Z" fill="currentColor" fillOpacity={tint} />
            <circle cx="17.2" cy="5.5" r="2" fill="currentColor" fillOpacity={0.35} />
            <path d="M3 19.5c2.2-1.4 4.4 1.4 6.6 0s4.4 1.4 6.6 0 3.2-.6 4.8.4" />
          </>
        );
      case 'traditions':
        // Ornamen bintang bheta adat Muna
        return (
          <>
            <path d="M12 2.5L14.8 8.8L21.5 12L14.8 15.2L12 21.5L9.2 15.2L2.5 12L9.2 8.8L12 2.5Z" fill="currentColor" fillOpacity={tint} />
            <circle cx="12" cy="12" r="2.1" fill="currentColor" />
          </>
        );
      case 'museum':
        // Lengkungan Gua Liang Kabori & cap matahari oker purba
        return (
          <>
            <path d="M3 20C3 10.5 7 4 12 4s9 6.5 9 16H3Z" fill="currentColor" fillOpacity={tint} />
            <path d="M7.5 20c0-5.8 2-9.5 4.5-9.5s4.5 3.7 4.5 9.5" />
            <circle cx="12" cy="7.5" r="1.4" fill="currentColor" />
            <path d="M2.5 20h19" />
          </>
        );
      case 'archive':
        // Peti arsip bertatah wajik bheta
        return (
          <>
            <rect x="3" y="4.5" width="18" height="4.2" rx="1.4" fill="currentColor" fillOpacity={tint} />
            <path d="M4.8 8.7v9.3a2 2 0 0 0 2 2h10.4a2 2 0 0 0 2-2V8.7" />
            <path d="M12 11.8L14.2 14L12 16.2L9.8 14Z" fill="currentColor" fillOpacity={0.35} />
          </>
        );
      case 'academy':
        // Layang-layang daun Kaghati tradisional Muna + ekor angin!
        return (
          <>
            <path d="M12 2.5L20 9.5L12 18L4 9.5L12 2.5Z" fill="currentColor" fillOpacity={tint + 0.08} />
            <path d="M12 2.5v15.5M4 9.5c4.5 2.4 11.5 2.4 16 0" />
            <path d="M12 18c-.5 2 2 2.5 1.5 4.2" />
          </>
        );
      case 'atlas':
        // Peta Pulau Muna berlipat dengan penanda puncak karst
        return (
          <>
            <path d="M9 4L3.5 6.8v13L9 17l6 3 5.5-2.8v-13L15 7 9 4Z" fill="currentColor" fillOpacity={tint} />
            <path d="M9 4v13M15 7v13" />
            <circle cx="12" cy="11.5" r="1.5" fill="currentColor" />
          </>
        );
      case 'social':
      case 'feed':
        // Lingkaran kebersamaan masyarakat Muna bertema bheta
        return (
          <>
            <circle cx="9" cy="8.2" r="3" fill="currentColor" fillOpacity={tint} />
            <circle cx="16.4" cy="9.2" r="2.2" fill="currentColor" fillOpacity={tint} />
            <path d="M3.2 19.2c0-3.2 2.6-5.2 5.8-5.2s5.8 2 5.8 5.2" />
            <path d="M15 14.5c2.6 0 4.8 1.5 5.6 4.3" />
          </>
        );
      case 'chat':
        return (
          <>
            <path d="M4.2 6.5a2.4 2.4 0 0 1 2.4-2.4h10.8a2.4 2.4 0 0 1 2.4 2.4v7.2a2.4 2.4 0 0 1-2.4 2.4H9l-4.8 3.6V6.5Z" fill="currentColor" fillOpacity={tint} />
            <circle cx="9" cy="10.2" r="1.1" fill="currentColor" stroke="none" />
            <circle cx="12" cy="10.2" r="1.1" fill="currentColor" stroke="none" />
            <circle cx="15" cy="10.2" r="1.1" fill="currentColor" stroke="none" />
          </>
        );
      case 'profile':
        // Figur dengan siluet ikat kepala kampurui khas pria Muna
        return (
          <>
            <path d="M8 7.5L12 4l4 3.5" fill="currentColor" fillOpacity={0.35} />
            <circle cx="12" cy="9.8" r="3.2" fill="currentColor" fillOpacity={tint} />
            <path d="M4.8 19.8c0-3.4 3.2-5.6 7.2-5.6s7.2 2.2 7.2 5.6" />
          </>
        );
      case 'settings':
        return (
          <>
            <path d="M12 3.5l2.2 2.2h3.1v3.1L19.5 11v2l-2.2 2.2v3.1h-3.1L12 20.5l-2.2-2.2H6.7v-3.1L4.5 13v-2l2.2-2.2V5.7h3.1L12 3.5Z" fill="currentColor" fillOpacity={tint} />
            <circle cx="12" cy="12" r="2.8" />
          </>
        );
      case 'search':
        // Kaca pembesar membingkai wajik budaya bheta
        return (
          <>
            <circle cx="10.8" cy="10.8" r="7" fill="currentColor" fillOpacity={tint} />
            <path d="M10.8 7.2L14 10.8L10.8 14.4L7.6 10.8Z" fill="currentColor" fillOpacity={0.35} />
            <path d="M16 16l4.6 4.6" />
          </>
        );
      case 'notifications':
        return (
          <>
            <path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 2H5l1.5-2Z" fill="currentColor" fillOpacity={tint} />
            <path d="M10 20.5a2 2 0 0 0 4 0" />
          </>
        );
      case 'bookmark':
        return (
          <path d="M6.5 4h11v16L12 16l-5.5 4V4Z" fill="currentColor" fillOpacity={active ? 0.85 : tint} />
        );
      case 'upload':
        return (
          <>
            <path d="M12 15.5V4.5m0 0L8 8.5m4-4l4 4" />
            <path d="M4.5 16.5v2a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5v-2" />
          </>
        );
      case 'media':
        return (
          <>
            <rect x="3.5" y="5" width="17" height="14" rx="2.5" fill="currentColor" fillOpacity={tint} />
            <circle cx="8.5" cy="9.5" r="1.5" fill="currentColor" />
            <path d="M4 16.5l4.5-4.5 3.5 3.5 3-3 5 4" />
          </>
        );
      case 'admin':
        return (
          <>
            <path d="M12 2.8l7.5 3.5v5.5c0 4.6-3.1 7.9-7.5 9.2-4.4-1.3-7.5-4.6-7.5-9.2V6.3L12 2.8Z" fill="currentColor" fillOpacity={tint} />
            <path d="M9 12l2 2 4-4" />
          </>
        );
      case 'ai':
        // Bintang layang Kaghati bersinar khas WUNA AI
        return (
          <>
            <path d="M12 2.5L15.8 9.2L21.5 12L15.8 14.8L12 21.5L8.2 14.8L2.5 12L8.2 9.2L12 2.5Z" fill="currentColor" fillOpacity={tint + 0.1} />
            <circle cx="12" cy="12" r="2.2" fill="currentColor" />
            <circle cx="19" cy="5" r="1.1" fill="currentColor" stroke="none" />
          </>
        );
      case 'passport':
        return (
          <>
            <rect x="5" y="3.5" width="14" height="17" rx="2.5" fill="currentColor" fillOpacity={tint} />
            <path d="M12 7.5L15 11L12 14.5L9 11Z" fill="currentColor" fillOpacity={0.35} />
            <path d="M8.5 17h7" />
          </>
        );
      case 'world':
        return (
          <>
            <circle cx="12" cy="12" r="9" fill="currentColor" fillOpacity={tint} />
            <ellipse cx="12" cy="12" rx="4" ry="9" />
            <path d="M3.5 9h17M3.5 15h17" />
          </>
        );
      case 'navigation':
      default:
        return <path d="M4 7h16M4 12h16M4 17h10" />;
    }
  };

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={sw}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`${className} ${opacity} shrink-0`}
      aria-hidden="true"
    >
      {renderPaths()}
    </svg>
  );
};

export const WunaBrandMark: React.FC<{className?: string}> = ({className = 'w-8 h-8'}) => (
  <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="wunaCrestBg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#69B35A" />
        <stop offset="56%" stopColor="#3B7A43" />
        <stop offset="100%" stopColor="#234832" />
      </linearGradient>
      <linearGradient id="wunaGold" x1="16" y1="8" x2="48" y2="54" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFEDBC" />
        <stop offset="52%" stopColor="#F0B956" />
        <stop offset="100%" stopColor="#C98636" />
      </linearGradient>
      <linearGradient id="wunaSea" x1="10" y1="44" x2="54" y2="58" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#55C2EE" />
        <stop offset="100%" stopColor="#287BA8" />
      </linearGradient>
    </defs>
    <rect x="2" y="2" width="60" height="60" rx="18" fill="url(#wunaCrestBg)" stroke="#FFF2D6" strokeWidth="2.5" />
    <path d="M32 7L54 32L32 57L10 32L32 7Z" fill="#7B4F3E" fillOpacity="0.34" stroke="url(#wunaGold)" strokeWidth="2" />
    <path d="M16 46C16 28 23 19 32 19C41 19 48 28 48 46H16Z" fill="#FFF2D6" fillOpacity="0.18" />
    <circle cx="32" cy="14" r="3.4" fill="url(#wunaGold)" />
    <path d="M13 24C10 21 10 17 13 16C15 19 15 22 13 24Z" fill="#98DF88" />
    <path d="M51 24C54 21 54 17 51 16C49 19 49 22 51 24Z" fill="#98DF88" />
    <path
      d="M17 26L23.2 42.5L32 28.5L40.8 42.5L47 26"
      stroke="#FFFFFF"
      strokeWidth="4.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M14 48C20 45 25 51 32 48C39 45 44 51 50 48"
      stroke="url(#wunaSea)"
      strokeWidth="3.2"
      strokeLinecap="round"
    />
  </svg>
);
