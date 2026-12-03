import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}

export function OfflineIndicator({ liftAboveDock = false }: { liftAboveDock?: boolean }) {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className={`fixed left-4 z-50 flex items-center gap-2 rounded-xl border border-amber-400/50 bg-amber-500/95 px-3 py-2 text-xs font-bold text-slate-950 shadow-lg backdrop-blur-md ${
        liftAboveDock ? 'bottom-24' : 'bottom-4'
      }`}
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>Offline — Pass &amp; Play &amp; Ticket mode ready</span>
    </div>
  );
}
