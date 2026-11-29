import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  ImagePlus,
  Moon,
  Palette,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import {
  CustomThemeConfig,
  DEFAULT_CUSTOM_THEME,
} from '../types/theme';

interface CustomThemeModalProps {
  open: boolean;
  initialConfig: CustomThemeConfig | null;
  onClose: () => void;
  onSave: (config: CustomThemeConfig) => boolean;
}

const QUICK_BG_COLORS = [
  '#1E1B4B',
  '#0F172A',
  '#14532D',
  '#4C0519',
  '#F8FAFC',
  '#FFF1F2',
];

const QUICK_ACCENT_COLORS = [
  '#10B981',
  '#3B82F6',
  '#EC4899',
  '#F59E0B',
  '#8B5CF6',
  '#EF4444',
];

const QUICK_HIGHLIGHT_COLORS = [
  '#F59E0B',
  '#FACC15',
  '#22D3EE',
  '#FB7185',
  '#A78BFA',
  '#34D399',
];

function resizeImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Selected file is not a valid image.'));
      img.onload = () => {
        const maxSide = 1280;
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          if (width >= height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, width);
        canvas.height = Math.max(1, height);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Could not process image.'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        try {
          const dataUrl = canvas.toDataURL('image/jpeg', 0.75);
          resolve(dataUrl);
        } catch {
          reject(new Error('Could not encode image.'));
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function CustomThemeModal({
  open,
  initialConfig,
  onClose,
  onSave,
}: CustomThemeModalProps) {
  const [name, setName] = useState(DEFAULT_CUSTOM_THEME.name);
  const [isLight, setIsLight] = useState(DEFAULT_CUSTOM_THEME.isLight);
  const [backgroundColor, setBackgroundColor] = useState(
    DEFAULT_CUSTOM_THEME.backgroundColor
  );
  const [accentColor, setAccentColor] = useState(
    DEFAULT_CUSTOM_THEME.accentColor
  );
  const [secondaryColor, setSecondaryColor] = useState(
    DEFAULT_CUSTOM_THEME.secondaryColor
  );
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const src = initialConfig ?? DEFAULT_CUSTOM_THEME;
    setName(src.name);
    setIsLight(src.isLight);
    setBackgroundColor(src.backgroundColor);
    setAccentColor(src.accentColor);
    setSecondaryColor(src.secondaryColor);
    setImageDataUrl(src.imageDataUrl);
    setErrorMsg(null);
  }, [open, initialConfig]);

  if (!open) return null;

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMsg(null);
    setIsProcessingImage(true);
    try {
      const dataUrl = await resizeImageToDataUrl(file);
      setImageDataUrl(dataUrl);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not load that picture.'
      );
    } finally {
      setIsProcessingImage(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const cleaned: CustomThemeConfig = {
      name: name.trim().slice(0, 20) || 'My Theme',
      isLight,
      backgroundColor,
      accentColor,
      secondaryColor,
      imageDataUrl,
    };
    const saved = onSave(cleaned);
    if (!saved) {
      setErrorMsg(
        'Could not save theme in browser storage. Try removing or choosing a smaller picture.'
      );
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Create Your Own Theme"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-md overflow-y-auto"
      style={{ backgroundColor: 'var(--modal-backdrop)' }}
    >
      <div
        className="glass-surface relative my-auto w-full max-w-lg rounded-3xl p-5 sm:p-6"
        style={{ backgroundColor: 'var(--surface-solid)' }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="theme-accent-box flex h-10 w-10 items-center justify-center rounded-xl shrink-0">
              <Palette className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-extrabold theme-text">
                Create Your Own Theme
              </h2>
              <p className="text-xs theme-text-muted">
                Saved on your device only — does not change other players&apos; screens.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="theme-panel inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl hover:opacity-80 shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {/* Live Frosted Glass Preview */}
          <div
            className="relative overflow-hidden rounded-2xl border p-4"
            style={{
              backgroundColor,
              borderColor: accentColor,
            }}
          >
            {imageDataUrl && (
              <>
                <img
                  src={imageDataUrl}
                  alt="Custom theme background preview"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 h-full w-full object-cover"
                />
                <div
                  className="absolute inset-0"
                  style={{
                    backgroundColor: isLight
                      ? 'rgba(248, 250, 252, 0.36)'
                      : 'rgba(11, 15, 25, 0.45)',
                  }}
                />
              </>
            )}

            <div
              className="relative z-10 rounded-xl border p-3.5 backdrop-blur-md"
              style={{
                backgroundColor: isLight
                  ? 'rgba(255, 255, 255, 0.84)'
                  : 'rgba(15, 23, 42, 0.76)',
                borderColor: accentColor,
                color: isLight ? '#0F172A' : '#FFFFFF',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold truncate">
                  {name.trim() || 'My Theme'}
                </span>
                <span
                  className="rounded-lg px-2 py-0.5 text-[11px] font-bold"
                  style={{
                    backgroundColor: accentColor,
                    color: '#FFFFFF',
                  }}
                >
                  Button
                </span>
              </div>
              <div className="mt-2.5 flex items-center gap-2">
                <span
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border text-xs font-mono font-bold"
                  style={{
                    backgroundColor: accentColor,
                    borderColor: '#FFFFFF',
                    color: '#FFFFFF',
                  }}
                >
                  14
                </span>
                <span
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border text-xs font-mono font-bold"
                  style={{
                    backgroundColor: secondaryColor,
                    borderColor: '#FFFFFF',
                    color: '#0F172A',
                  }}
                >
                  77
                </span>
                <span className="text-[11px] opacity-85">
                  Frosted glass card preview
                </span>
              </div>
            </div>
          </div>

          {/* Theme Name + Glass Style */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="custom-theme-name"
                className="block text-xs font-bold theme-text"
              >
                Theme Name
              </label>
              <input
                id="custom-theme-name"
                type="text"
                maxLength={20}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Ocean Sunset"
                className="theme-input mt-1.5 w-full min-h-[44px] rounded-xl px-3 text-sm focus:outline-none"
              />
            </div>

            <div>
              <span className="block text-xs font-bold theme-text">
                Card Style
              </span>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setIsLight(false)}
                  className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-2.5 text-xs font-bold transition-all ${
                    !isLight ? 'theme-accent-box' : 'theme-panel'
                  }`}
                >
                  <Moon className="h-3.5 w-3.5" />
                  <span>Dark Glass</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsLight(true)}
                  className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-2.5 text-xs font-bold transition-all ${
                    isLight ? 'theme-accent-box' : 'theme-panel'
                  }`}
                >
                  <Sun className="h-3.5 w-3.5" />
                  <span>Light Glass</span>
                </button>
              </div>
            </div>
          </div>

          {/* Colors */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {/* Background Color */}
            <div className="theme-panel rounded-xl p-3">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="custom-bg-color"
                  className="text-xs font-bold theme-text"
                >
                  Background
                </label>
                <input
                  id="custom-bg-color"
                  type="color"
                  value={backgroundColor}
                  onChange={(e) => setBackgroundColor(e.target.value)}
                  className="h-7 w-9 cursor-pointer rounded border border-white/20 bg-transparent p-0"
                />
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {QUICK_BG_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Background color ${hex}`}
                    onClick={() => setBackgroundColor(hex)}
                    className={`h-5 w-5 rounded-full border ${
                      backgroundColor.toLowerCase() === hex.toLowerCase()
                        ? 'ring-2 ring-emerald-400 border-white'
                        : 'border-white/30'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>

            {/* Accent Color */}
            <div className="theme-panel rounded-xl p-3">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="custom-accent-color"
                  className="text-xs font-bold theme-text"
                >
                  Main Color
                </label>
                <input
                  id="custom-accent-color"
                  type="color"
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value)}
                  className="h-7 w-9 cursor-pointer rounded border border-white/20 bg-transparent p-0"
                />
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {QUICK_ACCENT_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Main color ${hex}`}
                    onClick={() => setAccentColor(hex)}
                    className={`h-5 w-5 rounded-full border ${
                      accentColor.toLowerCase() === hex.toLowerCase()
                        ? 'ring-2 ring-emerald-400 border-white'
                        : 'border-white/30'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>

            {/* Secondary / Highlight Color */}
            <div className="theme-panel rounded-xl p-3">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="custom-highlight-color"
                  className="text-xs font-bold theme-text"
                >
                  Highlight
                </label>
                <input
                  id="custom-highlight-color"
                  type="color"
                  value={secondaryColor}
                  onChange={(e) => setSecondaryColor(e.target.value)}
                  className="h-7 w-9 cursor-pointer rounded border border-white/20 bg-transparent p-0"
                />
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {QUICK_HIGHLIGHT_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Highlight color ${hex}`}
                    onClick={() => setSecondaryColor(hex)}
                    className={`h-5 w-5 rounded-full border ${
                      secondaryColor.toLowerCase() === hex.toLowerCase()
                        ? 'ring-2 ring-emerald-400 border-white'
                        : 'border-white/30'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Background Image Upload */}
          <div className="theme-panel rounded-xl p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold theme-text">
                  Background Picture (Optional)
                </div>
                <div className="text-[11px] theme-text-muted">
                  Pick any photo from your device
                </div>
              </div>
              <div className="flex items-center gap-2">
                <label className="theme-accent-box inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl px-3 text-xs font-bold hover:opacity-90">
                  <ImagePlus className="h-3.5 w-3.5" />
                  <span>
                    {isProcessingImage
                      ? 'Loading…'
                      : imageDataUrl
                      ? 'Change Picture'
                      : 'Upload Picture'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={isProcessingImage}
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </label>
                {imageDataUrl && (
                  <button
                    type="button"
                    onClick={() => setImageDataUrl(null)}
                    aria-label="Remove background picture"
                    className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-rose-500/40 bg-rose-500/15 px-2.5 text-xs font-bold text-rose-500 hover:bg-rose-500/25"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remove</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-500/45 bg-rose-500/15 px-3 py-2.5 text-xs font-medium text-rose-500"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="theme-panel flex-1 min-h-[46px] rounded-2xl px-4 text-xs font-bold hover:opacity-85"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isProcessingImage}
              className="theme-cta flex-1 min-h-[46px] inline-flex items-center justify-center gap-1.5 rounded-2xl px-4 text-xs font-bold hover:brightness-105 disabled:opacity-60"
            >
              <Check className="h-4 w-4" />
              <span>Save &amp; Apply Theme</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
