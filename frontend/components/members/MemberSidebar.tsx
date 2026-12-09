'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  User,
  Calendar,
  CreditCard,
  AlertOctagon,
  Users,
  Briefcase,
  FileText,
  ArrowLeft,
  LogOut,
} from 'lucide-react';
import LanguageSwitcher from '@/frontend/components/layout/LanguageSwitcher';
import { Avatar } from '@/frontend/components/common/Avatar';

export interface MemberSidebarProps {
  user: any;
  isOpen: boolean;
  onClose: () => void;
  onLogout: () => void;
}

export const MemberSidebar: React.FC<MemberSidebarProps> = ({
  user,
  isOpen,
  onClose,
  onLogout,
}) => {
  const pathname = usePathname();

  const navItems = [
    { label: 'Dashboard Overview', href: '/member', icon: LayoutDashboard },
    { label: 'Company Profile', href: '/member/profile', icon: User },
    { label: 'Event Registrations', href: '/member/events', icon: Calendar },
    { label: 'Payment History', href: '/member/payments', icon: CreditCard },
    { label: 'Industrial Grievances', href: '/member/grievances', icon: AlertOctagon },
    { label: 'Member Networking (B2B)', href: '/member/networking', icon: Users },
    { label: 'Jobs & Applications', href: '/member/opportunities', icon: Briefcase },
    { label: 'Member Resources', href: '/member/resources', icon: FileText },
  ];

  return (
    <aside
      className={`fixed md:sticky top-0 left-0 z-40 h-screen w-64 bg-navy-900 text-white flex flex-col p-4 shadow-xl overflow-hidden transition-transform duration-200 ${
        isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
      }`}
    >
      <div className="flex-1 min-h-0 overflow-y-auto pr-1">
        {/* Company Identification Banner */}
        <div className="p-3 bg-navy-800 rounded-xl border border-navy-700 mb-6">
          <div className="flex items-center gap-3 mb-2">
            <Avatar src={user?.profileImageUrl} name={user?.name} size="sm" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-lime"></span>
                <span className="font-mono text-[10px] uppercase font-bold text-lime">
                  {user?.membershipNo || 'Active Member'}
                </span>
              </div>
            </div>
          </div>
          <h2 className="font-bold text-sm text-white truncate">
            {user?.companyName || user?.name}
          </h2>
          <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1 text-xs pb-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl font-medium transition-colors ${
                  active
                    ? 'bg-royal-700 text-white font-bold shadow'
                    : 'text-slate-300 hover:bg-navy-800 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0 text-slate-400 group-hover:text-lime" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Bottom Actions */}
      <div className="shrink-0 pt-4 border-t border-navy-800 space-y-2 bg-navy-900">
        <div className="hidden md:block px-1 py-1">
          <LanguageSwitcher selectClassName="w-full text-xs py-1" />
        </div>
        <Link
          href="/"
          className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-slate-400 hover:text-white hover:bg-navy-800 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Public Website
        </Link>
        <button
          onClick={onLogout}
          className="flex items-center gap-2 w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-red-400 hover:bg-red-950/40 hover:text-red-300 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </aside>
  );
};

export default MemberSidebar;
