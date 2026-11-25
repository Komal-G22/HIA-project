'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ShieldCheck,
  LayoutDashboard,
  FileCheck,
  Building2,
  Calendar,
  AlertOctagon,
  Mail,
  Sliders,
  ArrowLeft,
  LogOut,
  Megaphone,
} from 'lucide-react';
import LanguageSwitcher from '@/frontend/components/layout/LanguageSwitcher';

export interface AdminSidebarProps {
  adminUser: any;
  isOpen: boolean;
  onClose: () => void;
  onLogout: () => void;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  adminUser,
  isOpen,
  onClose,
  onLogout,
}) => {
  const pathname = usePathname();

  const adminNav = [
    { label: 'Overview & Reports', href: '/admin', icon: LayoutDashboard },
    { label: 'Membership Applications', href: '/admin/applications', icon: FileCheck },
    { label: 'Manage Member Companies', href: '/admin/members', icon: Building2 },
    { label: 'Events & Conclaves', href: '/admin/events', icon: Calendar },
    { label: 'Announcements & Ticker', href: '/admin/announcements', icon: Megaphone },
    { label: 'Industrial Grievances', href: '/admin/grievances', icon: AlertOctagon },
    { label: 'Public Inquiries', href: '/admin/inquiries', icon: Mail },
    { label: 'Website Content & Staff', href: '/admin/content', icon: Sliders },
  ];

  return (
    <aside
      className={`fixed md:sticky top-0 left-0 z-40 h-screen w-64 bg-navy-900 text-white flex flex-col justify-between p-4 shadow-xl transition-transform duration-200 ${
        isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
      }`}
    >
      <div>
        {/* Administrator Badge */}
        <div className="p-3 bg-navy-800 rounded-xl border border-navy-700 mb-6">
          <div className="flex items-center gap-2 mb-1">
            <ShieldCheck className="w-4 h-4 text-lime" />
            <span className="font-mono text-[10px] uppercase font-bold text-lime">
              System Administrator
            </span>
          </div>
          <h2 className="font-bold text-sm text-white truncate">{adminUser?.name || 'HIA Admin'}</h2>
          <p className="text-[11px] text-slate-400 truncate">{adminUser?.email}</p>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1 text-xs">
          {adminNav.map((item) => {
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
      <div className="pt-4 border-t border-navy-800 space-y-2">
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

export default AdminSidebar;
