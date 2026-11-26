import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export function ReturnHomeLink({ className = '' }: { className?: string }) {
  const { t } = useApp();

  return (
    <Link
      to="/"
      className={`inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#70452F] hover:text-[#B88A3D] transition-colors ${className}`}
    >
      <ArrowLeft className="w-4 h-4 rtl:rotate-180 shrink-0" />
      <span>{t.nav.returnHome}</span>
    </Link>
  );
}
