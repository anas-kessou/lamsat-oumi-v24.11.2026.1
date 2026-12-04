import {
  Check,
  ChevronDown,
  Download,
  Globe,
  Info,
  Mail,
  MessageCircle,
  Settings,
  Smartphone,
  X,
} from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { Language } from '../types';
import { buildMailtoHref } from '../utils/security';
import {
  buildWhatsappSupportMessage,
  buildWhatsappUrl,
  isSafeExternalUrl,
  isValidWhatsappNumber,
} from '../utils/whatsapp';
import { PWA_INSTALL_COPY } from './PWAInstallButton';
import { SocialLinks } from './SocialLinks';
import { ZelligeCorner, ZelligePatternBg } from './ZelligeDecor';

const LANGUAGE_OPTIONS: { code: Language; label: string }[] = [
  { code: 'ar', label: 'العربية' },
  { code: 'fr', label: 'Français' },
  { code: 'en', label: 'English' },
];

interface SettingsPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SettingsPanel({ isOpen, onClose }: SettingsPanelProps) {
  const { language, setLanguage, settings, t } = useApp();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showInstallSteps, setShowInstallSteps] = useState(false);

  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const pressedOutsideRef = useRef(false);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
      setShowInstallSteps(false);
    }
  }, [isOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      setShowInstallSteps(false);
      onClose();
    };

    const isOutsideBounds = (clientX: number, clientY: number) => {
      const rect = dialog.getBoundingClientRect();
      return (
        clientX < rect.left ||
        clientX > rect.right ||
        clientY < rect.top ||
        clientY > rect.bottom
      );
    };

    const handlePointerDown = (e: PointerEvent) => {
      pressedOutsideRef.current = isOutsideBounds(e.clientX, e.clientY);
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (pressedOutsideRef.current && isOutsideBounds(e.clientX, e.clientY)) {
        dialog.close();
      }
      pressedOutsideRef.current = false;
    };

    dialog.addEventListener('close', handleClose);
    dialog.addEventListener('pointerdown', handlePointerDown);
    dialog.addEventListener('pointerup', handlePointerUp);

    return () => {
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('pointerdown', handlePointerDown);
      dialog.removeEventListener('pointerup', handlePointerUp);
    };
  }, [onClose]);

  const mailtoHref = buildMailtoHref(settings.contact_email);
  const cleanEmail = mailtoHref ? settings.contact_email.trim() : '';

  const hasSocialLinks = [
    settings.instagram_url,
    settings.facebook_url,
    settings.tiktok_url,
  ].some((url) => isSafeExternalUrl(url || ''));

  const whatsappSupportUrl = isValidWhatsappNumber(settings.whatsapp_number)
    ? buildWhatsappUrl(
        settings.whatsapp_number,
        buildWhatsappSupportMessage(settings, language)
      )
    : '';

  const installCopy = PWA_INSTALL_COPY[language];

  const handleInstallClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) {
        onClose();
        return;
      }
    }
    setShowInstallSteps((prev) => !prev);
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
      className="m-auto sm:ms-auto sm:me-4 sm:my-4 w-[calc(100vw-1.5rem)] max-w-md max-h-[calc(100dvh-2rem)] rounded-[16px] border border-[#B88A3D]/55 bg-[#F3E9D8] text-[#331D12] shadow-2xl p-0 overflow-hidden"
    >
      <div className="relative flex flex-col max-h-[calc(100dvh-2rem)] overflow-hidden">
        <ZelligePatternBg variant="ivory" />
        <ZelligeCorner position="bottom-right" variant="ivory" size="sm" />

        {/* Sticky Panel Header */}
        <div className="relative z-10 flex items-center justify-between gap-3 px-5 py-4 bg-[#FAF4E9]/95 border-b border-[#B88A3D]/35">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-[10px] bg-[#70452F] text-[#FAF4E9] inline-flex items-center justify-center shrink-0 border border-[#B88A3D]/50">
              <Settings className="w-4 h-4 text-[#E8C885]" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2
                id={titleId}
                className="font-display text-xl font-bold text-[#70452F] leading-tight truncate"
              >
                {t.settingsMenu.title}
              </h2>
              <p className="text-[11px] text-[#70452F]/80 truncate">
                {t.settingsMenu.subtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.settingsMenu.closeLabel}
            className="w-9 h-9 rounded-[10px] border border-[#B88A3D]/45 bg-[#F3E9D8] text-[#70452F] hover:bg-[#70452F] hover:text-[#FAF4E9] inline-flex items-center justify-center transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B88A3D]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Settings Sections */}
        <div className="relative z-10 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-4">
          {/* A. Language Selection */}
          <section
            aria-label={t.settingsMenu.languageTitle}
            className="rounded-[12px] bg-[#FAF4E9]/95 border border-[#B88A3D]/35 p-3.5 space-y-2.5"
          >
            <div className="flex items-center gap-2 text-xs font-bold text-[#70452F]">
              <Globe className="w-4 h-4 text-[#B88A3D] shrink-0" aria-hidden="true" />
              <span>{t.settingsMenu.languageTitle}</span>
            </div>

            <div className="grid grid-cols-3 gap-2" role="group" aria-label={t.settingsMenu.languageTitle}>
              {LANGUAGE_OPTIONS.map((opt) => {
                const active = language === opt.code;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setLanguage(opt.code)}
                    className={`min-h-[40px] flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-[9px] text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B88A3D] ${
                      active
                        ? 'bg-[#70452F] text-[#FAF4E9] shadow-xs'
                        : 'bg-[#F3E9D8] text-[#70452F] hover:bg-[#B88A3D]/20 border border-[#B88A3D]/30'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {active && <Check className="w-3.5 h-3.5 text-[#E8C885] shrink-0" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </section>

          {/* B. Customer Support via WhatsApp */}
          {whatsappSupportUrl && (
            <section
              aria-label={t.settingsMenu.supportTitle}
              className="rounded-[12px] bg-[#FAF4E9]/95 border border-[#B88A3D]/35 p-3.5 space-y-2"
            >
              <p className="text-xs font-bold text-[#70452F]">{t.settingsMenu.supportTitle}</p>
              <a
                href={whatsappSupportUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={onClose}
                className="w-full min-h-[44px] flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-[10px] bg-[#25D366]/12 hover:bg-[#25D366]/20 border border-[#25D366]/40 text-xs sm:text-sm font-semibold text-[#166534] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25D366]"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <MessageCircle className="w-4 h-4 text-[#16A34A] shrink-0" aria-hidden="true" />
                  <span className="truncate">{t.settingsMenu.supportAction}</span>
                </span>
              </a>
            </section>
          )}

          {/* C. Contact Email */}
          {mailtoHref && (
            <section
              aria-label={t.settingsMenu.contactEmailTitle}
              className="rounded-[12px] bg-[#FAF4E9]/95 border border-[#B88A3D]/35 p-3.5 space-y-2"
            >
              <p className="text-xs font-bold text-[#70452F]">{t.settingsMenu.contactEmailTitle}</p>
              <a
                href={mailtoHref}
                className="w-full min-h-[44px] flex items-center gap-2.5 px-3.5 py-2.5 rounded-[10px] bg-[#F3E9D8] hover:bg-[#EAE0CD] border border-[#B88A3D]/30 text-xs sm:text-sm font-semibold text-[#331D12] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B88A3D]"
              >
                <Mail className="w-4 h-4 text-[#B88A3D] shrink-0" aria-hidden="true" />
                <span className="truncate" dir="ltr">
                  {cleanEmail}
                </span>
              </a>
            </section>
          )}

          {/* D. Social Media Links */}
          {hasSocialLinks && (
            <section
              aria-label={t.settingsMenu.socialTitle}
              className="rounded-[12px] bg-[#FAF4E9]/95 border border-[#B88A3D]/35 p-3.5 space-y-2.5"
            >
              <p className="text-xs font-bold text-[#70452F]">{t.settingsMenu.socialTitle}</p>
              <SocialLinks showLabels />
            </section>
          )}

          {/* E. Install App (hidden when already installed) */}
          {!isInstalled && (
            <section
              aria-label={t.settingsMenu.installTitle}
              className="rounded-[12px] bg-[#FAF4E9]/95 border border-[#B88A3D]/35 p-3.5 space-y-2.5"
            >
              <div className="flex items-center gap-2 text-xs font-bold text-[#70452F]">
                <Smartphone className="w-4 h-4 text-[#B88A3D] shrink-0" aria-hidden="true" />
                <span>{t.settingsMenu.installTitle}</span>
              </div>

              <button
                type="button"
                onClick={handleInstallClick}
                aria-expanded={!isInstallable ? showInstallSteps : undefined}
                className="w-full min-h-[44px] flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-[10px] bg-[#F3E9D8] hover:bg-[#EAE0CD] border border-[#B88A3D]/40 text-xs sm:text-sm font-semibold text-[#70452F] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B88A3D]"
              >
                <span className="flex items-center gap-2.5">
                  <Download className="w-4 h-4 text-[#B88A3D] shrink-0" aria-hidden="true" />
                  <span>{installCopy.buttonLabel}</span>
                </span>
                {!isInstallable && (
                  <ChevronDown
                    className={`w-4 h-4 text-[#B88A3D] transition-transform ${
                      showInstallSteps ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                )}
              </button>

              {!isInstallable && isIOS && !showInstallSteps && (
                <p className="text-[11px] text-[#70452F]/85 leading-relaxed px-1">
                  {t.settingsMenu.installIosHint}
                </p>
              )}

              {showInstallSteps && (
                <div className="rounded-[10px] bg-[#F3E9D8] border border-[#B88A3D]/30 p-3 space-y-1.5 text-xs text-[#331D12] leading-relaxed">
                  <p className="font-bold text-[#70452F]">
                    {isIOS ? installCopy.iosTitle : installCopy.androidTitle}
                  </p>
                  <p>{isIOS ? installCopy.iosStep1 : installCopy.androidStep1}</p>
                  <p>{isIOS ? installCopy.iosStep2 : installCopy.androidStep2}</p>
                  <p>{isIOS ? installCopy.iosStep3 : installCopy.androidStep3}</p>
                </div>
              )}
            </section>
          )}

          {/* F. About Lamsat Oumi */}
          <Link
            to="/about"
            onClick={onClose}
            className="w-full min-h-[48px] flex items-center justify-between gap-3 px-4 py-3 rounded-[12px] bg-[#FAF4E9]/95 hover:bg-[#EAE0CD] border border-[#B88A3D]/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B88A3D]"
          >
            <span className="flex items-center gap-3 min-w-0">
              <span className="w-8 h-8 rounded-[8px] bg-[#B88A3D]/15 text-[#70452F] inline-flex items-center justify-center shrink-0">
                <Info className="w-4 h-4 text-[#B88A3D]" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-bold text-[#331D12] truncate">
                  {t.settingsMenu.aboutTitle}
                </span>
                <span className="block text-[11px] text-[#70452F]/80 truncate">
                  {t.settingsMenu.aboutSubtitle}
                </span>
              </span>
            </span>
          </Link>
        </div>

        {/* Footer Version Stamp */}
        <div className="relative z-10 px-5 py-2.5 bg-[#FAF4E9]/90 border-t border-[#B88A3D]/25 flex items-center justify-between text-[11px] text-[#70452F]/75">
          <span>{settings.store_name}</span>
          <span className="font-mono tabular-nums">v{settings.app_version}</span>
        </div>
      </div>
    </dialog>
  );
}
