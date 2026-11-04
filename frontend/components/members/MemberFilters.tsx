import React from 'react';
import { Search } from 'lucide-react';

export interface MemberFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  sector: string;
  onSectorChange: (value: string) => void;
  sectors: string[];
}

export const MemberFilters: React.FC<MemberFiltersProps> = ({
  search,
  onSearchChange,
  sector,
  onSectorChange,
  sectors,
}) => {
  return (
    <div className="bg-white p-4 sm:p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-4 items-center justify-between">
      <div className="relative w-full sm:w-80">
        <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          placeholder="Search by company name or products..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-royal-600 focus:border-royal-600 bg-white"
        />
      </div>

      <div className="w-full sm:w-auto flex items-center gap-2">
        <label className="text-xs font-semibold text-slate-600 shrink-0">
          Filter Sector:
        </label>
        <select
          value={sector}
          onChange={(e) => onSectorChange(e.target.value)}
          className="w-full sm:w-auto px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-royal-600 bg-white text-slate-800"
        >
          <option value="ALL">All Industrial Sectors</option>
          {sectors.map((s, idx) => (
            <option key={idx} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
};

export default MemberFilters;
