import { Download, Smartphone, X } from 'lucide-react';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../context/AppContext';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { ZelligeCorners } from './ZelligeDecor';

interface PWAInstallButtonProps {
  variant?: 'header' | 'menu' | 'footer';
  onAction?: () => void;
}

export const PWA_INSTALL_COPY = {
  fr: {
    buttonLabel: 'Installer l’app',
    shortLabel: 'Installer',
    modalTitle: 'Installer Lamsat Oumi',
    modalSubtitle:
      'Ajoutez Lamsat Oumi sur votre écran d’accueil pour y accéder rapidement comme une application mobile.',
    iosTitle: 'Sur iPhone / iPad (Safari)',
    iosStep1: '1. Appuyez sur le bouton Partager en bas ou en haut de Safari.',
    iosStep2: '2. Faites défiler et choisissez « Sur l’écran d’accueil ».',
    iosStep3: '3. Appuyez sur « Ajouter » en haut à droite.',
    androidTitle: 'Sur Android (Google Chrome)',
    androidStep1: '1. Ouvrez le menu (⋮) en haut à droite de Chrome.',
    androidStep2: '2. Sélectionnez « Installer l’application » ou « Ajouter à l’écran d’accueil ».',
    androidStep3: '3. Confirmez pour lancer Lamsat Oumi en mode plein écran.',
    close: 'Fermer',
  },
  ar: {
    buttonLabel: 'تثبيت التطبيق',
    shortLabel: 'تثبيت',
    modalTitle: 'تثبيت تطبيق لمسة أمي',
    modalSubtitle:
      'أضف لمسة أمي إلى شاشتك الرئيسية للوصول السريع وتجربة استخدام سلسة مثل التطبيق.',
    iosTitle: 'على الآيفون والآيباد (Safari)',
    iosStep1: '1. اضغط على زر المشاركة في شريط Safari.',
    iosStep2: '2. مرر للأسفل واختر «إضافة إلى الشاشة الرئيسية».',
    iosStep3: '3. اضغط على «إضافة» في الأعلى.',
    androidTitle: 'على أندرويد (Google Chrome)',
    androidStep1: '1. افتح قائمة المتصفح (⋮) في أعلى الشاشة.',
    androidStep2: '2. اختر «تثبيت التطبيق» أو «الإضافة إلى الشاشة الرئيسية».',
    androidStep3: '3. أكّد التثبيت لفتح التطبيق في وضع ملء الشاشة.',
    close: 'إغلاق',
  },
  en: {
    buttonLabel: 'Install App',
    shortLabel: 'Install',
    modalTitle: 'Install Lamsat Oumi',
    modalSubtitle:
      'Add Lamsat Oumi to your home screen for quick, app-like access without browser clutter.',
    iosTitle: 'On iPhone / iPad (Safari)',
    iosStep1: '1. Tap the Share button in the Safari toolbar.',
    iosStep2: '2. Scroll down and select "Add to Home Screen".',
    iosStep3: '3. Tap "Add" in the top-right corner.',
    androidTitle: 'On Android (Google Chrome)',
    androidStep1: '1. Open the browser menu (⋮) in the top-right corner.',
    androidStep2: '2. Tap "Install app" or "Add to Home screen".',
    androidStep3: '3. Confirm to launch Lamsat Oumi in standalone mode.',
    close: 'Close',
  },
};

export function PWAInstallButton({ variant = 'menu', onAction }: PWAInstallButtonProps) {
  const { language } = useApp();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const copy = PWA_INSTALL_COPY[language];

  // In the sticky top header, only surface the button when native one-tap install is ready
  // so we never show unnecessary installation prompts.
  if (variant === 'header' && !isInstallable) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) {
        onAction?.();
        return;
      }
    }
    setShowGuide(true);
  };

  return (
    <>
      {variant === 'header' ? (
        <button
          type="button"
          onClick={handleClick}
          aria-label={copy.buttonLabel}
          className="hidden sm:inline-flex items-center gap-1.5 h-10 px-3 rounded-[8px] border border-[#B88A3D]/55 bg-[#FAF4E9] text-[#70452F] hover:border-[#70452F] hover:bg-[#EFE4D1] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 text-[#B88A3D] shrink-0" />
          <span>{copy.shortLabel}</span>
        </button>
      ) : variant === 'footer' ? (
        <button
          type="button"
          onClick={handleClick}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[8px] border border-[#B88A3D]/55 bg-[#46291A]/80 hover:bg-[#70452F] text-xs font-semibold text-[#E8C885] transition-colors whitespace-nowrap cursor-pointer"
        >
          <Smartphone className="w-3.5 h-3.5 shrink-0" />
          <span>{copy.buttonLabel}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-[8px] text-sm font-semibold text-[#70452F] bg-[#FAF4E9]/85 hover:bg-[#B88A3D]/15 border border-[#B88A3D]/30 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <Download className="w-4 h-4 text-[#B88A3D] shrink-0" />
            <span>{copy.buttonLabel}</span>
          </span>
        </button>
      )}

      {showGuide &&
        createPortal(
          <div
            className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-[#331D12]/60 backdrop-blur-xs"
            onClick={() => setShowGuide(false)}
            role="dialog"
            aria-modal="true"
            aria-label={copy.modalTitle}
          >
            <div
              className="relative overflow-hidden w-full max-w-md bg-[#F3E9D8] border border-[#B88A3D]/55 rounded-[12px] p-6 shadow-2xl space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <ZelligeCorners variant="ivory" size="sm" />
              <div className="relative z-10 flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img
                    src="/icons/icon-192x192.png"
                    alt="Lamsat Oumi"
                    width={44}
                    height={44}
                    className="w-11 h-11 rounded-[10px] border border-[#B88A3D]/50 object-cover shrink-0"
                  />
                  <div>
                    <h3 className="font-display text-xl font-bold text-[#70452F]">
                      {copy.modalTitle}
                    </h3>
                    <p className="text-xs text-[#70452F]/85 leading-relaxed">{copy.modalSubtitle}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label={copy.close}
                  className="w-8 h-8 rounded-[8px] border border-[#B88A3D]/40 bg-[#FAF4E9] text-[#70452F] hover:bg-[#70452F] hover:text-[#FAF4E9] flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="relative z-10 bg-[#FAF4E9] border border-[#B88A3D]/35 rounded-[10px] p-4 space-y-2 text-xs text-[#331D12] leading-relaxed">
                <p className="font-bold text-[#70452F]">
                  {isIOS ? copy.iosTitle : copy.androidTitle}
                </p>
                <p>{isIOS ? copy.iosStep1 : copy.androidStep1}</p>
                <p>{isIOS ? copy.iosStep2 : copy.androidStep2}</p>
                <p>{isIOS ? copy.iosStep3 : copy.androidStep3}</p>
              </div>

              <div className="relative z-10 flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="px-4 py-2 rounded-[8px] bg-[#70452F] text-[#FAF4E9] text-xs font-semibold hover:bg-[#563321] transition-colors cursor-pointer"
                >
                  {copy.close}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
