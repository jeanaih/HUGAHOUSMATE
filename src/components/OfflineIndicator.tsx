import { WifiOff } from 'lucide-react';
import { useEffect, useState } from 'react';

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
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

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed bottom-3 left-1/2 -translate-x-1/2 z-50 flex items-center gap-1.5 rounded-full bg-[#2B1B12]/92 border-2 border-[#F59E0B] px-3 py-1 text-[11px] font-extrabold text-[#FDE68A] shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#FBBF24] shrink-0" aria-hidden="true" />
      <span>Offline Mode — Cached game data active</span>
    </div>
  );
}
