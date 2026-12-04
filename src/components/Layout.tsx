import {
  AlertCircle,
  Check,
  Globe,
  Heart,
  History,
  Home,
  LayoutGrid,
  Menu,
  PackagePlus,
  RefreshCw,
  ShoppingBag,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import type { Language } from '../types';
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
import { SocialLinks } from './SocialLinks';
import { Button, buttonClasses } from './ui/Button';
import { WhatsappIcon } from './WhatsappIcon';
import { ZelligeCorner, ZelligeCorners, ZelligePatternBg } from './ZelligeDecor';

const LANGUAGE_OPTIONS: { code: Language; label: string }[] = [
  { code: 'fr', label: 'Français' },
  { code: 'ar', label: 'العربية' },
  { code: 'en', label: 'English' },
];

export function Layout() {
  const {
    language,
    setLanguage,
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
  const [menuOpen, setMenuOpen] = useState(false);
  const menuPanelRef = useRef<HTMLDivElement | null>(null);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);

  const navItems = [
    { to: '/', label: t.nav.home, icon: Home },
    { to: '/catalog', label: t.nav.catalog, icon: LayoutGrid },
    { to: '/assortment', label: t.nav.assortment, icon: PackagePlus },
    { to: '/favorites', label: t.nav.favorites, icon: Heart },
    { to: '/history', label: t.nav.history, icon: History },
  ];

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.pathname]);

  // Close hamburger menu on outside click or Escape key
  useEffect(() => {
    if (!menuOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };

    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        menuPanelRef.current &&
        !menuPanelRef.current.contains(target) &&
        menuButtonRef.current &&
        !menuButtonRef.current.contains(target)
      ) {
        setMenuOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleMouseDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleMouseDown);
    };
  }, [menuOpen]);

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

  const whatsappContactUrl = buildWhatsappUrl(
    settings.whatsapp_number,
    buildGeneralContactMessage(settings, language)
  );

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
              <AlertCircle className="w-4 h-4 text-[#B88A3D] shrink-0" />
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
              <RefreshCw className="w-3 h-3" />
              <span>
                {language === 'ar' ? 'إعادة المحاولة' : language === 'en' ? 'Retry' : 'Réessayer'}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Sticky Main Header */}
      <header className="sticky top-0 z-40 bg-[#F3E9D8]/75 backdrop-blur-md border-b border-[#B88A3D]/35">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Original Logo + Brand Wordmark */}
          <Link
            to="/"
            className="flex items-center gap-3 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B88A3D] rounded-[8px]"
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

          {/* Zone 2: Desktop Single-Line Navigation */}
          <nav
            aria-label="Navigation principale"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#70452F]"
          >
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `whitespace-nowrap shrink-0 py-1.5 border-b-2 transition-colors duration-150 ${
                    isActive
                      ? 'border-[#B88A3D] text-[#331D12] font-semibold'
                      : 'border-transparent hover:text-[#331D12] hover:border-[#B88A3D]/50'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Zone 3: Install CTA (when supported) + Primary Cart CTA + Hamburger Menu */}
          <div className="flex items-center gap-2 shrink-0 relative">
            <PWAInstallButton variant="header" />

            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsCartOpen(true)}
              className="h-10 px-4"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{t.nav.cart}</span>
              <span className="tabular-nums font-bold">({cartCount})</span>
            </Button>

            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-controls="main-hamburger-panel"
              aria-label="Menu"
              className="h-10 w-10 inline-flex items-center justify-center rounded-[8px] border border-[#B88A3D]/50 bg-[#FAF4E9] text-[#70452F] hover:border-[#70452F] hover:bg-[#EFE4D1] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B88A3D] cursor-pointer"
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            {/* Translucent Warm Ivory Hamburger Navigation Panel */}
            <AnimatePresence>
              {menuOpen && (
                <motion.div
                  id="main-hamburger-panel"
                  ref={menuPanelRef}
                  role="dialog"
                  aria-label="Menu de navigation"
                  initial={{ opacity: 0, y: -8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.98 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute top-12 end-0 w-72 sm:w-80 rounded-[10px] bg-[#F3E9D8]/[0.96] backdrop-blur-md border border-[#B88A3D]/50 shadow-xl overflow-hidden z-50"
                >
                  <ZelligeCorner position="bottom-right" variant="ivory" size="sm" />
                  <nav
                    aria-label="Menu mobile et langue"
                    className="relative z-10 p-2 divide-y divide-[#70452F]/10"
                  >
                    <div className="space-y-1 pb-2">
                      {navItems.map((item) => (
                        <NavLink
                          key={item.to}
                          to={item.to}
                          end={item.to === '/'}
                          onClick={() => setMenuOpen(false)}
                          className={({ isActive }) =>
                            `flex items-center justify-between px-3.5 py-2.5 rounded-[8px] text-sm font-medium transition-colors duration-150 ${
                              isActive
                                ? 'bg-[#70452F] text-[#FAF4E9] font-semibold'
                                : 'text-[#331D12] hover:bg-[#B88A3D]/15 hover:text-[#70452F]'
                            }`
                          }
                        >
                          <span>{item.label}</span>
                        </NavLink>
                      ))}
                      <div className="pt-1">
                        <PWAInstallButton variant="menu" onAction={() => setMenuOpen(false)} />
                      </div>
                    </div>

                    {/* Language Selector Inside Hamburger Menu */}
                    <div className="pt-3 px-2 pb-1.5 space-y-2">
                      <div className="flex items-center gap-2 px-1.5 text-xs font-semibold text-[#70452F]">
                        <Globe className="w-3.5 h-3.5 text-[#B88A3D]" />
                        <span>
                          {language === 'ar'
                            ? 'اللغة'
                            : language === 'en'
                            ? 'Language'
                            : 'Langue'}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Language selector">
                        {LANGUAGE_OPTIONS.map((opt) => {
                          const active = language === opt.code;
                          return (
                            <button
                              key={opt.code}
                              type="button"
                              onClick={() => {
                                setLanguage(opt.code);
                                setMenuOpen(false);
                              }}
                              className={`flex items-center justify-center gap-1 px-2 py-2 rounded-[8px] text-[11px] sm:text-xs font-semibold whitespace-nowrap transition-colors duration-150 cursor-pointer ${
                                active
                                  ? 'bg-[#B88A3D] text-white'
                                  : 'bg-[#FAF4E9]/85 text-[#70452F] hover:bg-[#B88A3D]/20 border border-[#B88A3D]/25'
                              }`}
                            >
                              <span>{opt.label}</span>
                              {active && <Check className="w-3 h-3 shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </nav>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

      {/* Main Content with Subtle Zellige Geometric Canvas */}
      <main className="flex-1 relative overflow-x-clip">
        <ZelligePatternBg variant="ivory" />
        <div key={location.pathname} className="relative page-enter">
          <Outlet />
        </div>
      </main>

      {/* Footer */}
      <footer className="relative overflow-hidden bg-[#563321] text-[#F3E9D8] border-t border-[#B88A3D]/55 mt-12 pb-20 md:pb-0">
        <ZelligePatternBg variant="dark" />
        <ZelligeCorners variant="dark" size="lg" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-5 space-y-4">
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

          <div className="md:col-span-3 space-y-3">
            <h4 className="font-display text-lg font-semibold text-[#E8C885]">
              {t.footer.navigation}
            </h4>
            <ul className="space-y-2 text-sm text-[#E5D5BE]">
              {navItems.map((item) => (
                <li key={item.to}>
                  <Link to={item.to} className="hover:text-white transition-colors">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-4 space-y-4">
            <h4 className="font-display text-lg font-semibold text-[#E8C885]">
              {t.footer.contactTitle}
            </h4>
            <div className="space-y-1.5 text-sm text-[#E5D5BE]">
              <p>{contactAddress}</p>
              {settings.contact_email && <p>{settings.contact_email}</p>}
            </div>

            <div className="pt-2 space-y-2">
              <h5 className="text-xs font-semibold text-[#E8C885]">{t.footer.followUs}</h5>
              <SocialLinks />
            </div>
          </div>
        </div>

        <div className="relative z-10 border-t border-[#B88A3D]/30 py-5 bg-[#46291A]/90">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs text-[#D8C5AB]">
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

      {/* Mobile Bottom Navigation Bar (Matching Marketplace Layout) */}
      <nav
        aria-label={t.footer.navigation}
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#FAF4E9]/96 backdrop-blur-md border-t border-[#B88A3D]/35 shadow-[0_-4px_20px_rgba(51,29,18,0.08)]"
        style={{ paddingBottom: 'max(0.35rem, env(safe-area-inset-bottom, 0px))' }}
      >
        <div className="grid grid-cols-5 items-end px-1 pt-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `min-h-[48px] flex flex-col items-center justify-end gap-0.5 px-1 pb-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B88A3D] rounded-[8px] ${
                    isActive ? 'text-[#70452F] font-bold' : 'text-[#70452F]/70 font-medium'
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
                    <span className="text-[10px] leading-tight truncate max-w-full">
                      {item.label}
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
          className="fixed bottom-20 md:bottom-5 end-4 sm:end-5 z-50 px-4 py-2.5 rounded-[8px] bg-[#70452F] text-[#FAF4E9] text-sm font-medium shadow-lg border border-[#B88A3D]/60"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
