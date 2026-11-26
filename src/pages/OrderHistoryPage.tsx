import { Clock, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { ReturnHomeLink } from '../components/ReturnHomeLink';
import { Button, buttonClasses } from '../components/ui/Button';
import { WhatsappIcon } from '../components/WhatsappIcon';
import { ZelligeCorners, ZelligeDivider } from '../components/ZelligeDecor';
import { useApp } from '../context/AppContext';
import { formatMad } from '../utils/assortmentMath';
import { buildWhatsappUrl } from '../utils/whatsapp';

export function OrderHistoryPage() {
  const {
    language,
    t,
    orderHistory,
    settings,
    replaceCartWithItems,
    setIsCartOpen,
    showToast,
  } = useApp();

  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="relative overflow-hidden bg-[#FAF4E9]/90 border border-[#B88A3D]/40 rounded-[10px] p-6 sm:p-8 space-y-3">
        <ZelligeCorners variant="ivory" size="sm" />
        <div className="relative z-10 space-y-3">
          <ReturnHomeLink />
          <div className="space-y-2">
            <h1 className="font-display text-4xl font-bold text-[#70452F]">{t.history.title}</h1>
            <p className="text-sm text-[#70452F]/85">{t.history.subtitle}</p>
          </div>
        </div>
      </div>

      <ZelligeDivider className="!px-0" />

      <div className="p-4 rounded-[10px] bg-[#FAF4E9] border border-[#B88A3D]/35 text-xs text-[#70452F] leading-relaxed">
        {t.history.notice}
      </div>

      {orderHistory.length === 0 ? (
        <div className="py-16 text-center bg-[#FAF4E9] border border-[#B88A3D]/30 rounded-[10px] space-y-3">
          <Clock className="w-8 h-8 text-[#B88A3D] mx-auto opacity-80" />
          <p className="text-sm text-[#70452F]">{t.history.empty}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {orderHistory.map((record) => {
            const whatsappUrl = buildWhatsappUrl(
              settings.whatsapp_number,
              record.whatsappMessage
            );
            const isOpen = expandedId === record.id;

            return (
              <article
                key={record.id}
                className="bg-[#FAF4E9] border border-[#B88A3D]/35 rounded-[10px] p-6 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#70452F]">
                      <span className="font-bold text-[#331D12] tabular-nums">
                        {record.reference}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{new Date(record.createdAt).toLocaleString()}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-[#B88A3D]">
                        {t.history.statuses[record.status]}
                      </span>
                    </div>
                    <p className="font-display text-2xl font-bold text-[#331D12] tabular-nums">
                      {formatMad(record.totalMad, language)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        replaceCartWithItems(record.items);
                        setIsCartOpen(true);
                        showToast(t.cart.addedToast);
                      }}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{t.history.reorder}</span>
                    </Button>

                    {whatsappUrl && (
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={buttonClasses({ variant: 'whatsapp', size: 'sm' })}
                      >
                        <WhatsappIcon className="w-3.5 h-3.5 text-white" />
                        <span>{t.history.reopenWhatsapp}</span>
                      </a>
                    )}
                  </div>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => setExpandedId(isOpen ? null : record.id)}
                    className="text-xs font-semibold text-[#70452F] hover:text-[#B88A3D] hover:underline cursor-pointer"
                  >
                    {t.history.viewMessage}
                  </button>
                  {isOpen && (
                    <pre className="mt-3 p-4 rounded-[8px] bg-[#F3E9D8] border border-[#B88A3D]/30 text-xs text-[#331D12] whitespace-pre-wrap font-sans leading-relaxed">
                      {record.whatsappMessage}
                    </pre>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
