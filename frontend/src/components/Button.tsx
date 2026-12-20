import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  children: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}: ButtonProps) {
  const baseStyles =
    'inline-flex items-center justify-center font-semibold rounded-workspace border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-workspace-focus disabled:opacity-50 disabled:cursor-not-allowed';

  const variants = {
    primary: 'border-transparent bg-workspace-action hover:bg-workspace-action-hover text-workspace-action-ink',
    secondary:
      'bg-bambu-dark-secondary border-workspace-line hover:bg-bambu-dark-tertiary text-white',
    danger: 'border-transparent bg-red-700 hover:bg-red-800 text-[#fff] focus-visible:outline-red-500',
    ghost:
      'border-transparent bg-transparent hover:bg-bambu-dark-tertiary text-bambu-gray-light hover:text-white',
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-sm gap-1.5 min-h-[44px] md:min-h-8',
    md: 'px-3.5 py-2 text-sm gap-2 min-h-[44px] md:min-h-9',
    lg: 'px-6 py-3 text-base gap-2 min-h-[48px] md:min-h-0',
  };

  return (
    <button
      className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
