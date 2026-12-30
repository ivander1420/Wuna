import React from 'react';

export type GameKey = 'kaghati' | 'catch' | 'pattern' | 'scramble' | 'memory' | 'visual';
export type FoodId = 'kabuto' | 'kambuse' | 'lapalapa' | 'kasoami' | 'katumbu' | 'batu';

/**
 * Handcrafted Muna heritage culinary / hazard SVG sprites for Tangkap Kuliner Muna.
 */
export const FoodSprite: React.FC<{id: FoodId; className?: string}> = ({id, className = 'w-11 h-11'}) => {
  switch (id) {
    case 'kabuto':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <ellipse cx="24" cy="36" rx="15" ry="5" fill="#7A4F2B" opacity="0.22" />
          <path d="M8 23h32a16 14 0 0 1-32 0Z" fill="#6F442F" stroke="#3B2114" strokeWidth="2" />
          <path d="M12 22c2-7 8-10 12-10s10 3 12 10H12Z" fill="#E8C884" stroke="#9B6E2A" strokeWidth="1.5" />
          <circle cx="19" cy="18" r="2.1" fill="#FBF5E6" />
          <circle cx="25" cy="16.5" r="2.2" fill="#FBF5E6" />
          <circle cx="29" cy="19" r="2" fill="#FBF5E6" />
          <path d="M18 10c0-2 1.8-2.4 1.8-4.2M25 9c0-2 1.8-2.4 1.8-4.2" stroke="#FFF4D8" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'kambuse':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M9 24h30a15 13 0 0 1-30 0Z" fill="#4E7E46" stroke="#264720" strokeWidth="2" />
          <ellipse cx="24" cy="22" rx="12.5" ry="5.5" fill="#F4C753" stroke="#9B6D12" strokeWidth="1.6" />
          <circle cx="19" cy="21" r="2" fill="#FFE79A" />
          <circle cx="24" cy="20" r="2.2" fill="#FFE79A" />
          <circle cx="29" cy="21.5" r="2" fill="#FFE79A" />
          <circle cx="22" cy="23.2" r="1.8" fill="#E69E24" />
          <circle cx="26.5" cy="23.5" r="1.7" fill="#E69E24" />
        </svg>
      );
    case 'lapalapa':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <g transform="rotate(-18 24 24)">
            <rect x="7" y="16" width="34" height="16" rx="5" fill="#77B65E" stroke="#2C5D25" strokeWidth="2" />
            <path d="M15 16v16M24 16v16M33 16v16" stroke="#E4D49B" strokeWidth="2.2" />
            <path d="M7 22h34" stroke="#4D8A3B" strokeWidth="1.2" opacity="0.7" />
          </g>
        </svg>
      );
    case 'kasoami':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M24 8L40 34H8L24 8Z" fill="#F2DEC0" stroke="#9C7141" strokeWidth="2" strokeLinejoin="round" />
          <path d="M15 24h18M11.5 30h25" stroke="#D1A66E" strokeWidth="1.5" opacity="0.7" />
          <path d="M24 8L30 22" stroke="#FFF9EE" strokeWidth="2.2" strokeLinecap="round" opacity="0.7" />
          <ellipse cx="24" cy="35" rx="17" ry="4" fill="#689D53" stroke="#2C5623" strokeWidth="1.6" />
        </svg>
      );
    case 'katumbu':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M24 7L39 24L24 41L9 24L24 7Z" fill="#A5C95D" stroke="#395F22" strokeWidth="2" strokeLinejoin="round" />
          <path d="M16.5 15.5L31.5 32.5M31.5 15.5L16.5 32.5" stroke="#5E8A2E" strokeWidth="1.8" />
          <path d="M24 7v34M9 24h30" stroke="#E2DF9F" strokeWidth="1.4" opacity="0.8" />
        </svg>
      );
    case 'batu':
    default:
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M12 36L7 23L16 11L32 9L41 21L37 36H12Z" fill="#68615D" stroke="#2E2926" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M16 11L23 22L32 9" fill="#8C837E" />
          <path d="M23 22L37 36L41 21" fill="#4B4542" />
          <path d="M19 26L25 32M25 26L19 32" stroke="#FF8B7A" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
  }
};

/**
 * Rich miniature cover artwork rendered directly in crisp SVG for each game card.
 */
export const GameCoverArt: React.FC<{gameId: GameKey; className?: string}> = ({
  gameId,
  className = 'w-full h-36',
}) => {
  switch (gameId) {
    case 'kaghati':
      return (
        <svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="covSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3E9AD6" />
              <stop offset="68%" stopColor="#9EDAF7" />
              <stop offset="100%" stopColor="#F5D996" />
            </linearGradient>
          </defs>
          <rect width="320" height="150" fill="url(#covSky)" />
          <circle cx="268" cy="36" r="22" fill="#FFF3C4" opacity="0.92" />
          <circle cx="268" cy="36" r="34" fill="#FFF3C4" opacity="0.26" />
          {/* Clouds */}
          <path d="M36 42h38a10 10 0 0 0-4-19 14 14 0 0 0-26 2 9 9 0 0 0-8 17Z" fill="#FFFFFF" opacity="0.72" />
          {/* Karst pillars */}
          <path d="M188 0h42v48c-12 6-30 6-42 0Z" fill="#7D5E47" />
          <path d="M188 106c14-5 30-5 42 0v44h-42Z" fill="#6D503C" />
          <path d="M185 104c16-7 34-7 48 0l-3 10h-42Z" fill="#5FA052" />
          {/* Distant sea */}
          <rect y="128" width="320" height="22" fill="#2A86B5" />
          <path d="M0 130c20-6 40 6 60 0s40 6 60 0 40 6 60 0 40 6 60 0 40 6 80 0v20H0Z" fill="#46AEE0" />
          {/* Golden collectible star */}
          <path d="M210 66l4.2 8.6 9.5 1.4-6.9 6.7 1.6 9.4-8.4-4.4-8.4 4.4 1.6-9.4-6.9-6.7 9.5-1.4Z" fill="#FFD457" stroke="#A6690B" strokeWidth="1.6" />
          {/* Kaghati leaf kite */}
          <g transform="translate(106 72) rotate(-14)">
            <path d="M-24 2C-48 16-64-10-84 8" fill="none" stroke="#FFF2CC" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M26 0L0-22L-24 0L0 22Z" fill="#5FA052" stroke="#224A1D" strokeWidth="2.6" />
            <path d="M-24 0h48M0-22v44" stroke="#F4E7B6" strokeWidth="2.2" />
            <path d="M0-22C8-8 8 8 0 22" fill="none" stroke="#F4E7B6" strokeWidth="1.4" opacity="0.7" />
          </g>
        </svg>
      );
    case 'catch':
      return (
        <svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="covFood" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#D68E3F" />
              <stop offset="100%" stopColor="#F8E2B4" />
            </linearGradient>
          </defs>
          <rect width="320" height="150" fill="url(#covFood)" />
          <path d="M0 116Q80 96 160 114T320 108V150H0Z" fill="#5F8D4E" />
          <circle cx="96" cy="40" r="18" fill="#FFF1C7" opacity="0.24" />
          <circle cx="222" cy="52" r="20" fill="#FFF1C7" opacity="0.24" />
          <g transform="translate(76 22)">
            <FoodSprite id="kabuto" className="w-12 h-12" />
          </g>
          <g transform="translate(148 36) rotate(12)">
            <FoodSprite id="lapalapa" className="w-11 h-11" />
          </g>
          <g transform="translate(216 26) rotate(-8)">
            <FoodSprite id="kambuse" className="w-12 h-12" />
          </g>
          {/* Woven basket */}
          <path d="M116 106h88l-10 30h-68Z" fill="#7D4C34" stroke="#3E2215" strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="110" y="99" width="100" height="11" rx="5.5" fill="#E3B35E" stroke="#6B4118" strokeWidth="2" />
          <path d="M132 110l6 26M152 110l2 26M172 110l-2 26M190 110l-6 26" stroke="#C9924A" strokeWidth="2" opacity="0.8" />
        </svg>
      );
    case 'pattern':
      return (
        <svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="covBheta" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1B3C4E" />
              <stop offset="100%" stopColor="#265A73" />
            </linearGradient>
          </defs>
          <rect width="320" height="150" fill="url(#covBheta)" />
          <g opacity="0.16" stroke="#FFFFFF" strokeWidth="1.2" fill="none">
            <path d="M0 30L30 0L60 30L30 60Z M260 110L290 80L320 110L290 140Z" />
          </g>
          <g transform="translate(160 75)">
            <rect x="-32" y="-54" width="44" height="44" rx="10" transform="rotate(45 0 -32)" fill="#5FA052" stroke="#FFF4DC" strokeWidth="2.5" />
            <rect x="14" y="-22" width="44" height="44" rx="10" transform="rotate(45 36 0)" fill="#F2B23E" stroke="#FFF4DC" strokeWidth="2.5" />
            <rect x="-32" y="10" width="44" height="44" rx="10" transform="rotate(45 0 32)" fill="#3CA4DA" stroke="#FFF4DC" strokeWidth="2.5" />
            <rect x="-58" y="-22" width="44" height="44" rx="10" transform="rotate(45 -36 0)" fill="#CF6246" stroke="#FFF4DC" strokeWidth="2.5" />
            <circle cx="0" cy="0" r="10" fill="#FFF4DC" />
            <path d="M0-5L5 0L0 5L-5 0Z" fill="#7B4F3E" />
          </g>
        </svg>
      );
    case 'scramble':
      return (
        <svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="covWord" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#8E4736" />
              <stop offset="100%" stopColor="#C46B4F" />
            </linearGradient>
          </defs>
          <rect width="320" height="150" fill="url(#covWord)" />
          <rect x="28" y="96" width="264" height="12" rx="6" fill="#4D261D" opacity="0.55" />
          {[
            {ch: 'W', x: 58, r: -7, c: '#FFF5E2'},
            {ch: 'U', x: 112, r: 5, c: '#FFE099'},
            {ch: 'N', x: 166, r: -4, c: '#FFF5E2'},
            {ch: 'A', x: 220, r: 7, c: '#CBEAB9'},
          ].map((t) => (
            <g key={t.ch} transform={`translate(${t.x + 22} 66) rotate(${t.r})`}>
              <rect x="-24" y="-26" width="48" height="52" rx="12" fill={t.c} stroke="#5B3324" strokeWidth="2.5" />
              <rect x="-24" y="20" width="48" height="8" rx="4" fill="#A67452" opacity="0.45" />
              <text x="0" y="9" textAnchor="middle" fill="#2C1B15" fontSize="26" fontWeight="800" fontFamily="Fredoka, Nunito, sans-serif">
                {t.ch}
              </text>
            </g>
          ))}
        </svg>
      );
    case 'memory':
      return (
        <svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="covMem" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#4B3025" />
              <stop offset="100%" stopColor="#7C503D" />
            </linearGradient>
          </defs>
          <rect width="320" height="150" fill="url(#covMem)" />
          {/* Left card back */}
          <g transform="translate(108 78) rotate(-14)">
            <rect x="-34" y="-48" width="68" height="96" rx="12" fill="#8C5945" stroke="#F6DFB1" strokeWidth="2.5" />
            <path d="M0-28L20 0L0 28L-20 0Z" fill="none" stroke="#F6DFB1" strokeWidth="2" />
            <circle cx="0" cy="0" r="6" fill="#F6DFB1" />
          </g>
          {/* Right card front */}
          <g transform="translate(198 76) rotate(10)">
            <rect x="-38" y="-50" width="76" height="100" rx="12" fill="#FFF9EE" stroke="#E5B655" strokeWidth="2.8" />
            <text x="0" y="-18" textAnchor="middle" fill="#5FA052" fontSize="9" fontWeight="800" fontFamily="Nunito, sans-serif">
              WAMBA WUNA
            </text>
            <text x="0" y="6" textAnchor="middle" fill="#2C1B15" fontSize="15" fontWeight="800" fontFamily="Fredoka, Nunito, sans-serif">
              Bheta
            </text>
            <path d="M-16 20L0 30L16 20" fill="none" stroke="#E5B655" strokeWidth="2" strokeLinecap="round" />
          </g>
        </svg>
      );
    case 'visual':
    default:
      return (
        <svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="covCave" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6D4B3A" />
              <stop offset="100%" stopColor="#3B251B" />
            </linearGradient>
          </defs>
          <rect width="320" height="150" fill="url(#covCave)" />
          {/* Cave opening arch */}
          <path d="M84 150C84 62 118 24 160 24C202 24 236 62 236 150Z" fill="#DFC394" opacity="0.22" />
          {/* Framed picture */}
          <rect x="82" y="24" width="156" height="102" rx="14" fill="#F2D7AC" stroke="#FFF1D6" strokeWidth="4" />
          <path d="M98 106C106 66 132 48 160 48C188 48 214 66 222 106Z" fill="#9D6B4B" />
          {/* Ancient ochre boat motif */}
          <path d="M126 84C144 96 176 96 194 84" fill="none" stroke="#6F2B1D" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M140 84v-12M152 86v-15M166 86v-14M178 84v-11" stroke="#6F2B1D" strokeWidth="2.8" strokeLinecap="round" />
          {/* Subtle magnifier badge */}
          <g transform="translate(226 108)">
            <circle cx="0" cy="0" r="15" fill="#5FA052" stroke="#FFFFFF" strokeWidth="2.6" />
            <circle cx="-1" cy="-1" r="5.5" fill="none" stroke="#FFFFFF" strokeWidth="2.2" />
            <path d="M3 3l4.5 4.5" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
          </g>
        </svg>
      );
  }
};
