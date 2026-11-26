import { useApp } from '../context/AppContext';
import {
  buildGeneralContactMessage,
  buildWhatsappUrl,
  isSafeExternalUrl,
  isValidWhatsappNumber,
} from '../utils/whatsapp';
import { WhatsappIcon } from './WhatsappIcon';

interface SocialLinksProps {
  showLabels?: boolean;
  includeWhatsapp?: boolean;
}

export function SocialLinks({
  showLabels = false,
  includeWhatsapp = false,
}: SocialLinksProps) {
  const { settings, language } = useApp();

  const whatsappUrl = isValidWhatsappNumber(settings.whatsapp_number)
    ? buildWhatsappUrl(
        settings.whatsapp_number,
        buildGeneralContactMessage(settings, language)
      )
    : '';

  const platforms = [
    ...(includeWhatsapp && whatsappUrl
      ? [
          {
            name: 'WhatsApp',
            url: whatsappUrl,
            classes: 'bg-[#25D366] hover:bg-[#1FB858] text-white',
            icon: <WhatsappIcon className="w-4 h-4 text-white shrink-0" />,
          },
        ]
      : []),
    {
      name: 'Instagram',
      url: settings.instagram_url,
      classes:
        'bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] hover:opacity-90 text-white',
      icon: (
        <svg
          className="w-4 h-4 text-white shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
          <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
        </svg>
      ),
    },
    {
      name: 'Facebook',
      url: settings.facebook_url,
      classes: 'bg-[#1877F2] hover:bg-[#1465CE] text-white',
      icon: (
        <svg
          className="w-4 h-4 text-white shrink-0"
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
        </svg>
      ),
    },
    {
      name: 'TikTok',
      url: settings.tiktok_url,
      classes: 'bg-[#0A0A0A] hover:bg-[#1F1F1F] text-white border border-white/15',
      icon: (
        <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"
            fill="#25F4EE"
            transform="translate(-0.7, -0.5)"
          />
          <path
            d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"
            fill="#FE2C55"
            transform="translate(0.7, 0.5)"
          />
          <path
            d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"
            fill="#FFFFFF"
          />
        </svg>
      ),
    },
  ].filter((item) => isSafeExternalUrl(item.url));

  if (platforms.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      {platforms.map((item) => (
        <a
          key={item.name}
          href={item.url.trim()}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={item.name}
          className={`inline-flex items-center justify-center gap-2 h-10 ${
            showLabels ? 'px-4' : 'w-10'
          } rounded-[8px] text-xs font-semibold transition-all duration-150 shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B88A3D] ${item.classes}`}
        >
          {item.icon}
          {showLabels && <span>{item.name}</span>}
        </a>
      ))}
    </div>
  );
}
