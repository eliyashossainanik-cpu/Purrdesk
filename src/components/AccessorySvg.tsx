import type { GlassesId, HatId, NeckId } from '../types/mokataps';

export function HatOverlay({ hat }: { hat: HatId }) {
  if (hat === 'none') return null;

  switch (hat) {
    case 'berry-beret':
      return (
        <g transform="translate(200, 74) rotate(-8)">
          <ellipse cx="0" cy="4" rx="44" ry="16" fill="#C94E4E" stroke="#6E2424" strokeWidth="2.5" />
          <path
            d="M-36 0 C-30 -24, 24 -24, 42 -6 C46 -2, 36 8, 12 8 C-14 8, -32 6, -36 0 Z"
            fill="#DC5E5E"
            stroke="#6E2424"
            strokeWidth="2.5"
          />
          <line x1="4" y1="-18" x2="7" y2="-28" stroke="#6E2424" strokeWidth="3.5" strokeLinecap="round" />
          <ellipse cx="-14" cy="-9" rx="10" ry="3.5" fill="#F08A8A" opacity="0.55" transform="rotate(-12 -14 -9)" />
        </g>
      );
    case 'daisy-clip':
      return (
        <g transform="translate(234, 72) rotate(16)">
          {[0, 60, 120, 180, 240, 300].map((angle) => (
            <ellipse
              key={angle}
              cx="0"
              cy="-11"
              rx="6"
              ry="10"
              fill="#FFFDF7"
              stroke="#C9B99B"
              strokeWidth="1.6"
              transform={`rotate(${angle})`}
            />
          ))}
          <circle cx="0" cy="0" r="7" fill="#F4C44E" stroke="#B58322" strokeWidth="1.8" />
        </g>
      );
    case 'honey-crown':
      return (
        <g transform="translate(200, 66)">
          <path
            d="M-32 10 L-36 -18 L-14 -4 L0 -26 L14 -4 L36 -18 L32 10 Z"
            fill="#F4C54C"
            stroke="#8F6314"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <rect x="-32" y="4" width="64" height="8" rx="3" fill="#E3AB2C" stroke="#8F6314" strokeWidth="2" />
          <circle cx="0" cy="-2" r="3.5" fill="#E25D4E" />
          <circle cx="-18" cy="1" r="2.8" fill="#5CB8A0" />
          <circle cx="18" cy="1" r="2.8" fill="#5CB8A0" />
        </g>
      );
    case 'tiny-top-hat':
      return (
        <g transform="translate(200, 68) rotate(-4)">
          <ellipse cx="0" cy="10" rx="36" ry="8" fill="#2A252E" stroke="#151217" strokeWidth="2.5" />
          <rect x="-22" y="-30" width="44" height="40" rx="5" fill="#352F3A" stroke="#151217" strokeWidth="2.5" />
          <rect x="-22" y="-2" width="44" height="9" fill="#C94E4E" />
          <ellipse cx="-10" cy="-16" rx="4" ry="10" fill="#FFFFFF" opacity="0.12" />
        </g>
      );
    case 'beanie':
      return (
        <g transform="translate(200, 74)">
          <path
            d="M-42 6 C-42 -30, 42 -30, 42 6 Z"
            fill="#7A9B8E"
            stroke="#3C544B"
            strokeWidth="2.5"
          />
          <rect x="-46" y="-2" width="92" height="16" rx="7" fill="#6A8C7F" stroke="#3C544B" strokeWidth="2.5" />
          <path d="M-24 0 V12 M-8 0 V12 M8 0 V12 M24 0 V12" stroke="#4D695E" strokeWidth="2" />
          <circle cx="0" cy="-28" r="10" fill="#92B2A5" stroke="#3C544B" strokeWidth="2.2" />
        </g>
      );
    case 'bucket-hat':
      return (
        <g transform="translate(200, 70)">
          <path
            d="M-54 12 C-38 2, 38 2, 54 12 C42 20, -42 20, -54 12 Z"
            fill="#7D9980"
            stroke="#3D5240"
            strokeWidth="2.5"
          />
          <path
            d="M-34 8 L-28 -18 C-16 -24, 16 -24, 28 -18 L34 8 Z"
            fill="#93AE95"
            stroke="#3D5240"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path d="M-31 0 H31" stroke="#3D5240" strokeWidth="1.8" strokeDasharray="4 4" opacity="0.6" />
        </g>
      );
    case 'chef-hat':
      return (
        <g transform="translate(200, 68)">
          <circle cx="-22" cy="-18" r="18" fill="#FFFDF8" stroke="#ABA090" strokeWidth="2.2" />
          <circle cx="0" cy="-26" r="21" fill="#FFFDF8" stroke="#ABA090" strokeWidth="2.2" />
          <circle cx="22" cy="-18" r="18" fill="#FFFDF8" stroke="#ABA090" strokeWidth="2.2" />
          <rect x="-32" y="-12" width="64" height="24" rx="4" fill="#FCF8F0" stroke="#ABA090" strokeWidth="2.4" />
          <path d="M-16 -6 V8 M0 -8 V8 M16 -6 V8" stroke="#DDD4C6" strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    case 'straw-sunhat':
      return (
        <g transform="translate(200, 72)">
          <ellipse cx="0" cy="8" rx="64" ry="12" fill="#ECC976" stroke="#9B7526" strokeWidth="2.5" />
          <path
            d="M-32 6 C-32 -22, 32 -22, 32 6 Z"
            fill="#F2D489"
            stroke="#9B7526"
            strokeWidth="2.5"
          />
          <rect x="-32" y="-2" width="64" height="8" rx="2" fill="#D95F4B" />
        </g>
      );
    default:
      return null;
  }
}

export function GlassesOverlay({ glasses }: { glasses: GlassesId }) {
  if (glasses === 'none') return null;

  switch (glasses) {
    case 'round-tortoise':
      return (
        <g transform="translate(200, 118)">
          <circle cx="-25" cy="0" r="18" fill="none" stroke="#7A4928" strokeWidth="4" />
          <circle cx="25" cy="0" r="18" fill="none" stroke="#7A4928" strokeWidth="4" />
          <circle cx="-25" cy="0" r="16" fill="#FFFFFF" opacity="0.1" />
          <circle cx="25" cy="0" r="16" fill="#FFFFFF" opacity="0.1" />
          <path d="M-7 -2 Q0 -8 7 -2" fill="none" stroke="#7A4928" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M-43 -3 L-54 -6 M43 -3 L54 -6" stroke="#7A4928" strokeWidth="3" strokeLinecap="round" />
        </g>
      );
    case 'heart-shades':
      return (
        <g transform="translate(200, 118)">
          <path
            d="M-25 14 C-40 4, -44 -12, -32 -14 C-26 -15, -25 -9, -25 -9 C-25 -9, -24 -15, -18 -14 C-6 -12, -10 4, -25 14 Z"
            fill="#E25A6D"
            fillOpacity="0.82"
            stroke="#8B2635"
            strokeWidth="2.8"
          />
          <path
            d="M25 14 C10 4, 6 -12, 18 -14 C24 -15, 25 -9, 25 -9 C25 -9, 26 -15, 32 -14 C44 -12, 40 4, 25 14 Z"
            fill="#E25A6D"
            fillOpacity="0.82"
            stroke="#8B2635"
            strokeWidth="2.8"
          />
          <line x1="-8" y1="-2" x2="8" y2="-2" stroke="#8B2635" strokeWidth="3" />
          <line x1="-35" y1="-7" x2="-30" y2="-10" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
          <line x1="15" y1="-7" x2="20" y2="-10" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
        </g>
      );
    case 'half-moon':
      return (
        <g transform="translate(200, 124)">
          <path
            d="M-42 0 H-8 A17 14 0 0 1 -42 0 Z"
            fill="#DCEBF5"
            fillOpacity="0.28"
            stroke="#B88E4A"
            strokeWidth="3"
          />
          <path
            d="M8 0 H42 A17 14 0 0 1 8 0 Z"
            fill="#DCEBF5"
            fillOpacity="0.28"
            stroke="#B88E4A"
            strokeWidth="3"
          />
          <path d="M-8 0 Q0 -4 8 0" fill="none" stroke="#B88E4A" strokeWidth="3" />
        </g>
      );
    case 'pixel-shades':
      return (
        <g transform="translate(200, 114)">
          <rect x="-52" y="-6" width="104" height="6" fill="#1A1A1D" />
          <rect x="-46" y="0" width="38" height="10" fill="#1A1A1D" />
          <rect x="-40" y="10" width="26" height="6" fill="#1A1A1D" />
          <rect x="8" y="0" width="38" height="10" fill="#1A1A1D" />
          <rect x="14" y="10" width="26" height="6" fill="#1A1A1D" />
          <rect x="-40" y="0" width="6" height="4" fill="#FFFFFF" opacity="0.65" />
          <rect x="-34" y="4" width="6" height="4" fill="#FFFFFF" opacity="0.65" />
          <rect x="14" y="0" width="6" height="4" fill="#FFFFFF" opacity="0.65" />
          <rect x="20" y="4" width="6" height="4" fill="#FFFFFF" opacity="0.65" />
        </g>
      );
    case 'star-frames':
      return (
        <g transform="translate(200, 118)">
          <polygon
            points="-25,-19 -20,-6 -6,-6 -17,3 -13,16 -25,8 -37,16 -33,3 -44,-6 -30,-6"
            fill="#F4C54C"
            fillOpacity="0.22"
            stroke="#E09E24"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <polygon
            points="25,-19 30,-6 44,-6 33,3 37,16 25,8 13,16 17,3 6,-6 20,-6"
            fill="#F4C54C"
            fillOpacity="0.22"
            stroke="#E09E24"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <line x1="-6" y1="-2" x2="6" y2="-2" stroke="#E09E24" strokeWidth="3" />
        </g>
      );
    case 'monocle':
      return (
        <g transform="translate(200, 118)">
          <circle cx="25" cy="0" r="19" fill="#FFF8E6" fillOpacity="0.14" stroke="#D9A844" strokeWidth="3.5" />
          <path d="M44 0 Q54 22 46 46" fill="none" stroke="#D9A844" strokeWidth="2.2" strokeDasharray="3 2" />
        </g>
      );
    default:
      return null;
  }
}

export function NeckOverlay({ neck }: { neck: NeckId }) {
  if (neck === 'none') return null;

  switch (neck) {
    case 'red-bowtie':
      return (
        <g transform="translate(200, 166)">
          <path d="M0 0 L-22 -11 L-22 11 Z" fill="#D94B43" stroke="#7A221D" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M0 0 L22 -11 L22 11 Z" fill="#D94B43" stroke="#7A221D" strokeWidth="2.2" strokeLinejoin="round" />
          <rect x="-7" y="-7" width="14" height="14" rx="4" fill="#F0685E" stroke="#7A221D" strokeWidth="2.2" />
        </g>
      );
    case 'knit-scarf':
      return (
        <g transform="translate(200, 164)">
          <path
            d="M-40 -4 Q0 12 40 -4 L42 12 Q0 28 -42 12 Z"
            fill="#DE7A4B"
            stroke="#7A3C1E"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <rect x="14" y="6" width="16" height="30" rx="4" fill="#D16B3E" stroke="#7A3C1E" strokeWidth="2.2" />
          <path d="M-28 0 V14 M-12 4 V18 M4 5 V19 M20 3 V17" stroke="#F0A17B" strokeWidth="2" opacity="0.6" />
        </g>
      );
    case 'bell-collar':
      return (
        <g transform="translate(200, 164)">
          <path d="M-40 -4 Q0 14 40 -4" fill="none" stroke="#C94B4B" strokeWidth="9" strokeLinecap="round" />
          <circle cx="0" cy="11" r="9" fill="#F2C64D" stroke="#8C6514" strokeWidth="2.2" />
          <circle cx="0" cy="13" r="2" fill="#8C6514" />
          <line x1="-5" y1="10" x2="5" y2="10" stroke="#8C6514" strokeWidth="1.6" />
        </g>
      );
    case 'bandana':
      return (
        <g transform="translate(200, 162)">
          <path d="M-42 -2 Q0 12 42 -2 L0 36 Z" fill="#4B7FA3" stroke="#24445C" strokeWidth="2.4" strokeLinejoin="round" />
          <circle cx="-12" cy="10" r="2.2" fill="#FFFFFF" opacity="0.7" />
          <circle cx="12" cy="10" r="2.2" fill="#FFFFFF" opacity="0.7" />
          <circle cx="0" cy="20" r="2.2" fill="#FFFFFF" opacity="0.7" />
        </g>
      );
    case 'pearls':
      return (
        <g transform="translate(200, 165)">
          {[-34, -23, -12, 0, 12, 23, 34].map((x, idx) => (
            <circle
              key={x}
              cx={x}
              cy={Math.max(0, 8 - Math.abs(idx - 3) * 2.5)}
              r="5.5"
              fill="#FAF6EF"
              stroke="#BEB3A2"
              strokeWidth="1.8"
            />
          ))}
        </g>
      );
    case 'striped-tie':
      return (
        <g transform="translate(200, 162)">
          <path d="M-36 -2 Q0 10 36 -2" fill="none" stroke="#254154" strokeWidth="5" strokeLinecap="round" />
          <polygon points="-7,2 7,2 10,12 0,40 -10,12" fill="#355B75" stroke="#1C3242" strokeWidth="2.2" strokeLinejoin="round" />
          <line x1="-8" y1="16" x2="8" y2="12" stroke="#E0613A" strokeWidth="3" />
          <line x1="-5" y1="26" x2="5" y2="23" stroke="#E0613A" strokeWidth="3" />
        </g>
      );
    default:
      return null;
  }
}

export function AccessoryMiniIcon({
  category,
  id,
}: {
  category: 'hats' | 'glasses' | 'neck';
  id: string;
}) {
  if (id === 'none') {
    return (
      <svg viewBox="0 0 64 40" className="w-12 h-8" aria-hidden="true">
        <circle cx="32" cy="20" r="11" fill="none" stroke="#B7ADA0" strokeWidth="2.4" strokeDasharray="3 3" />
        <line x1="25" y1="27" x2="39" y2="13" stroke="#B7ADA0" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <svg viewBox="120 30 160 175" className="w-14 h-10 overflow-visible" aria-hidden="true">
      {category === 'hats' && (
        <g transform="translate(0, 48)">
          <HatOverlay hat={id as HatId} />
        </g>
      )}
      {category === 'glasses' && (
        <g transform="translate(0, 2)">
          <GlassesOverlay glasses={id as GlassesId} />
        </g>
      )}
      {category === 'neck' && (
        <g transform="translate(0, -52)">
          <NeckOverlay neck={id as NeckId} />
        </g>
      )}
    </svg>
  );
}
