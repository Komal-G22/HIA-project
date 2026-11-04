import React from 'react';
import { LucideIcon, TrendingUp, TrendingDown } from 'lucide-react';
import { cn } from '@/lib/shared/utils';

export interface StatCardProps {
  label: string;
  value: string | number;
  change?: string;
  trend?: 'up' | 'down' | 'neutral';
  icon: LucideIcon;
  iconBg?: string;
  iconColor?: string;
  className?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  change,
  trend = 'neutral',
  icon: Icon,
  iconBg = 'bg-blue-50',
  iconColor = 'text-royal-700',
  className,
}) => {
  return (
    <div
      className={cn(
        'bg-white rounded-xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-shadow',
        className
      )}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
            {label}
          </p>
          <h4 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
            {value}
          </h4>
        </div>
        <div className={cn('w-12 h-12 rounded-xl flex items-center justify-center shrink-0', iconBg)}>
          <Icon className={cn('w-6 h-6', iconColor)} />
        </div>
      </div>

      {change && (
        <div className="mt-4 flex items-center gap-1.5 text-xs font-medium">
          {trend === 'up' && <TrendingUp className="w-4 h-4 text-emerald-600" />}
          {trend === 'down' && <TrendingDown className="w-4 h-4 text-rose-600" />}
          <span
            className={cn(
              trend === 'up' && 'text-emerald-600',
              trend === 'down' && 'text-rose-600',
              trend === 'neutral' && 'text-slate-500'
            )}
          >
            {change}
          </span>
        </div>
      )}
    </div>
  );
};

export default StatCard;
