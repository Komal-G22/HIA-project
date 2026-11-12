
'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import {
  Building2,
  ChevronDown,
  Menu,
  X,
  User,
  ShieldCheck,
  Phone,
  LogOut,
  Bell,
  Users,
  HelpCircle,
} from 'lucide-react';

interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'MEMBER' | 'APPLICANT';
  companyName?: string | null;
  membershipNo?: string | null;
}

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [aboutDropdownOpen, setAboutDropdownOpen] = useState(false);
  const [eventsDropdownOpen, setEventsDropdownOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);

  useEffect(() => {
    fetchSession();
  }, [pathname]);

  const fetchSession = async () => {
    try {
      const res = await fetch('/api/auth/me');
      const data = await res.json();

      if (data.user) {
        setUser(data.user);
        fetchNotifications();
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    }
  };

  const fetchNotifications = async () => {
    try {
      const res = await fetch('/api/notifications');
      const data = await res.json();

      if (data.notifications) {
        setNotifications(data.notifications);
        setUnreadCount(
          data.notifications.filter((n: any) => !n.isRead).length
        );
      }
    } catch {}
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      setUser(null);
      setUserDropdownOpen(false);
      router.push('/');
      router.refresh();
    } catch (err) {
      console.error(err);
    }
  };

  const markAllRead = async () => {
    try {
      await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: 'all' }),
      });

      setUnreadCount(0);
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, isRead: true }))
      );
    } catch {}
  };

  const isActive = (path: string) => {
    if (path === '/') return pathname === '/';
    return pathname.startsWith(path);
  };

  const closeMobileMenu = () => setMobileMenuOpen(false);

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-slate-200 shadow-sm">

      {/* Top Industrial Banner */}
      <div className="bg-navy-900 text-slate-300 text-xs py-1.5 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-wrap justify-between items-center gap-2">

          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5 font-medium text-slate-200">
              <span className="w-2 h-2 rounded-full bg-lime animate-pulse" />
              Harohalli Industrial Area, Ramanagara Dist, Karnataka
            </span>

            <span className="hidden md:inline text-slate-400">|</span>

            <span className="hidden md:flex items-center gap-1.5 text-slate-300">
              <Phone className="w-3.5 h-3.5 text-lime" />
              Secretariat Desk: +91 80 2782 5000 / +91 98450 12345
            </span>
          </div>

          <div className="flex items-center gap-3 ml-auto">
            <Link
              href="/application-status"
              className="hover:text-lime text-slate-300 transition-colors flex items-center gap-1 whitespace-nowrap"
            >
              Track Application Status
            </Link>

            {user && (
              <div className="relative">
                <button
                  onClick={() => setNotifDropdownOpen(!notifDropdownOpen)}
                  className="relative p-1 text-slate-300 hover:text-white transition-colors"
                  title="Notifications"
                >
                  <Bell className="w-4 h-4" />

                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-lime text-navy-900 font-bold text-[10px] w-4 h-4 rounded-full flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-80 bg-white text-slate-800 rounded-lg shadow-xl border border-slate-200 z-50 p-2">

                    <div className="flex justify-between items-center p-2 border-b border-slate-100">
                      <span className="font-semibold text-xs text-navy-900">
                        Notifications
                      </span>

                      {unreadCount > 0 && (
                        <button
                          onClick={markAllRead}
                          className="text-[11px] text-royal-700 hover:underline"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>

                    <div className="max-h-60 overflow-y-auto divide-y divide-slate-100">
                      {notifications.length === 0 ? (
                        <p className="text-xs text-slate-500 p-3 text-center">
                          No notifications yet
                        </p>
                      ) : (
                        notifications.slice(0, 5).map((n) => (
                          <div
                            key={n.id}
                            className={`p-2.5 text-xs hover:bg-slate-50 transition-colors ${
                              !n.isRead ? 'bg-blue-50/50 font-medium' : ''
                            }`}
                          >
                            <p className="font-semibold text-navy-900">
                              {n.title}
                            </p>
                            <p className="text-slate-600 mt-0.5 line-clamp-2">
                              {n.message}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <nav className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex justify-between items-center h-20 gap-3">

          {/* HIA Brand Logo & Title */}
          <Link
            href="/"
            className="flex items-center gap-3 group shrink-0 whitespace-nowrap"
          >
            <div className="w-14 h-14 shrink-0 flex items-center justify-center">
              <Image
                src="/hia-logo.jpeg"
                alt="Harohalli Industrial Association Logo"
                width={112}
                height={112}
                priority
                className="w-full h-full object-contain"
              />
            </div>

            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xl sm:text-2xl font-black tracking-tight text-navy-900">
                  HIA
                </span>

                <span className="bg-lime/20 text-lime-dark font-bold text-[11px] px-1.5 py-0.5 rounded tracking-wide border border-lime/30">
                  ESTD 2008
                </span>
              </div>

              <p className="text-xs sm:text-sm font-semibold text-slate-700 leading-tight">
                Harohalli Industrial Association
              </p>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <div className="hidden xl:flex items-center gap-0 flex-nowrap whitespace-nowrap">

            {/* Home */}
            <Link
              href="/"
              className={`px-2 py-2 whitespace-nowrap rounded-md text-xs font-semibold transition-colors ${
                isActive('/') && pathname === '/'
                  ? 'text-royal-800 bg-royal-50 font-bold'
                  : 'text-slate-700 hover:text-navy-900 hover:bg-slate-50'
              }`}
            >
              Home
            </Link>

            {/* About Us Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setAboutDropdownOpen(true)}
              onMouseLeave={() => setAboutDropdownOpen(false)}
            >
              <Link
                href="/about"
                className={`px-2 py-2 whitespace-nowrap rounded-md text-xs font-semibold flex items-center gap-1 transition-colors ${
                  isActive('/about')
                    ? 'text-royal-800 bg-royal-50 font-bold'
                    : 'text-slate-700 hover:text-navy-900 hover:bg-slate-50'
                }`}
              >
                About Us
                <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
              </Link>

              {aboutDropdownOpen && (
                <div className="absolute top-full left-0 w-64 bg-white rounded-lg shadow-lg border border-slate-200 py-2 z-50">
                  <Link
                    href="/about#overview"
                    className="block px-4 py-2 text-sm text-slate-700 hover:bg-royal-50 hover:text-royal-800"
                  >
                    History, Vision & Mission
                  </Link>

                  <Link
                    href="/about#office-bearers"
                    className="block px-4 py-2 text-sm text-slate-700 hover:bg-royal-50 hover:text-royal-800"
                  >
                    Office Bearers (2026–2028)
                  </Link>

                  <Link
                    href="/about#management-committee"
                    className="block px-4 py-2 text-sm text-slate-700 hover:bg-royal-50 hover:text-royal-800"
                  >
                    Management Committee
                  </Link>

                  <Link
                    href="/about#charter-members"
                    className="block px-4 py-2 text-sm text-slate-700 hover:bg-royal-50 hover:text-royal-800"
                  >
                    Charter Members
                  </Link>
                </div>
              )}
            </div>

            {/* Industries */}
            <Link
              href="/industries"
              className={`px-2 py-2 whitespace-nowrap rounded-md text-xs font-semibold transition-colors ${
                isActive('/industries')
                  ? 'text-royal-800 bg-royal-50 font-bold'
                  : 'text-slate-700 hover:text-navy-900 hover:bg-slate-50'
              }`}
            >
              Industries
            </Link>

            {/* Members Directory */}
            <Link
              href="/members"
              className={`px-2 py-2 whitespace-nowrap rounded-md text-xs font-semibold transition-colors ${
                isActive('/members')
                  ? 'text-royal-800 bg-royal-50 font-bold'
                  : 'text-slate-700 hover:text-navy-900 hover:bg-slate-50'
              }`}
            >
              Members
            </Link>

            {/* Events & Programs Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setEventsDropdownOpen(true)}
              onMouseLeave={() => setEventsDropdownOpen(false)}
            >
              <button
                className={`px-2 py-2 whitespace-nowrap rounded-md text-xs font-semibold flex items-center gap-1 transition-colors ${
                  isActive('/events') || isActive('/programs')
                    ? 'text-royal-800 bg-royal-50 font-bold'
                    : 'text-slate-700 hover:text-navy-900 hover:bg-slate-50'
                }`}
              >
                Events & Programs
                <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
              </button>

              {eventsDropdownOpen && (
                <div className="absolute top-full left-0 w-60 bg-white rounded-lg shadow-lg border border-slate-200 py-2 z-50">
                  <Link
                    href="/events"
                    className="block px-4 py-2 text-sm text-slate-700 hover:bg-royal-50 hover:text-royal-800"
                  >
                    <div className="font-medium">Events & Calendar</div>
                    <div className="text-xs text-slate-500">
                      Upcoming workshops & conclaves
                    </div>
                  </Link>

                  <Link
                    href="/programs"
                    className="block px-4 py-2 text-sm text-slate-700 hover:bg-royal-50 hover:text-royal-800"
                  >
                    <div className="font-medium">Programs & Training</div>
                    <div className="text-xs text-slate-500">
                      Safety, skilling & certifications
                    </div>
                  </Link>
                </div>
              )}
            </div>

            {/* Resources */}
            <Link
              href="/resources"
              className={`px-2 py-2 whitespace-nowrap rounded-md text-xs font-semibold transition-colors ${
                isActive('/resources')
                  ? 'text-royal-800 bg-royal-50 font-bold'
                  : 'text-slate-700 hover:text-navy-900 hover:bg-slate-50'
              }`}
            >
              Resources
            </Link>

            {/* Opportunities */}
            <Link
              href="/opportunities"
              className={`px-2 py-2 whitespace-nowrap rounded-md text-xs font-semibold transition-colors ${
                isActive('/opportunities')
                  ? 'text-royal-800 bg-royal-50 font-bold'
                  : 'text-slate-700 hover:text-navy-900 hover:bg-slate-50'
              }`}
            >
              Opportunities
            </Link>

            {/* Contact Us */}
            <Link
              href="/contact"
              className={`px-2 py-2 whitespace-nowrap rounded-md text-xs font-semibold transition-colors ${
                isActive('/contact')
                  ? 'text-royal-800 bg-royal-50 font-bold'
                  : 'text-slate-700 hover:text-navy-900 hover:bg-slate-50'
              }`}
            >
              Contact Us
            </Link>
          </div>

          {/* User Authentication */}
          <div className="hidden xl:flex items-center gap-2 shrink-0">
            {user ? (
              <div className="relative">
                <button
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 transition-colors text-left whitespace-nowrap"
                >
                  <div className="w-8 h-8 rounded-full bg-navy-900 text-lime font-bold text-xs flex items-center justify-center">
                    {user.name.charAt(0)}
                  </div>

                  <div>
                    <p className="text-xs font-bold text-navy-900 leading-tight truncate max-w-[140px]">
                      {user.companyName || user.name}
                    </p>

                    <p className="text-[10px] font-semibold text-royal-700 uppercase tracking-wider">
                      {user.role} {user.membershipNo ? `• ${user.membershipNo}` : ''}
                    </p>
                  </div>

                  <ChevronDown className="w-3.5 h-3.5 text-slate-500 ml-1" />
                </button>

                {userDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-xl border border-slate-200 py-2 z-50">
                    <div className="px-4 py-2 border-b border-slate-100">
                      <p className="text-xs font-medium text-slate-500">
                        Signed in as
                      </p>
                      <p className="text-sm font-bold text-navy-900 truncate">
                        {user.name}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {user.email}
                      </p>
                    </div>

                    {user.role === 'ADMIN' ? (
                      <Link
                        href="/admin"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center gap-2 px-4 py-2.5 text-sm text-navy-900 hover:bg-royal-50 hover:text-royal-800 font-medium"
                      >
                        <ShieldCheck className="w-4 h-4 text-royal-700" />
                        Admin Dashboard
                      </Link>
                    ) : (
                      <>
                        <Link
                          href="/member"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2 px-4 py-2.5 text-sm text-navy-900 hover:bg-royal-50 hover:text-royal-800 font-medium"
                        >
                          <Building2 className="w-4 h-4 text-royal-700" />
                          Member Dashboard
                        </Link>

                        <Link
                          href="/member/networking"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-royal-50 hover:text-royal-800"
                        >
                          <Users className="w-4 h-4 text-royal-700" />
                          Member Networking (B2B)
                        </Link>

                        <Link
                          href="/member/grievances"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-royal-50 hover:text-royal-800"
                        >
                          <HelpCircle className="w-4 h-4 text-royal-700" />
                          Industrial Grievances
                        </Link>
                      </>
                    )}

                    <div className="border-t border-slate-100 mt-2 pt-1">
                      <button
                        onClick={handleLogout}
                        className="flex items-center gap-2 w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                      >
                        <LogOut className="w-4 h-4" />
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/auth"
                  className="inline-flex items-center gap-2 px-3 py-2.5 whitespace-nowrap rounded-lg text-xs font-semibold bg-navy-900 text-white hover:bg-royal-900 transition-colors shadow-sm"
                >
                  <User className="w-4 h-4 text-lime" />
                  Login / Sign Up
                </Link>

                <Link
                  href="/join"
                  className="inline-flex items-center gap-1 px-2.5 py-2.5 whitespace-nowrap rounded-lg text-xs font-semibold bg-lime text-navy-900 hover:bg-lime-light transition-colors shadow-sm"
                >
                  Apply Membership
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="flex xl:hidden items-center gap-2">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-md text-slate-700 hover:text-navy-900 hover:bg-slate-100"
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? (
                <X className="w-6 h-6" />
              ) : (
                <Menu className="w-6 h-6" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Menu Dropdown */}
        {mobileMenuOpen && (
          <div className="xl:hidden border-t border-slate-200 py-4 space-y-2">
            <Link
              href="/"
              onClick={closeMobileMenu}
              className="block px-3 py-2 rounded-md text-base font-semibold text-slate-800 hover:bg-slate-50"
            >
              Home
            </Link>

            <Link
              href="/about"
              onClick={closeMobileMenu}
              className="block px-3 py-2 rounded-md text-base font-semibold text-slate-800 hover:bg-slate-50"
            >
              About Us
            </Link>

            <Link
              href="/industries"
              onClick={closeMobileMenu}
              className="block px-3 py-2 rounded-md text-base font-semibold text-slate-800 hover:bg-slate-50"
            >
              Industries
            </Link>

            <Link
              href="/members"
              onClick={closeMobileMenu}
              className="block px-3 py-2 rounded-md text-base font-semibold text-slate-800 hover:bg-slate-50"
            >
              Members Directory
            </Link>

            <Link
              href="/events"
              onClick={closeMobileMenu}
              className="block px-3 py-2 rounded-md text-base font-semibold text-slate-800 hover:bg-slate-50"
            >
              Events & Calendar
            </Link>

            <Link
              href="/programs"
              onClick={closeMobileMenu}
              className="block px-3 py-2 rounded-md text-base font-semibold text-slate-800 hover:bg-slate-50"
            >
              Programs & Training
            </Link>

            <Link
              href="/resources"
              onClick={closeMobileMenu}
              className="block px-3 py-2 rounded-md text-base font-semibold text-slate-800 hover:bg-slate-50"
            >
              Resources & Downloads
            </Link>

            <Link
              href="/opportunities"
              onClick={closeMobileMenu}
              className="block px-3 py-2 rounded-md text-base font-semibold text-slate-800 hover:bg-slate-50"
            >
              Opportunities (Jobs)
            </Link>

            <Link
              href="/contact"
              onClick={closeMobileMenu}
              className="block px-3 py-2 rounded-md text-base font-semibold text-slate-800 hover:bg-slate-50"
            >
              Contact Us
            </Link>

            <div className="pt-3 border-t border-slate-200">
              {user ? (
                <div className="space-y-2 px-3">
                  <div className="p-2 bg-slate-100 rounded-md">
                    <p className="text-sm font-bold text-navy-900">
                      {user.name}
                    </p>
                    <p className="text-xs text-slate-500">{user.role}</p>
                  </div>

                  {user.role === 'ADMIN' ? (
                    <Link
                      href="/admin"
                      onClick={closeMobileMenu}
                      className="block py-2 text-sm font-semibold text-royal-700"
                    >
                      Admin Dashboard
                    </Link>
                  ) : (
                    <>
                      <Link
                        href="/member"
                        onClick={closeMobileMenu}
                        className="block py-2 text-sm font-semibold text-royal-700"
                      >
                        Member Dashboard
                      </Link>

                      <Link
                        href="/member/networking"
                        onClick={closeMobileMenu}
                        className="block py-2 text-sm font-semibold text-slate-700"
                      >
                        Member Networking
                      </Link>

                      <Link
                        href="/member/grievances"
                        onClick={closeMobileMenu}
                        className="block py-2 text-sm font-semibold text-slate-700"
                      >
                        Industrial Grievances
                      </Link>
                    </>
                  )}

                  <button
                    onClick={() => {
                      handleLogout();
                      closeMobileMenu();
                    }}
                    className="block w-full text-left py-2 text-sm font-semibold text-red-600"
                  >
                    Sign Out
                  </button>
                </div>
              ) : (
                <div className="px-3 space-y-2">
                  <Link
                    href="/auth"
                    onClick={closeMobileMenu}
                    className="block w-full py-2.5 text-center text-sm font-semibold rounded-lg bg-navy-900 text-white"
                  >
                    Login / Sign Up
                  </Link>

                  <Link
                    href="/join"
                    onClick={closeMobileMenu}
                    className="block w-full py-2.5 text-center text-sm font-semibold rounded-lg bg-lime text-navy-900"
                  >
                    Apply for Membership
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}
