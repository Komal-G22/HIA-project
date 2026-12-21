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
  Globe,
  Image,
  BookOpen,
  BriefcaseBusiness,
  Contact,
  FileText,
  KeyRound,
  Users,
  Pencil,
} from 'lucide-react';
import LanguageSwitcher from '@/frontend/components/layout/LanguageSwitcher';
import { Avatar } from '@/frontend/components/common/Avatar';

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
    { label: 'Industry Categories', href: '/admin/industry-categories', icon: Building2 },
    { label: 'Member Logins', href: '/admin/member-logins', icon: KeyRound },
    { label: 'Events & Conclaves', href: '/admin/events', icon: Calendar },
    { label: 'Announcements & Ticker', href: '/admin/announcements', icon: Megaphone },
    { label: 'Industrial Grievances', href: '/admin/grievances', icon: AlertOctagon },
    { label: 'Public Inquiries', href: '/admin/inquiries', icon: Mail },
    { label: 'Website Content & Staff', href: '/admin/content', icon: Sliders },
    { label: 'Visual Website Editor', href: '/?visualEdit=1', icon: Pencil },
    { label: 'My Profile', href: '/admin/profile', icon: ShieldCheck },
  ];

  const websiteNav = [
    { label: 'Homepage Editor', href: '/admin/content?key=home_hero#homepage', icon: LayoutDashboard },
    { label: 'Who We Are', href: '/admin/content?key=about_cms#homepage', icon: BookOpen },
    { label: 'Leadership Categories', href: '/admin/content/leadership', icon: Users },
    { label: 'Industries', href: '/admin/content?key=industries_cms#homepage', icon: Building2 },
    { label: 'Members Directory', href: '/admin/members', icon: Contact },
    { label: 'Events', href: '/admin/events', icon: Calendar },
    { label: 'Programs', href: '/admin/programs', icon: BookOpen },
    { label: 'Announcements', href: '/admin/announcements', icon: Megaphone },
    { label: 'Resources', href: '/admin/resources', icon: FileText },
    { label: 'Jobs and Opportunities', href: '/admin/opportunities', icon: BriefcaseBusiness },
    { label: 'Contact Page', href: '/admin/content?key=contact_details#homepage', icon: Mail },
    { label: 'Navigation and Footer', href: '/admin/content?key=website_messages#homepage', icon: Globe },
    { label: 'Website Images and Media', href: '/admin/content#media', icon: Image },
    { label: 'Language & Content Management', href: '/admin/content#translations', icon: Globe },
  ];

  const renderNavItem = (item: (typeof adminNav)[number] | (typeof websiteNav)[number]) => {
    const Icon = item.icon;
    const itemPath = item.href.split(/[?#]/)[0];
    const active = pathname === itemPath && !item.href.includes('?') && !item.href.includes('#');
    return (
      <Link
        key={item.href + item.label}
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
  };

  return (
    <aside
      className={`fixed md:sticky top-0 left-0 z-40 h-screen w-64 bg-navy-900 text-white flex flex-col p-4 shadow-xl overflow-hidden transition-transform duration-200 ${
        isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
      }`}
    >
      <div className="flex-1 min-h-0 overflow-y-auto pr-1">
        {/* Administrator Badge */}
        <div className="p-3 bg-navy-800 rounded-xl border border-navy-700 mb-6">
          <div className="flex items-center gap-3 mb-2">
            <Avatar src={adminUser?.profileImageUrl} name={adminUser?.name} size="sm" />
            <div className="min-w-0">
              <div className="flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-lime" />
                <span className="font-mono text-[10px] uppercase font-bold text-lime">
                  System Administrator
                </span>
              </div>
            </div>
          </div>
          <h2 className="font-bold text-sm text-white truncate">{adminUser?.name || 'HIA Admin'}</h2>
          <p className="text-[11px] text-slate-400 truncate">{adminUser?.email}</p>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1 text-xs pb-4">
          {adminNav.slice(0, 7).map(renderNavItem)}
          <p className="px-3 pt-4 pb-1 text-[10px] font-black uppercase tracking-wider text-slate-500">
            Website Management
          </p>
          {websiteNav.map(renderNavItem)}
          {adminNav.slice(7).map(renderNavItem)}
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

export default AdminSidebar;
