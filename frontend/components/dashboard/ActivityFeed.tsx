import React from 'react';
import { Clock } from 'lucide-react';
import { cn, formatDate } from '@/lib/shared/utils';

export interface ActivityItem {
  id: string;
  title: string;
  description?: string;
  timestamp: string | Date;
  type?: 'event' | 'grievance' | 'payment' | 'application' | 'info';
}

export interface ActivityFeedProps {
  title?: string;
  items: ActivityItem[];
  emptyMessage?: string;
  className?: string;
}

export const ActivityFeed: React.FC<ActivityFeedProps> = ({
  title = 'Recent Activity',
  items,
  emptyMessage = 'No recent activity records.',
  className,
}) => {
  const typeColors = {
    event: 'bg-blue-500',
    grievance: 'bg-amber-500',
    payment: 'bg-emerald-500',
    application: 'bg-purple-500',
    info: 'bg-slate-400',
  };

  return (
    <div className={cn('bg-white rounded-xl border border-slate-200 p-6 shadow-sm', className)}>
      <h3 className="text-lg font-bold text-navy-900 mb-4">{title}</h3>

      {items.length === 0 ? (
        <p className="text-sm text-slate-500 py-6 text-center">{emptyMessage}</p>
      ) : (
        <div className="relative pl-6 space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
          {items.map((item) => (
            <div key={item.id} className="relative group">
              <span
                className={cn(
                  'absolute -left-6 top-1.5 w-2.5 h-2.5 rounded-full ring-4 ring-white',
                  typeColors[item.type || 'info']
                )}
              />
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                <h5 className="text-sm font-semibold text-navy-900">{item.title}</h5>
                <span className="flex items-center gap-1 text-xs text-slate-400">
                  <Clock className="w-3 h-3" />
                  {formatDate(item.timestamp)}
                </span>
              </div>
              {item.description && (
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{item.description}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ActivityFeed;
