import { CandyLandmarkId } from '../types/game';

export function PeppermintSvg({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <circle cx="20" cy="20" r="16" fill="#FFFFFF" stroke="#E11D48" strokeWidth="2.5" />
      <path d="M20 4 A16 16 0 0 1 33.8 12 L20 20 Z" fill="#F43F5E" />
      <path d="M36 20 A16 16 0 0 1 28 33.8 L20 20 Z" fill="#F43F5E" />
      <path d="M20 36 A16 16 0 0 1 6.2 28 L20 20 Z" fill="#F43F5E" />
      <path d="M4 20 A16 16 0 0 1 12 6.2 L20 20 Z" fill="#F43F5E" />
      <circle cx="20" cy="20" r="5" fill="#FFF1F2" stroke="#E11D48" strokeWidth="1.5" />
      <path d="M10 12 Q16 8 24 10" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
    </svg>
  );
}

export function GumdropSvg({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <path
        d="M6 31 C6 18 11 12 16 12 C21 12 26 18 26 31 Z"
        fill="#10B981"
        stroke="#047857"
        strokeWidth="2"
      />
      <path
        d="M14 33 C14 17 20 9 26 9 C32 9 36 17 36 33 Z"
        fill="#F43F5E"
        stroke="#BE123C"
        strokeWidth="2"
      />
      <ellipse cx="22" cy="17" rx="2.2" ry="4" transform="rotate(-18 22 17)" fill="#FFE4E6" opacity="0.8" />
      <circle cx="29" cy="25" r="1.1" fill="#FFFFFF" opacity="0.85" />
      <circle cx="25" cy="28" r="1" fill="#FFFFFF" opacity="0.85" />
      <circle cx="31" cy="20" r="1" fill="#FFFFFF" opacity="0.85" />
    </svg>
  );
}

export function LollipopSvg({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <line x1="20" y1="26" x2="20" y2="38" stroke="#F8FAFC" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="20" cy="16" r="12" fill="#EC4899" stroke="#FFFFFF" strokeWidth="2" />
      <path
        d="M20 16 m-8 0 a8 8 0 1 1 16 0 a6 6 0 1 1 -12 0 a3.5 3.5 0 1 1 7 0"
        fill="none"
        stroke="#FDE047"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="15" cy="10" r="2" fill="#FFFFFF" opacity="0.7" />
    </svg>
  );
}

export function IceCreamSvg({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <polygon points="12,20 28,20 20,38" fill="#F59E0B" stroke="#B45309" strokeWidth="1.8" strokeLinejoin="round" />
      <line x1="15" y1="24" x2="25" y2="24" stroke="#B45309" strokeWidth="1.2" opacity="0.55" />
      <line x1="17" y1="29" x2="23" y2="29" stroke="#B45309" strokeWidth="1.2" opacity="0.55" />
      <circle cx="15.5" cy="17" r="6" fill="#F9A8D4" stroke="#DB2777" strokeWidth="1.5" />
      <circle cx="24.5" cy="17" r="6" fill="#38BDF8" stroke="#0284C7" strokeWidth="1.5" />
      <circle cx="20" cy="11.5" r="6" fill="#FEF9C3" stroke="#CA8A04" strokeWidth="1.5" />
      <circle cx="20" cy="5.2" r="2.6" fill="#E11D48" />
    </svg>
  );
}

export function FrostingSvg({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <path d="M10 22 L30 22 L27 36 L13 36 Z" fill="#A855F7" stroke="#6B21A8" strokeWidth="1.8" strokeLinejoin="round" />
      <path
        d="M8 22 C8 16 13 13 20 13 C27 13 32 16 32 22 C30 24 27 23 24 22 C21 24 19 24 16 22 C13 23 10 24 8 22 Z"
        fill="#FDF2F8"
        stroke="#EC4899"
        strokeWidth="1.8"
      />
      <path
        d="M13 14 C13 9 17 7 20 6 C23 7 27 9 27 14 Z"
        fill="#F472B6"
      />
      <circle cx="20" cy="5" r="2.5" fill="#FACC15" stroke="#B45309" strokeWidth="1" />
    </svg>
  );
}

export function CandyCastleSvg({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      {/* Left & Right Turrets */}
      <rect x="6" y="18" width="9" height="24" rx="2" fill="#F472B6" stroke="#FFFFFF" strokeWidth="1.6" />
      <polygon points="4.5,19 10.5,8 16.5,19" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="1.4" strokeLinejoin="round" />
      <rect x="33" y="18" width="9" height="24" rx="2" fill="#F472B6" stroke="#FFFFFF" strokeWidth="1.6" />
      <polygon points="31.5,19 37.5,8 43.5,19" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="1.4" strokeLinejoin="round" />
      {/* Center Keep */}
      <rect x="14" y="15" width="20" height="27" rx="2" fill="#FEF08A" stroke="#FFFFFF" strokeWidth="1.8" />
      <polygon points="12,16 24,3 36,16" fill="#EC4899" stroke="#FFFFFF" strokeWidth="1.6" strokeLinejoin="round" />
      {/* Flag */}
      <line x1="24" y1="3" x2="24" y2="0" stroke="#FFFFFF" strokeWidth="1.6" />
      <polygon points="24,0.5 31,3 24,5.5" fill="#FACC15" />
      {/* Arch Gate */}
      <path d="M19 42 V30 A5 5 0 0 1 29 30 V42 Z" fill="#831843" stroke="#F472B6" strokeWidth="1.5" />
      <circle cx="24" cy="21" r="2.5" fill="#EC4899" />
    </svg>
  );
}

export function LicoriceSwirlSvg({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <circle cx="20" cy="20" r="15" fill="#18181B" stroke="#FB7185" strokeWidth="2.2" />
      <path
        d="M20 20 m-10 0 a10 10 0 1 1 20 0 a7 7 0 1 1 -14 0 a4 4 0 1 1 8 0"
        fill="none"
        stroke="#F43F5E"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <circle cx="20" cy="20" r="2.2" fill="#FDA4AF" />
    </svg>
  );
}

export function CandyLandmarkIllustration({
  id,
  className = 'h-5 w-5',
}: {
  id: CandyLandmarkId;
  className?: string;
}) {
  switch (id) {
    case 'PEPPERMINT':
      return <PeppermintSvg className={className} />;
    case 'GUMDROP':
      return <GumdropSvg className={className} />;
    case 'LOLLIPOP':
      return <LollipopSvg className={className} />;
    case 'ICECREAM':
      return <IceCreamSvg className={className} />;
    case 'FROSTING':
      return <FrostingSvg className={className} />;
  }
}
