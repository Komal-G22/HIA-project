import React from 'react';
import { Building2, Users, Briefcase, Award } from 'lucide-react';

export interface StatsCounterProps {
  memberCount?: number;
  totalAcres?: string;
  totalInvestment?: string;
  workforceCount?: string;
}

export const StatsCounter: React.FC<StatsCounterProps> = ({
  memberCount = 450,
  totalAcres = '2,800+',
  totalInvestment = '₹12,500+ Cr',
  workforceCount = '45,000+',
}) => {
  const stats = [
    {
      label: 'Enrolled Member Industries',
      value: `${memberCount}+`,
      icon: Building2,
      subtext: 'Across manufacturing & engineering',
    },
    {
      label: 'Industrial Land Area',
      value: totalAcres,
      icon: Award,
      subtext: 'KIADB Harohalli Phases 1, 2 & 3',
    },
    {
      label: 'Capital Investment',
      value: totalInvestment,
      icon: Briefcase,
      subtext: 'Catalyzed industrial ecosystem',
    },
    {
      label: 'Direct Skilled Employment',
      value: workforceCount,
      icon: Users,
      subtext: 'Engineers, technicians & staff',
    },
  ];

  return (
    <div className="bg-white py-12 border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {stats.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div key={idx} className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-blue-50 text-royal-700 flex items-center justify-center shrink-0">
                  <Icon className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-2xl sm:text-3xl font-black text-navy-900 tracking-tight">
                    {item.value}
                  </h4>
                  <p className="text-sm font-bold text-slate-800 mt-0.5">{item.label}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{item.subtext}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default StatsCounter;
