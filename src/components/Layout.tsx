import { AlertCircle, Mail, RefreshCw, Settings, ShoppingBag } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { PRIMARY_NAV_ITEMS } from '../config/navigation';
import { useApp } from '../context/AppContext';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { buildMailtoHref } from '../utils/security';
import {
  buildGeneralContactMessage,
  buildWhatsappUrl,
  getLocalizedStoreName,
} from '../utils/whatsapp';
import { CartDrawer } from './CartDrawer';
import { OfflineBanner } from './OfflineBanner';
import { PWAInstallButton } from './PWAInstallButton';
import { SafeImage } from './SafeImage';
import { SeoHead } from './SeoHead';
import { SettingsPanel } from './SettingsPanel';
import { SocialLinks } from './SocialLinks';
import { Button, buttonClasses } from './ui/Button';
import { WhatsappIcon } from './WhatsappIcon';
import { ZelligeCorners, ZelligePatternBg } from './ZelligeDecor';

export function Layout() {
  const {
    language,
    t,
    settings,
    cartCount,
    setIsCartOpen,
    toastMessage,
    catalogError,
    refreshCatalog,
  } = useApp();
  const isOnline = useOnlineStatus();
  const location = useLocation();
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.pathname]);

  const businessDesc =
    language === 'ar'
      ? settings.business_description_ar
      : language === 'en'
      ? settings.business_description_en
      : settings.business_description_fr;

  const contactAddress =
    language === 'ar'
      ? settings.contact_address_ar
      : language === 'en'
      ? settings.contact_address_en
      : settings.contact_address_fr;

  const deliveryInfo =
    language === 'ar'
      ? settings.delivery_info_ar
      : language === 'en'
      ? settings.delivery_info_en
      : settings.delivery_info_fr;

  const whatsappContactUrl = buildWhatsappUrl(
    settings.whatsapp_number,
    buildGeneralContactMessage(settings, language)
  );

  const mailtoHref = buildMailtoHref(settings.contact_email);
  const cleanEmail = mailtoHref ? settings.contact_email.trim() : '';
  const storeName = getLocalizedStoreName(settings.store_name, language);

  return (
    <div className="min-h-screen flex flex-col bg-[#F3E9D8] text-[#331D12]">
      <SeoHead />
      <OfflineBanner />

      {isOnline && catalogError && (
        <div
          role="status"
          className="bg-[#FAF4E9] border-b border-[#B88A3D]/40 px-4 py-2 text-xs text-[#70452F]"
        >
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-[#B88A3D] shrink-0" aria-hidden="true" />
              <span>
                {language === 'ar'
                  ? 'تعذر تحديث القائمة المباشرة حالياً. يمكنك إعادة المحاولة.'
                  : language === 'en'
                  ? 'Could not refresh the live catalog right now. Please try again.'
                  : 'Impossible d’actualiser le catalogue en direct pour le moment.'}
              </span>
            </span>
            <button
              type="button"
              onClick={() => void refreshCatalog()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] border border-[#B88A3D]/50 bg-[#F3E9D8] hover:bg-[#E7DAC3] font-semibold text-[#331D12] cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" aria-hidden="true" />
              <span>
                {language === 'ar' ? 'إعادة المحاولة' : language === 'en' ? 'Retry' : 'Réessayer'}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Sticky Main Header */}
      <header className="sticky top-0 z-40 bg-[#F3E9D8]/85 backdrop-blur-md border-b border-[#B88A3D]/35">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-6">
          {/* Zone 1: Logo + Brand Wordmark */}
          <Link
            to="/"
            className="flex items-center gap-2.5 sm:gap-3 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B88A3D] rounded-[8px]"
          >
            <SafeImage
              src={settings.logo_url}
              alt={storeName}
              eager
              width={40}
              height={40}
              className="w-10 h-10 rounded-full object-cover border border-[#B88A3D] shrink-0"
            />
            <span className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#70452F] whitespace-nowrap shrink-0">
              {storeName}
            </span>
          </Link>

          {/* Zone 2: Desktop Single-Line Navigation (Desktop >= 1024px) */}
          <nav
            aria-label={t.footer.navigation}
            className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#70452F]"
          >
            {PRIMARY_NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.exact}
                className={({ isActive }) =>
                  `whitespace-nowrap shrink-0 py-1.5 border-b-2 transition-colors duration-150 ${
                    isActive
                      ? 'border-[#B88A3D] text-[#331D12] font-semibold'
                      : 'border-transparent hover:text-[#331D12] hover:border-[#B88A3D]/50'
                  }`
                }
              >
                {t.nav[item.key]}
              </NavLink>
            ))}
          </nav>

          {/* Zone 3: Cart CTA + Settings Button */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden lg:block">
              <PWAInstallButton variant="header" />
            </div>

            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsCartOpen(true)}
              className="h-10 px-3.5 sm:px-4"
            >
              <ShoppingBag className="w-4 h-4" aria-hidden="true" />
              <span>{t.nav.cart}</span>
              <span className="tabular-nums font-bold">({cartCount})</span>
            </Button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-expanded={settingsOpen}
              aria-label={t.settingsMenu.openLabel}
              title={t.settingsMenu.openLabel}
              className="h-10 w-10 inline-flex items-center justify-center rounded-[10px] border border-[#B88A3D]/50 bg-[#FAF4E9] text-[#70452F] hover:border-[#70452F] hover:bg-[#EFE4D1] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B88A3D] cursor-pointer touch-manipulation"
            >
              <Settings className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content (includes mobile/tablet bottom clearance so fixed bottom bar never hides content) */}
      <main className="flex-1 relative overflow-x-clip pb-24 lg:pb-0">
        <ZelligePatternBg variant="ivory" />
        <div key={location.pathname} className="relative page-enter">
          <Outlet />
        </div>
      </main>

      {/* Desktop-Only Footer (Hidden on Mobile & Tablet < 1024px; zero primary nav duplication) */}
      <footer className="hidden lg:block relative overflow-hidden bg-[#563321] text-[#F3E9D8] border-t border-[#B88A3D]/55 mt-14">
        <ZelligePatternBg variant="dark" />
        <ZelligeCorners variant="dark" size="lg" />
        <div className="relative z-10 max-w-7xl mx-auto px-6 py-12 grid grid-cols-12 gap-10">
          <div className="col-span-5 space-y-4">
            <div className="flex items-center gap-3">
              <SafeImage
                src={settings.logo_url}
                alt={storeName}
                width={48}
                height={48}
                className="w-12 h-12 rounded-full object-cover border border-[#B88A3D]"
              />
              <h3 className="font-display text-2xl font-bold text-[#FAF4E9]">
                {storeName}
              </h3>
            </div>
            <p className="text-sm text-[#E5D5BE] leading-relaxed max-w-md">{businessDesc}</p>
            <div className="pt-2 flex flex-wrap items-center gap-2.5">
              {whatsappContactUrl && (
                <a
                  href={whatsappContactUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonClasses({ variant: 'whatsapp', size: 'md' })}
                >
                  <WhatsappIcon className="w-4 h-4 text-white" />
                  <span>{t.footer.whatsappDirect}</span>
                </a>
              )}
              <PWAInstallButton variant="footer" />
            </div>
          </div>

          <div className="col-span-3 space-y-3">
            <h4 className="font-display text-lg font-semibold text-[#E8C885]">
              {t.about.pageTitle}
            </h4>
            {deliveryInfo && (
              <p className="text-sm text-[#E5D5BE] leading-relaxed">{deliveryInfo}</p>
            )}
            <div className="pt-1">
              <Link
                to="/about"
                className="inline-flex items-center text-sm font-semibold text-[#E8C885] hover:text-white underline underline-offset-4 transition-colors"
              >
                {t.footer.aboutLink}
              </Link>
            </div>
          </div>

          <div className="col-span-4 space-y-4">
            <h4 className="font-display text-lg font-semibold text-[#E8C885]">
              {t.footer.contactTitle}
            </h4>
            <div className="space-y-2 text-sm text-[#E5D5BE]">
              {contactAddress && <p>{contactAddress}</p>}
              {mailtoHref && (
                <p>
                  <a
                    href={mailtoHref}
                    dir="ltr"
                    className="inline-flex items-center gap-2 text-[#FAF4E9] hover:text-[#E8C885] transition-colors"
                  >
                    <Mail className="w-4 h-4 text-[#E8C885] shrink-0" aria-hidden="true" />
                    <span>{cleanEmail}</span>
                  </a>
                </p>
              )}
            </div>

            <div className="pt-2 space-y-2">
              <h5 className="text-xs font-semibold text-[#E8C885]">{t.footer.followUs}</h5>
              <SocialLinks />
            </div>
          </div>
        </div>

        <div className="relative z-10 border-t border-[#B88A3D]/30 py-5 bg-[#46291A]/90">
          <div className="max-w-7xl mx-auto px-6 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs text-[#D8C5AB]">
            <span>
              © {new Date().getFullYear()} {storeName} · {t.footer.rights}
            </span>
            <span aria-hidden="true" className="text-[#B88A3D]/70">·</span>
            <span className="font-mono tabular-nums text-[#E8C885]">
              v{settings.app_version}
            </span>
          </div>
        </div>
      </footer>

      <CartDrawer />

      <SettingsPanel isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />

      {/* Mobile & Tablet Fixed Bottom Navigation Bar (< 1024px) */}
      <nav
        aria-label={t.footer.navigation}
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#FAF4E9]/96 backdrop-blur-md border-t border-[#B88A3D]/35 shadow-[0_-4px_20px_rgba(51,29,18,0.08)]"
        style={{ paddingBottom: 'max(0.35rem, env(safe-area-inset-bottom, 0px))' }}
      >
        <div className="max-w-2xl mx-auto grid grid-cols-5 items-end px-1 pt-1">
          {PRIMARY_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.exact}
                className={({ isActive }) =>
                  `min-h-[48px] flex flex-col items-center justify-end gap-0.5 px-1 pb-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B88A3D] rounded-[8px] ${
                    isActive ? 'text-[#70452F] font-bold' : 'text-[#70452F]/75 font-medium'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={`inline-flex items-center justify-center transition-all duration-200 ${
                        isActive
                          ? 'w-10 h-10 -mt-4 rounded-full bg-[#B88A3D] text-white shadow-md ring-4 ring-[#FAF4E9]'
                          : 'w-6 h-6'
                      }`}
                    >
                      <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
                    </span>
                    <span className="text-[10px] sm:text-[11px] leading-tight truncate max-w-full">
                      {t.nav[item.key]}
                    </span>
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>

      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-5 end-4 sm:end-5 z-50 px-4 py-2.5 rounded-[8px] bg-[#70452F] text-[#FAF4E9] text-sm font-medium shadow-lg border border-[#B88A3D]/60"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
