import { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, X, AlertCircle, SwitchCamera } from 'lucide-react';

import { isValidGuid } from '../utils/tickets';

interface QrScannerModalProps {
  open: boolean;
  onClose: () => void;
  onDetectedRoomId: (roomId: string, roomGuid?: string) => void;
}

function extractRoomInviteFromQr(
  rawText: string
): { roomId: string; roomGuid?: string } | null {
  const trimmed = rawText.trim();
  if (!trimmed) return null;

  // 1. Direct 6-character Room ID
  if (/^[A-Za-z0-9]{6}$/.test(trimmed)) {
    return { roomId: trimmed.toUpperCase() };
  }

  // 2. Full URL or query string containing ?room=XXXXXX&guid=...
  try {
    const parsed = new URL(trimmed, window.location.origin);
    const param = parsed.searchParams.get('room');
    const guidParam = parsed.searchParams.get('guid');
    if (param) {
      const cleaned = param.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (cleaned.length === 6) {
        return {
          roomId: cleaned,
          roomGuid: guidParam && isValidGuid(guidParam) ? guidParam.trim() : undefined,
        };
      }
    }
  } catch {
    // Fall back to regex match
  }

  const match = trimmed.match(/[?&]room=([A-Za-z0-9]{6})/i);
  if (match && match[1]) {
    const guidMatch = trimmed.match(/[?&]guid=([0-9a-f-]{36})/i);
    return {
      roomId: match[1].toUpperCase(),
      roomGuid:
        guidMatch && guidMatch[1] && isValidGuid(guidMatch[1])
          ? guidMatch[1]
          : undefined,
    };
  }

  return null;
}

export function QrScannerModal({
  open,
  onClose,
  onDetectedRoomId,
}: QrScannerModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>(
    'environment'
  );
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [scanHint, setScanHint] = useState<string>(
    'Point your camera at the room QR code'
  );

  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    setCameraError(null);
    setScanHint('Point your camera at the room QR code');

    const stopStream = () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
    };

    const startCamera = async () => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError(
          'Camera access is not available in this browser. Make sure you are on HTTPS.'
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facingMode } },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        const video = videoRef.current;
        if (!video) return;

        video.srcObject = stream;
        await video.play();

        let lastScanAt = 0;

        const scanFrame = (now: number) => {
          if (cancelled) return;
          rafRef.current = requestAnimationFrame(scanFrame);

          // Scan at ~12 fps to keep battery & CPU light
          if (now - lastScanAt < 80) return;
          lastScanAt = now;

          if (video.readyState < video.HAVE_ENOUGH_DATA) return;
          const width = video.videoWidth;
          const height = video.videoHeight;
          if (!width || !height) return;

          let canvas = canvasRef.current;
          if (!canvas) {
            canvas = document.createElement('canvas');
            canvasRef.current = canvas;
          }
          if (canvas.width !== width) canvas.width = width;
          if (canvas.height !== height) canvas.height = height;

          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (!ctx) return;

          ctx.drawImage(video, 0, 0, width, height);
          const imageData = ctx.getImageData(0, 0, width, height);
          const decoded = jsQR(imageData.data, width, height, {
            inversionAttempts: 'attemptBoth',
          });

          if (decoded && decoded.data) {
            const invite = extractRoomInviteFromQr(decoded.data);
            if (invite) {
              stopStream();
              onDetectedRoomId(invite.roomId, invite.roomGuid);
              onClose();
            } else {
              setScanHint(
                'QR code found, but it is not a LuckyTap room link.'
              );
            }
          }
        };

        rafRef.current = requestAnimationFrame(scanFrame);
      } catch (err) {
        if (cancelled) return;
        const msg =
          err instanceof Error && err.name === 'NotAllowedError'
            ? 'Camera permission was blocked. Please allow camera access and try again.'
            : err instanceof Error && err.name === 'NotFoundError'
            ? 'No camera was found on this device.'
            : 'Could not open camera. Please check permissions or enter the 6-character Room ID manually.';
        setCameraError(msg);
      }
    };

    startCamera();

    return () => {
      cancelled = true;
      stopStream();
    };
  }, [open, facingMode, onClose, onDetectedRoomId]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Scan Room QR Code"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-md"
      style={{ backgroundColor: 'var(--modal-backdrop)' }}
    >
      <div
        className="glass-surface relative w-full max-w-md overflow-hidden rounded-3xl p-5 sm:p-6"
        style={{ backgroundColor: 'var(--surface-solid)' }}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="theme-accent-box flex h-9 w-9 items-center justify-center rounded-xl">
              <Camera className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold theme-text">
                Scan Room QR Code
              </h2>
              <p className="text-xs theme-text-muted">
                Join instantly from another screen
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                setFacingMode((m) =>
                  m === 'environment' ? 'user' : 'environment'
                )
              }
              aria-label="Switch camera"
              className="theme-panel inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl hover:opacity-80"
            >
              <SwitchCamera className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close scanner"
              className="theme-panel inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl hover:opacity-80"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Camera Preview Viewfinder */}
        <div className="relative mt-4 aspect-square w-full overflow-hidden rounded-2xl border border-white/[0.12] bg-slate-950">
          {cameraError ? (
            <div className="flex h-full flex-col items-center justify-center p-6 text-center">
              <AlertCircle className="h-10 w-10 text-rose-400" />
              <p className="mt-3 text-sm font-medium text-rose-200">
                {cameraError}
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-5 min-h-[44px] rounded-xl border border-white/[0.12] bg-white/[0.08] px-5 text-xs font-semibold text-white hover:bg-white/[0.14]"
              >
                Enter Code Manually
              </button>
            </div>
          ) : (
            <>
              <video
                ref={videoRef}
                playsInline
                muted
                autoPlay
                className="h-full w-full object-cover"
              />
              {/* Clean Corner Viewfinder Frame */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
              >
                <div className="relative h-56 w-56 rounded-2xl border border-white/20 shadow-[0_0_0_9999px_rgba(11,15,25,0.45)]">
                  <span className="absolute -left-0.5 -top-0.5 h-6 w-6 rounded-tl-xl border-l-4 border-t-4 border-emerald-400" />
                  <span className="absolute -right-0.5 -top-0.5 h-6 w-6 rounded-tr-xl border-r-4 border-t-4 border-emerald-400" />
                  <span className="absolute -bottom-0.5 -left-0.5 h-6 w-6 rounded-bl-xl border-b-4 border-l-4 border-emerald-400" />
                  <span className="absolute -bottom-0.5 -right-0.5 h-6 w-6 rounded-br-xl border-b-4 border-r-4 border-emerald-400" />
                </div>
              </div>
            </>
          )}
        </div>

        {!cameraError && (
          <p className="mt-3 text-center text-xs font-semibold theme-text-soft">
            {scanHint}
          </p>
        )}
      </div>
    </div>
  );
}
