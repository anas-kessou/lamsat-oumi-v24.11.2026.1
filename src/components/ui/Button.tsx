import React from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'brown' | 'outline' | 'ghost' | 'whatsapp';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[#E32636] hover:bg-[#C41B29] active:bg-[#A81421] text-white border border-transparent shadow-xs',
  secondary:
    'bg-[#B88A3D] hover:bg-[#A07630] active:bg-[#8B6424] text-white border border-transparent shadow-xs',
  brown:
    'bg-[#70452F] hover:bg-[#5B3725] active:bg-[#4A2B1B] text-[#FAF4E9] border border-transparent shadow-xs',
  outline:
    'bg-[#FAF4E9] hover:bg-[#EFE4D1] text-[#70452F] border border-[#B88A3D]/55 hover:border-[#70452F]',
  ghost:
    'bg-transparent hover:bg-[#B88A3D]/12 text-[#70452F]',
  whatsapp:
    'bg-[#25D366] hover:bg-[#1FB858] active:bg-[#199C49] text-white border border-transparent shadow-xs',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-9 px-3.5 text-xs gap-1.5',
  md: 'h-10 px-4.5 text-sm gap-2',
  lg: 'h-12 px-6 text-sm gap-2.5',
};

export function buttonClasses({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className = '',
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
}) {
  return [
    'inline-flex items-center justify-center font-semibold rounded-[8px] transition-colors duration-150',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B88A3D] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F3E9D8]',
    'disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap select-none cursor-pointer',
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    fullWidth ? 'w-full' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');
}

export function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className = '',
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClasses({ variant, size, fullWidth, className })}
      {...rest}
    >
      {children}
    </button>
  );
}
