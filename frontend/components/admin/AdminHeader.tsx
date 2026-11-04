'use client';

import React from 'react';
import { ShieldCheck, Menu, X } from 'lucide-react';

export interface AdminHeaderProps {
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
}

export const AdminHeader: React.FC<AdminHeaderProps> = ({
  sidebarOpen,
  onToggleSidebar,
}) => {
  return (
    <div className="md:hidden bg-navy-900 text-white p-4 flex justify-between items-center sticky top-0 z-30 shadow-md">
      <div className="flex items-center gap-2">
        <ShieldCheck className="w-6 h-6 text-lime" />
        <span className="font-black text-sm">HIA Admin Console</span>
      </div>
      <button
        onClick={onToggleSidebar}
        className="p-1.5 rounded-lg bg-navy-800 text-slate-200 hover:text-white"
        aria-label="Toggle Admin Navigation"
      >
        {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </button>
    </div>
  );
};

export default AdminHeader;
