import { Check } from 'lucide-react';
import { CoinIconPackId } from '../types/game';
import { COIN_ICON_PACKS } from '../utils/coinPacks';

interface CoinPackPickerProps {
  value: CoinIconPackId;
  onChange: (packId: CoinIconPackId) => void;
  title?: string;
  compact?: boolean;
}

export function CoinPackPicker({
  value,
  onChange,
  title = 'Choose Your Coin Icon Pack',
  compact = false,
}: CoinPackPickerProps) {
  return (
    <div className="space-y-2.5">
      {title && (
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs sm:text-sm font-semibold theme-text">
            {title}
          </span>
          <span className="text-[11px] font-semibold theme-accent-text">
            {COIN_ICON_PACKS.find((p) => p.id === value)?.label ?? 'Classic'}
          </span>
        </div>
      )}

      <div
        className={`grid gap-2 ${
          compact ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2 sm:grid-cols-3'
        }`}
      >
        {COIN_ICON_PACKS.map((pack) => {
          const active = pack.id === value;
          return (
            <button
              key={pack.id}
              type="button"
              onClick={() => onChange(pack.id)}
              className={`flex flex-col items-start gap-1.5 rounded-2xl border p-2.5 text-left transition-all min-h-[44px] ${
                active ? 'theme-accent-box' : 'theme-panel hover:opacity-90'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-1">
                <span className="text-xs font-bold theme-text truncate">
                  {pack.label}
                </span>
                {active && (
                  <Check className="h-3.5 w-3.5 shrink-0 theme-accent-text" />
                )}
              </div>

              <div className="flex items-center gap-1">
                {pack.icons ? (
                  pack.icons.map((Icon, idx) => (
                    <span
                      key={idx}
                      className="theme-input flex h-6 w-6 items-center justify-center rounded-full"
                    >
                      <Icon className="h-3.5 w-3.5 theme-text" />
                    </span>
                  ))
                ) : (
                  ['A', '1', '2', '3'].map((lbl) => (
                    <span
                      key={lbl}
                      className="theme-input flex h-6 w-6 items-center justify-center rounded-full font-mono text-[10px] font-extrabold theme-text"
                    >
                      {lbl}
                    </span>
                  ))
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
