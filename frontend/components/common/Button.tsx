import React from 'react';
import { cn } from '@/lib/shared/utils';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'accent' | 'outline' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      isLoading = false,
      disabled,
      children,
      ...props
    },
    ref
  ) => {
    const variantStyles = {
      primary:
        'bg-navy-900 text-white hover:bg-navy-800 focus:ring-navy-700 shadow-sm disabled:bg-slate-300',
      secondary:
        'bg-royal-700 text-white hover:bg-royal-800 focus:ring-royal-500 shadow-sm disabled:bg-slate-300',
      accent:
        'bg-lime text-navy-900 font-bold hover:bg-lime-light focus:ring-lime-dark shadow-sm disabled:opacity-50',
      outline:
        'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 focus:ring-slate-300',
      danger:
        'bg-rose-600 text-white hover:bg-rose-700 focus:ring-rose-500 shadow-sm disabled:bg-slate-300',
      ghost:
        'text-slate-700 hover:bg-slate-100 hover:text-navy-900 focus:ring-slate-200',
    };

    const sizeStyles = {
      sm: 'h-8 px-3 text-xs rounded-md',
      md: 'h-10 px-4 text-sm rounded-lg',
      lg: 'h-12 px-6 text-base rounded-lg font-semibold',
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(
          'inline-flex items-center justify-center font-medium transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:cursor-not-allowed select-none',
          variantStyles[variant],
          sizeStyles[size],
          className
        )}
        {...props}
      >
        {isLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';
export default Button;
