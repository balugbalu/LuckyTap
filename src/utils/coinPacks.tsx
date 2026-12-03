import type { ComponentType } from 'react';
import {
  Award,
  Bird,
  Candy,
  Cat,
  Cherry,
  Cookie,
  Crown,
  Dog,
  Fish,
  Gamepad2,
  Gem,
  Ghost,
  IceCreamCone,
  Moon,
  Rocket,
  Shield,
  Sparkles,
  Star,
  Sun,
  Swords,
} from 'lucide-react';
import { CoinIconPackId } from '../types/game';

export type CoinLucideIcon = ComponentType<{ className?: string }>;

export interface CoinIconPackDef {
  id: CoinIconPackId;
  label: string;
  tagline: string;
  icons: [CoinLucideIcon, CoinLucideIcon, CoinLucideIcon, CoinLucideIcon] | null;
}

export const COIN_ICON_PACKS: CoinIconPackDef[] = [
  {
    id: 'CLASSIC',
    label: 'Classic',
    tagline: 'Initials & Numbers',
    icons: null,
  },
  {
    id: 'ROYALTY',
    label: 'Royalty',
    tagline: 'Crown · Gem · Shield · Award',
    icons: [Crown, Gem, Shield, Award],
  },
  {
    id: 'COSMOS',
    label: 'Cosmos',
    tagline: 'Star · Sun · Moon · Sparkles',
    icons: [Star, Sun, Moon, Sparkles],
  },
  {
    id: 'TREATS',
    label: 'Sweets',
    tagline: 'Candy · Cookie · Cherry · Cone',
    icons: [Candy, Cookie, Cherry, IceCreamCone],
  },
  {
    id: 'ARCADE',
    label: 'Arcade',
    tagline: 'Rocket · Pad · Ghost · Swords',
    icons: [Rocket, Gamepad2, Ghost, Swords],
  },
  {
    id: 'PETS',
    label: 'Critters',
    tagline: 'Cat · Dog · Bird · Fish',
    icons: [Cat, Dog, Bird, Fish],
  },
];

export const COIN_PACK_STORAGE_KEY = 'luckytap_coin_pack_v1';

export function isValidCoinPackId(val: unknown): val is CoinIconPackId {
  return (
    typeof val === 'string' &&
    COIN_ICON_PACKS.some((pack) => pack.id === val)
  );
}

export function getSavedCoinPack(): CoinIconPackId {
  try {
    const raw = localStorage.getItem(COIN_PACK_STORAGE_KEY);
    if (isValidCoinPackId(raw)) return raw;
  } catch {}
  return 'ROYALTY';
}

export function saveCoinPack(packId: CoinIconPackId): void {
  try {
    localStorage.setItem(COIN_PACK_STORAGE_KEY, packId);
  } catch {}
}

export function getCoinPackDef(packId?: CoinIconPackId): CoinIconPackDef {
  return (
    COIN_ICON_PACKS.find((p) => p.id === packId) ?? COIN_ICON_PACKS[0]
  );
}

export function CoinGlyph({
  packId,
  slotIndex = 0,
  fallbackText,
  iconClassName = 'h-3 w-3 sm:h-3.5 sm:w-3.5',
  textClassName = 'font-mono text-[8px] sm:text-[10px] font-extrabold leading-none',
}: {
  packId?: CoinIconPackId;
  slotIndex?: number;
  fallbackText: string;
  iconClassName?: string;
  textClassName?: string;
}) {
  const pack = getCoinPackDef(packId);
  if (!pack.icons) {
    return <span className={textClassName}>{fallbackText}</span>;
  }
  const Icon = pack.icons[((slotIndex % 4) + 4) % 4];
  return <Icon className={iconClassName} aria-hidden="true" />;
}
