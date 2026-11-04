import React from 'react';
import { cn } from '@/lib/shared/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'outline';
  size?: 'sm' | 'md' | 'lg';
}

export const Badge: React.FC<BadgeProps> = ({
  className,
  variant = 'default',
  size = 'md',
  children,
  ...props
}) => {
  const variantStyles = {
    default: 'bg-navy-900 text-white',
    success: 'bg-lime/20 text-lime-dark border border-lime/30',
    warning: 'bg-amber-100 text-amber-800 border border-amber-300',
    danger: 'bg-rose-100 text-rose-700 border border-rose-300',
    info: 'bg-blue-100 text-royal-700 border border-blue-200',
    outline: 'border border-slate-300 text-slate-700 bg-white',
  };

  const sizeStyles = {
    sm: 'text-xs px-2 py-0.5 rounded',
    md: 'text-xs px-2.5 py-1 rounded-md font-medium',
    lg: 'text-sm px-3 py-1.5 rounded-md font-medium',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 font-medium transition-colors',
        variantStyles[variant],
        sizeStyles[size],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
};

export default Badge;
