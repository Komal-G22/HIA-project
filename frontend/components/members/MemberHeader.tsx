'use client';

import React, { useEffect, useState } from 'react';
import { Building2, Menu, X } from 'lucide-react';
import LanguageSwitcher from '@/frontend/components/layout/LanguageSwitcher';
import { Avatar } from '@/frontend/components/common/Avatar';

export interface MemberHeaderProps {
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
}

export const MemberHeader: React.FC<MemberHeaderProps> = ({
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
        <Building2 className="w-6 h-6 text-lime shrink-0" />
        <span className="font-black text-sm truncate">HIA Member Portal</span>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <Avatar src={profile?.profileImageUrl} name={profile?.name} size="sm" className="border-lime/70" />
        <LanguageSwitcher selectClassName="py-1 text-xs" />
        <button
          onClick={onToggleSidebar}
          className="p-1.5 rounded-lg bg-navy-800 text-slate-200 hover:text-white"
          aria-label="Toggle Navigation"
        >
          {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>
    </div>
  );
};

export default MemberHeader;
