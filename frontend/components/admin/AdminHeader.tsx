'use client';

import React, { useEffect, useState } from 'react';
import { ShieldCheck, Menu, X } from 'lucide-react';
import LanguageSwitcher from '@/frontend/components/layout/LanguageSwitcher';
import { Avatar } from '@/frontend/components/common/Avatar';

export interface AdminHeaderProps {
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
}

export const AdminHeader: React.FC<AdminHeaderProps> = ({
  sidebarOpen,
  onToggleSidebar,
}) => {
  const [profile, setProfile] = useState<any>(null);
  useEffect(() => {
    fetch('/api/profile')
      .then((res) => res.json())
      .then((data) => setProfile(data.profile || null))
      .catch(() => {});
  }, []);
  return (
    <div className="md:hidden bg-navy-900 text-white p-4 flex justify-between items-center sticky top-0 z-30 shadow-md">
      <div className="flex items-center gap-2">
        <Avatar src={profile?.profileImageUrl} name={profile?.name} size="sm" className="border-lime/70" />
        <ShieldCheck className="w-6 h-6 text-lime shrink-0" />
        <span className="font-black text-sm truncate">HIA Admin Console</span>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <LanguageSwitcher selectClassName="py-1 text-xs" />
        <button
          onClick={onToggleSidebar}
          className="p-1.5 rounded-lg bg-navy-800 text-slate-200 hover:text-white"
          aria-label="Toggle Admin Navigation"
        >
          {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>
    </div>
  );
};

export default AdminHeader;
