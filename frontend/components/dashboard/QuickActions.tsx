import React from 'react';
import Link from 'next/link';
import { LucideIcon, ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/shared/utils';

export interface QuickActionItem {
  label: string;
  description?: string;
  href: string;
  icon: LucideIcon;
  badge?: string;
}

export interface QuickActionsProps {
  title?: string;
  actions: QuickActionItem[];
  className?: string;
}

export const QuickActions: React.FC<QuickActionsProps> = ({
  title = 'Quick Actions',
  actions,
  className,
}) => {
  return (
    <div className={cn('bg-white rounded-xl border border-slate-200 p-6 shadow-sm', className)}>
      <h3 className="text-lg font-bold text-navy-900 mb-4">{title}</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {actions.map((action, idx) => {
          const Icon = action.icon;
          return (
            <Link
              key={idx}
              href={action.href}
              className="p-4 rounded-xl border border-slate-200 hover:border-royal-500 hover:bg-slate-50 transition-all flex items-start justify-between group"
            >
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-navy-50 text-navy-900 flex items-center justify-center shrink-0 group-hover:bg-royal-600 group-hover:text-white transition-colors">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-navy-900 group-hover:text-royal-700 transition-colors">
                    {action.label}
                  </h4>
                  {action.description && (
                    <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{action.description}</p>
                  )}
                </div>
              </div>
              <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-royal-600 transition-colors shrink-0" />
            </Link>
          );
        })}
      </div>
    </div>
  );
};

export default QuickActions;
