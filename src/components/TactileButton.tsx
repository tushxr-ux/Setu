import React, { type ComponentPropsWithoutRef } from 'react';

type TactileSize = 'sm' | 'md' | 'lg';
type TactileVariant = 'primary' | 'secondary';

interface TactileButtonProps extends ComponentPropsWithoutRef<'button'> {
  size?: TactileSize;
  variant?: TactileVariant;
}

const SIZE_CLASSES: Record<TactileSize, string> = {
  sm: 'h-9 px-3.5 text-xs',
  md: 'h-10 px-4 text-sm',
  lg: 'h-11 px-5 text-sm',
};

const VARIANT_CLASSES: Record<TactileVariant, string> = {
  primary:
    'border-blue-800 bg-blue-700 text-white shadow-[0_3px_0_0_#1e3a8a] hover:bg-blue-600 active:translate-y-[2px] active:shadow-[0_1px_0_0_#1e3a8a]',
  secondary:
    'border-slate-300 bg-white text-slate-800 shadow-[0_3px_0_0_#cbd5e1] hover:bg-slate-50 active:translate-y-[2px] active:shadow-[0_1px_0_0_#cbd5e1]',
};

export const TactileButton: React.FC<TactileButtonProps> = ({
  children,
  className,
  size = 'md',
  type = 'button',
  variant = 'primary',
  ...props
}) => {
  return (
    <button
      {...props}
      type={type}
      className={[
        'inline-flex cursor-pointer select-none items-center justify-center gap-2 rounded-xl border font-bold outline-none transition-[transform,box-shadow,background-color] duration-100 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 disabled:active:translate-y-0',
        SIZE_CLASSES[size],
        VARIANT_CLASSES[variant],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </button>
  );
};
