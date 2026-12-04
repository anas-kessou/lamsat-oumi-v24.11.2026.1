import { Mail, MapPin, MessageCircle, PackagePlus, ShoppingBag, Truck, UtensilsCrossed } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ReturnHomeLink } from '../components/ReturnHomeLink';
import { SafeImage } from '../components/SafeImage';
import { SocialLinks } from '../components/SocialLinks';
import { buttonClasses } from '../components/ui/Button';
import { ZelligeCorners, ZelligeDivider } from '../components/ZelligeDecor';
import { useApp } from '../context/AppContext';
import { buildMailtoHref } from '../utils/security';
import {
  buildWhatsappSupportMessage,
  buildWhatsappUrl,
  getLocalizedStoreName,
  isSafeExternalUrl,
  isValidWhatsappNumber,
} from '../utils/whatsapp';

export function AboutPage() {
  const { language, settings, t } = useApp();

  const storeName = getLocalizedStoreName(settings.store_name, language);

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

  const businessDesc =
    language === 'ar'
      ? settings.business_description_ar
      : language === 'en'
      ? settings.business_description_en
      : settings.business_description_fr;

  const mailtoHref = buildMailtoHref(settings.contact_email);
  const cleanEmail = mailtoHref ? settings.contact_email.trim() : '';

  const whatsappSupportUrl = isValidWhatsappNumber(settings.whatsapp_number)
    ? buildWhatsappUrl(
        settings.whatsapp_number,
        buildWhatsappSupportMessage(settings, language)
      )
    : '';

  const hasSocialLinks = [
    settings.instagram_url,
    settings.facebook_url,
    settings.tiktok_url,
  ].some((url) => isSafeExternalUrl(url || ''));

  const offerings = [
    {
      icon: UtensilsCrossed,
      title: t.about.offering1Title,
      body: t.about.offering1Body,
    },
    {
      icon: PackagePlus,
      title: t.about.offering2Title,
      body: t.about.offering2Body,
    },
    {
      icon: MessageCircle,
      title: t.about.offering3Title,
      body: t.about.offering3Body,
    },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-7">
      <ReturnHomeLink />

      {/* Brand Identity Card */}
      <section className="relative overflow-hidden bg-[#FAF4E9] border border-[#B88A3D]/40 rounded-[16px] p-6 sm:p-8 shadow-sm">
        <ZelligeCorners variant="ivory" size="md" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center gap-5">
          <SafeImage
            src={settings.logo_url}
            alt={storeName}
            eager
            width={80}
            height={80}
            className="w-20 h-20 rounded-full object-cover border-2 border-[#B88A3D] shadow-xs shrink-0"
          />
          <div className="space-y-1.5">
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#70452F] leading-tight">
              {t.about.pageTitle}
            </h1>
            <p className="text-sm sm:text-base text-[#331D12]/90 leading-relaxed">
              {t.about.pageSubtitle}
            </p>
          </div>
        </div>

        <ZelligeDivider className="my-5" />

        <div className="relative z-10 space-y-2.5">
          <h2 className="font-display text-2xl font-bold text-[#70452F]">
            {t.about.storyTitle}
          </h2>
          <p className="text-sm sm:text-base text-[#331D12] leading-relaxed">
            {businessDesc || t.about.storyBody}
          </p>
          {businessDesc && (
            <p className="text-sm text-[#70452F] leading-relaxed">{t.about.storyBody}</p>
          )}
        </div>
      </section>

      {/* Core Offerings & Ordering Experience */}
      <section aria-label={t.about.offeringsTitle} className="space-y-4">
        <h2 className="font-display text-2xl font-bold text-[#70452F]">
          {t.about.offeringsTitle}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {offerings.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="bg-[#FAF4E9] border border-[#B88A3D]/35 rounded-[12px] p-5 space-y-2.5 shadow-xs"
              >
                <span className="w-10 h-10 rounded-[10px] bg-[#70452F] text-[#E8C885] inline-flex items-center justify-center">
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </span>
                <h3 className="font-display text-xl font-bold text-[#331D12] leading-snug">
                  {item.title}
                </h3>
                <p className="text-xs sm:text-sm text-[#70452F] leading-relaxed">{item.body}</p>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-3 pt-1">
          <Link to="/assortment" className={buttonClasses({ variant: 'primary', size: 'md' })}>
            <PackagePlus className="w-4 h-4" aria-hidden="true" />
            <span>{t.about.buildAssortmentCta}</span>
          </Link>
          <Link to="/catalog" className={buttonClasses({ variant: 'outline', size: 'md' })}>
            <ShoppingBag className="w-4 h-4" aria-hidden="true" />
            <span>{t.about.browseCatalogCta}</span>
          </Link>
        </div>
      </section>

      {/* Contact & Support */}
      <section className="bg-[#FAF4E9] border border-[#B88A3D]/40 rounded-[16px] p-6 space-y-4 shadow-xs">
        <h2 className="font-display text-2xl font-bold text-[#70452F]">
          {t.about.contactTitle}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          {contactAddress && (
            <div className="flex items-start gap-3 p-3.5 rounded-[10px] bg-[#F3E9D8] border border-[#B88A3D]/25">
              <MapPin className="w-4 h-4 text-[#B88A3D] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-xs font-bold text-[#70452F]">{t.about.addressLabel}</p>
                <p className="text-[#331D12] mt-0.5">{contactAddress}</p>
              </div>
            </div>
          )}

          {deliveryInfo && (
            <div className="flex items-start gap-3 p-3.5 rounded-[10px] bg-[#F3E9D8] border border-[#B88A3D]/25">
              <Truck className="w-4 h-4 text-[#B88A3D] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-xs font-bold text-[#70452F]">{t.about.deliveryLabel}</p>
                <p className="text-[#331D12] mt-0.5">{deliveryInfo}</p>
              </div>
            </div>
          )}

          {mailtoHref && (
            <a
              href={mailtoHref}
              className="flex items-start gap-3 p-3.5 rounded-[10px] bg-[#F3E9D8] hover:bg-[#EAE0CD] border border-[#B88A3D]/25 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B88A3D]"
            >
              <Mail className="w-4 h-4 text-[#B88A3D] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#70452F]">{t.about.emailLabel}</p>
                <p className="text-[#331D12] font-semibold mt-0.5 truncate" dir="ltr">
                  {cleanEmail}
                </p>
              </div>
            </a>
          )}
        </div>

        {(whatsappSupportUrl || hasSocialLinks) && (
          <div className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t border-[#B88A3D]/25">
            {whatsappSupportUrl && (
              <a
                href={whatsappSupportUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClasses({ variant: 'whatsapp', size: 'md' })}
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>{t.about.whatsappSupportBtn}</span>
              </a>
            )}
            {hasSocialLinks && <SocialLinks showLabels />}
          </div>
        )}
      </section>
    </div>
  );
}
