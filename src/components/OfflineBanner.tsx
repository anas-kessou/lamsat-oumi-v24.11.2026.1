import { RefreshCw, WifiOff } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

const OFFLINE_COPY = {
  fr: {
    offlineTitle: 'Vous êtes hors connexion',
    offlineBody:
      'Une connexion Internet est nécessaire pour charger les produits à jour et ouvrir WhatsApp.',
    retry: 'Actualiser',
  },
  ar: {
    offlineTitle: 'أنت غير متصل بالإنترنت',
    offlineBody:
      'يلزم اتصال بالإنترنت لعرض المنتجات المحدّثة وإتمام الطلب عبر واتساب.',
    retry: 'تحديث',
  },
  en: {
    offlineTitle: 'You are currently offline',
    offlineBody:
      'An internet connection is required to load live products and open WhatsApp checkout.',
    retry: 'Retry',
  },
};

export function OfflineBanner() {
  const isOnline = useOnlineStatus();
  const { language, refreshCatalog } = useApp();

  if (isOnline) return null;

  const copy = OFFLINE_COPY[language];

  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-[#563321] text-[#FAF4E9] border-b border-[#B88A3D]/50 px-4 py-2.5 text-xs"
    >
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <WifiOff className="w-4 h-4 text-[#E8C885] shrink-0" />
          <p className="leading-snug">
            <strong className="font-semibold text-[#E8C885]">{copy.offlineTitle} :</strong>{' '}
            <span>{copy.offlineBody}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => void refreshCatalog()}
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[6px] bg-[#B88A3D] text-white font-semibold hover:bg-[#A07630] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>{copy.retry}</span>
        </button>
      </div>
    </div>
  );
}
