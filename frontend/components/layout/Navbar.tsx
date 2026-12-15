
'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter, Link as LocaleLink } from '@/i18n/navigation';
import {
  ChevronDown,
  Menu,
  X,
  User,
  ShieldCheck,
  Phone,
  LogOut,
  Bell,
  Users,
  Building2,
  HelpCircle,
  MapPin,
} from 'lucide-react';
import LanguageSwitcher from './LanguageSwitcher';
import { useTranslations } from 'next-intl';

interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'MEMBER' | 'APPLICANT';
  companyName?: string | null;
  membershipNo?: string | null;
}

interface Notification {
  id: string;
  title: string;
  message: string;
  isRead: boolean;
}

export default function Navbar() {
  const t = useTranslations('navigation');
  const pathname = usePathname();
  const router = useRouter();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [aboutDropdownOpen, setAboutDropdownOpen] = useState(false);
  const [eventsDropdownOpen, setEventsDropdownOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);

  const [user, setUser] = useState<AuthUser | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [logoUrl, setLogoUrl] = useState('/hia-logo.jpeg');
  const headerRef = useRef<HTMLElement>(null);

  // Fetch notifications
  const fetchNotifications = useCallback(async () => {
    try {
      const res = await fetch('/api/notifications');

      if (!res.ok) return;

      const data = await res.json();

      if (data.notifications) {
        setNotifications(data.notifications);
        setUnreadCount(
          data.notifications.filter(
            (n: Notification) => !n.isRead
          ).length
        );
      }
    } catch (error) {
      console.error('Error fetching notifications:', error);
    }
  }, []);

  // Fetch logged-in user
  const fetchSession = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me');

      if (!res.ok) {
        setUser(null);
        return;
      }

      const data = await res.json();

      if (data.user) {
        setUser(data.user);
        await fetchNotifications();
      } else {
        setUser(null);
        setNotifications([]);
        setUnreadCount(0);
      }
    } catch (error) {
      console.error('Session error:', error);
      setUser(null);
    }
  }, [fetchNotifications]);

  useEffect(() => {
    fetchSession();
    fetch('/api/media?public=true&key=logo')
      .then((res) => res.json())
      .then((data) => {
        if (data.assets?.[0]?.url) setLogoUrl(data.assets[0].url);
      })
      .catch(() => {});
  }, [fetchSession, pathname]);

  // Logout
  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });

      setUser(null);
      setNotifications([]);
      setUnreadCount(0);
      setUserDropdownOpen(false);
      setMobileMenuOpen(false);

      router.push('/');
      router.refresh();
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  // Mark notifications as read
  const markAllRead = async () => {
    try {
      const res = await fetch('/api/notifications', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ id: 'all' }),
      });

      if (!res.ok) return;

      setUnreadCount(0);

      setNotifications((prev) =>
        prev.map((n) => ({ ...n, isRead: true }))
      );
    } catch (error) {
      console.error('Notification update error:', error);
    }
  };

  useEffect(() => {
    const handleOutsideOrEsc = (event: MouseEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent) {
        if (event.key === 'Escape') {
          setAboutDropdownOpen(false);
          setEventsDropdownOpen(false);
          setUserDropdownOpen(false);
          setNotifDropdownOpen(false);
        }
        return;
      }
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setAboutDropdownOpen(false);
        setEventsDropdownOpen(false);
        setUserDropdownOpen(false);
        setNotifDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideOrEsc);
    document.addEventListener('keydown', handleOutsideOrEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutsideOrEsc);
      document.removeEventListener('keydown', handleOutsideOrEsc);
    };
  }, []);

  // Active route
  const isActive = (path: string) => {
    if (path === '/') return pathname === '/';
    return pathname.startsWith(path);
  };

  // Close mobile menu
  const closeMobileMenu = () => {
    setMobileMenuOpen(false);
    setAboutDropdownOpen(false);
    setEventsDropdownOpen(false);
  };

  // Navigation styles
  const desktopLink = (path: string, isDropdownOpen = false) =>
    `flex items-center justify-center gap-1 px-3 py-3 text-sm font-semibold whitespace-nowrap rounded-md transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:text-royal-800 focus-visible:bg-lightBlue-50 focus-visible:ring-2 focus-visible:ring-royal-700/25 ${
      isActive(path) || isDropdownOpen
        ? 'text-royal-800 bg-lightBlue-50'
        : 'text-slate-700 hover:text-royal-800 hover:bg-lightBlue-50'
    }`;

  const dropdownItemClass =
    'group block mx-1.5 px-3 py-2.5 text-xs font-medium text-slate-700 rounded-lg transition-colors duration-150 cursor-pointer hover:text-royal-800 hover:bg-lightBlue-50 focus-visible:outline-none focus-visible:text-royal-800 focus-visible:bg-lightBlue-50 focus-visible:ring-2 focus-visible:ring-royal-700/25';

  const mobileLink = (path: string) =>
    `block px-3 py-2.5 rounded-lg text-sm font-semibold transition-colors duration-150 ${
      isActive(path)
        ? 'bg-lightBlue-50 text-royal-800'
        : 'text-slate-700 hover:text-royal-800 hover:bg-lightBlue-50 focus-visible:outline-none focus-visible:text-royal-800 focus-visible:bg-lightBlue-50'
    }`;

  const mobileSubLink =
    'block px-3 py-2 rounded-lg text-xs font-medium text-slate-600 transition-colors duration-150 hover:text-royal-800 hover:bg-lightBlue-50 focus-visible:outline-none focus-visible:text-royal-800 focus-visible:bg-lightBlue-50';

  return (
    <header ref={headerRef} className="sticky top-0 z-50 w-full bg-white shadow-sm">

      {/* ================================================== */}
      {/* TOP INDUSTRIAL INFORMATION BAR                     */}
      {/* ================================================== */}

      <div className="bg-navy-900 text-slate-300 text-xs py-1.5 px-4 sm:px-6 border-b border-navy-800">

        <div className="max-w-[1920px] mx-auto flex justify-between items-center gap-3">

          <div className="flex items-center gap-3 min-w-0">

            <span className="flex items-center gap-1.5 font-medium text-slate-200 whitespace-nowrap text-[11px] sm:text-xs">
              <span className="w-2 h-2 rounded-full bg-lime animate-pulse shrink-0" />
              {t('topAddress')}
            </span>

            <span className="hidden md:inline text-slate-500">|</span>

            <span className="hidden md:flex items-center gap-1.5 text-[11px] sm:text-xs whitespace-nowrap">
              <Phone className="w-3 h-3 text-lime" />
              {t('secretariatDesk')} +91 80 2782 5000 / +91 98450 12345
            </span>

          </div>

          <div className="flex items-center gap-3 shrink-0">

            <LocaleLink
              href="/application-status"
              className="hover:text-lime transition-colors whitespace-nowrap text-[11px] sm:text-xs"
            >
              {t('applicationStatus')}
            </LocaleLink>

            {/* Notifications */}

            {user && (
              <div className="relative">

                <button
                  onClick={() => {
                    setNotifDropdownOpen(!notifDropdownOpen);
                    setUserDropdownOpen(false);
                  }}
                  className="relative p-1 hover:text-white"
                  title={t('notifications')}
                  aria-label={t('notifications')}
                  aria-expanded={notifDropdownOpen}
                >
                  <Bell className="w-4 h-4" />

                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-lime text-navy-900 font-bold text-[9px] min-w-3.5 h-3.5 rounded-full flex items-center justify-center px-0.5">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </button>

                {notifDropdownOpen && (
                  <div className="absolute right-0 top-full mt-2 w-[min(320px,calc(100vw-32px))] bg-white text-slate-800 rounded-xl shadow-xl border border-slate-200 z-[70] p-2">

                    <div className="flex justify-between items-center p-2 border-b border-slate-100">

                      <span className="font-semibold text-xs text-navy-900">
                        {t('notifications')}
                      </span>

                      {unreadCount > 0 && (
                        <button
                          onClick={markAllRead}
                          className="text-[11px] text-royal-700 hover:underline"
                        >
                          {t('markAllRead')}
                        </button>
                      )}

                    </div>

                    <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">

                      {notifications.length === 0 ? (
                        <p className="text-xs text-slate-500 p-4 text-center">
                          {t('noNotifications')}
                        </p>
                      ) : (
                        notifications.slice(0, 5).map((n) => (
                          <div
                            key={n.id}
                            className={`p-3 text-xs ${
                              !n.isRead ? 'bg-blue-50/50' : ''
                            }`}
                          >
                            <p className="font-semibold text-navy-900">
                              {n.title}
                            </p>

                            <p className="text-slate-600 mt-1 line-clamp-2">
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


      {/* ================================================== */}
      {/* ROW 1: BRANDING + LANGUAGE + AUTH                   */}
      {/* ================================================== */}

      <div className="w-full bg-white border-b border-slate-200">

        <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8">

          <div className="flex items-center justify-between min-h-[72px] py-2 gap-3">

            {/* HIA BRANDING */}

            <LocaleLink
              href="/"
              className="flex items-center gap-2.5 shrink-0"
            >

              <div className="w-10 h-10 sm:w-11 sm:h-11 shrink-0">
                <Image
                  src={logoUrl}
                  alt="Harohalli Industrial Association Logo"
                  width={80}
                  height={80}
                  priority
                  className="w-full h-full object-contain"
                  onError={() => setLogoUrl('/hia-logo.jpeg')}
                />
              </div>

              <div>

                <div className="flex items-center gap-1.5">

                  <span className="text-lg sm:text-xl font-black tracking-tight text-navy-900 leading-none">
                    HIA
                  </span>

                  <span className="bg-lime/20 text-lime-dark font-bold text-[9px] px-1.5 py-0.5 rounded border border-lime/40 uppercase">
                    {t('established')} 2008
                  </span>

                </div>

                <p className="text-[10px] sm:text-xs font-semibold text-slate-600 mt-1 whitespace-nowrap">
                  Harohalli Industrial Association<span className="text-[14px] sm:text-[16px]" style={{ display: 'inline-block', fontWeight: 700, color: 'inherit', verticalAlign: 'baseline', position: 'relative', top: '-3px', marginLeft: '3px' }}>®</span>
                </p>

              </div>

            </LocaleLink>


            {/* DESKTOP LANGUAGE + AUTH */}

            <div className="hidden min-[1200px]:flex items-center gap-2 shrink-0">

              <LanguageSwitcher
                selectClassName="bg-white border border-slate-200 rounded-lg text-sm font-medium py-2 px-3 focus:ring-royal-700 text-slate-700 cursor-pointer"
              />

              {user ? (

                <div className="relative">

                  <button
                    onClick={() => {
                      setUserDropdownOpen(!userDropdownOpen);
                      setNotifDropdownOpen(false);
                    }}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100"
                    aria-expanded={userDropdownOpen}
                  >

                    <div className="w-8 h-8 rounded-full bg-navy-900 text-lime font-bold flex items-center justify-center">
                      {user.name.charAt(0).toUpperCase()}
                    </div>

                    <span className="text-sm font-semibold text-navy-900 max-w-[130px] truncate" data-no-translate="true">
                      {user.name}
                    </span>

                    <ChevronDown className="w-4 h-4 text-slate-500" />

                  </button>

                  {userDropdownOpen && (
                    <div className="absolute right-0 top-full pt-1 w-64 z-[70]">
                      <div className="bg-white rounded-xl shadow-xl border border-slate-200 py-2">

                        <div className="px-4 py-3 border-b border-slate-100">
                          <p className="text-xs text-slate-500">{t('signedInAs')}</p>
                          <p className="text-sm font-bold text-navy-900 truncate" data-no-translate="true">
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
                            className="flex items-center gap-2 mx-1.5 mt-1 px-3 py-2.5 text-sm font-bold text-slate-700 rounded-lg transition-colors duration-150 hover:text-royal-800 hover:bg-lightBlue-50 focus-visible:outline-none focus-visible:text-royal-800 focus-visible:bg-lightBlue-50"
                          >
                            <ShieldCheck className="w-4 h-4 text-royal-700" />
                            {t('adminDashboard')}
                          </Link>

                        ) : (

                          <div className="pt-1 space-y-0.5">
                            <Link
                              href="/member"
                              onClick={() => setUserDropdownOpen(false)}
                              className="flex items-center gap-2 mx-1.5 px-3 py-2.5 text-sm font-bold text-slate-700 rounded-lg transition-colors duration-150 hover:text-royal-800 hover:bg-lightBlue-50 focus-visible:outline-none focus-visible:text-royal-800 focus-visible:bg-lightBlue-50"
                            >
                              <Building2 className="w-4 h-4 text-royal-700" />
                              {t('memberDashboard')}
                            </Link>

                            <Link
                              href="/member/networking"
                              onClick={() => setUserDropdownOpen(false)}
                              className="flex items-center gap-2 mx-1.5 px-3 py-2.5 text-sm text-slate-700 rounded-lg transition-colors duration-150 hover:text-royal-800 hover:bg-lightBlue-50 focus-visible:outline-none focus-visible:text-royal-800 focus-visible:bg-lightBlue-50"
                            >
                              <Users className="w-4 h-4 text-royal-700" />
                              {t('memberNetworking')}
                            </Link>

                            <Link
                              href="/member/grievances"
                              onClick={() => setUserDropdownOpen(false)}
                              className="flex items-center gap-2 mx-1.5 px-3 py-2.5 text-sm text-slate-700 rounded-lg transition-colors duration-150 hover:text-royal-800 hover:bg-lightBlue-50 focus-visible:outline-none focus-visible:text-royal-800 focus-visible:bg-lightBlue-50"
                            >
                              <HelpCircle className="w-4 h-4 text-royal-700" />
                              {t('grievances')}
                            </Link>
                          </div>

                        )}

                        <div className="border-t border-slate-100 mt-2 pt-1">
                          <button
                            onClick={handleLogout}
                            className="flex items-center gap-2 w-[calc(100%-0.75rem)] mx-1.5 px-3 py-2.5 text-sm text-red-600 hover:bg-red-50 rounded-lg font-bold transition-colors duration-150"
                          >
                            <LogOut className="w-4 h-4" />
                            {t('signOut')}
                          </button>
                        </div>

                      </div>
                    </div>
                  )}

                </div>

              ) : (

                <>
                  <Link
                    href="/auth"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold text-navy-900 hover:bg-slate-100 border border-slate-300 whitespace-nowrap"
                  >
                    <User className="w-4 h-4 text-royal-700" />
                    {t('login')}
                  </Link>

                  <LocaleLink
                    href="/join"
                    className="inline-flex items-center justify-center px-5 py-2 rounded-lg text-sm font-bold bg-lime hover:bg-lime-light text-navy-900 whitespace-nowrap"
                  >
                    {t('apply')}
                  </LocaleLink>
                </>

              )}

            </div>


            {/* MOBILE LANGUAGE + HAMBURGER */}

            <div className="flex min-[1200px]:hidden items-center gap-2 ml-auto shrink-0">

              <LanguageSwitcher
                selectClassName="bg-white border border-slate-200 rounded-lg text-xs font-medium py-1.5 px-2 text-slate-700 max-w-[100px]"
              />

              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 rounded-lg text-slate-700 hover:bg-slate-100"
                aria-label={mobileMenuOpen ? t('closeMenu') : t('openMenu')}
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
        </div>
      </div>


      {/* ================================================== */}
      {/* ROW 2: DESKTOP NAVIGATION - ALL 8 LINKS             */}
      {/* ================================================== */}

      <div className="hidden min-[1200px]:block w-full bg-white border-b border-slate-200">

        <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8">

          <nav
            className="flex items-center justify-between gap-1 min-h-[48px]"
            aria-label={t('mainNavigation')}
          >

            {/* HOME */}

            <LocaleLink
              href="/"
              className={`flex items-center justify-center gap-1 px-4 py-2.5 text-sm font-semibold whitespace-nowrap rounded-md transition-colors duration-150 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-royal-700/40 ${
               isActive('/')
      ? 'bg-royal-800 text-white'
      : 'bg-royal-700 text-white hover:bg-royal-800'
  }`}
>
  {t('home')}
</LocaleLink>


            {/* ABOUT */}

            <div
              className="relative"
              onMouseEnter={() => setAboutDropdownOpen(true)}
              onMouseLeave={() => setAboutDropdownOpen(false)}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                  setAboutDropdownOpen(false);
                }
              }}
            >

              <div className="flex items-center">

                <LocaleLink
                  href="/about"
                  className={desktopLink('/about', aboutDropdownOpen)}
                >
                  {t('about')}
                </LocaleLink>

                <button
                  type="button"
                  onClick={() => setAboutDropdownOpen(!aboutDropdownOpen)}
                  className={`p-1.5 rounded-md transition-colors duration-150 focus-visible:outline-none focus-visible:text-royal-800 focus-visible:bg-lightBlue-50 focus-visible:ring-2 focus-visible:ring-royal-700/25 ${
                    aboutDropdownOpen
                      ? 'text-royal-800 bg-lightBlue-50'
                      : 'text-slate-500 hover:text-royal-800 hover:bg-lightBlue-50'
                  }`}
                  aria-label={t('toggleAboutMenu')}
                  aria-expanded={aboutDropdownOpen}
                >
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-150 ${
                    aboutDropdownOpen ? 'rotate-180 text-royal-800' : ''
                  }`} />
                </button>

              </div>

              {aboutDropdownOpen && (
                <div className="absolute top-full left-0 pt-1 min-w-[245px] z-[60]">
                  <div className="bg-white rounded-xl shadow-xl border border-slate-200 py-2 space-y-0.5">

                    <LocaleLink
                      href="/about"
                      onClick={() => setAboutDropdownOpen(false)}
                      className={dropdownItemClass}
                    >
                      {t('aboutOverview')}
                    </LocaleLink>

                    <LocaleLink
                      href="/about#overview"
                      onClick={() => setAboutDropdownOpen(false)}
                      className={dropdownItemClass}
                    >
                      {t('historyVisionMission')}
                    </LocaleLink>

                    <LocaleLink
                      href="/about#office-bearers"
                      onClick={() => setAboutDropdownOpen(false)}
                      className={dropdownItemClass}
                    >
                      {t('officeBearersTerm')}
                    </LocaleLink>

                    <LocaleLink
                      href="/about#management-committee"
                      onClick={() => setAboutDropdownOpen(false)}
                      className={dropdownItemClass}
                    >
                      {t('managementCommittee')}
                    </LocaleLink>

                    <LocaleLink
                      href="/about#charter-members"
                      onClick={() => setAboutDropdownOpen(false)}
                      className={dropdownItemClass}
                    >
                      {t('charterMembers')}
                    </LocaleLink>

                  </div>
                </div>
              )}

            </div>


            {/* INDUSTRIES */}

            <LocaleLink
              href="/industries"
              className={desktopLink('/industries')}
            >
              {t('industries')}
            </LocaleLink>


            {/* MEMBERS */}

            <LocaleLink
              href="/members"
              className={desktopLink('/members')}
            >
              {t('members')}
            </LocaleLink>


            {/* EVENTS */}

            <div
              className="relative"
              onMouseEnter={() => setEventsDropdownOpen(true)}
              onMouseLeave={() => setEventsDropdownOpen(false)}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                  setEventsDropdownOpen(false);
                }
              }}
            >

              <div className="flex items-center">

                <LocaleLink
                  href="/events"
                  className={desktopLink('/events', eventsDropdownOpen || isActive('/programs'))}
                >
                  {t('events')}
                </LocaleLink>

                <button
                  type="button"
                  onClick={() => setEventsDropdownOpen(!eventsDropdownOpen)}
                  className={`p-1.5 rounded-md transition-colors duration-150 focus-visible:outline-none focus-visible:text-royal-800 focus-visible:bg-lightBlue-50 focus-visible:ring-2 focus-visible:ring-royal-700/25 ${
                    eventsDropdownOpen
                      ? 'text-royal-800 bg-lightBlue-50'
                      : 'text-slate-500 hover:text-royal-800 hover:bg-lightBlue-50'
                  }`}
                  aria-label={t('toggleEventsMenu')}
                  aria-expanded={eventsDropdownOpen}
                >
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-150 ${
                    eventsDropdownOpen ? 'rotate-180 text-royal-800' : ''
                  }`} />
                </button>

              </div>

              {eventsDropdownOpen && (
                <div className="absolute top-full left-0 pt-1 min-w-[245px] z-[60]">
                  <div className="bg-white rounded-xl shadow-xl border border-slate-200 py-2 space-y-0.5">

                    <LocaleLink
                      href="/events"
                      onClick={() => setEventsDropdownOpen(false)}
                      className={dropdownItemClass}
                    >
                      <span className="font-bold text-navy-900 group-hover:text-royal-800 group-focus-visible:text-royal-800 transition-colors duration-150 block">
                        {t('events')}
                      </span>
                      <span className="text-slate-500 group-hover:text-royal-700/90 group-focus-visible:text-royal-700/90 transition-colors duration-150">
                        {t('upcomingConclavesMeetings')}
                      </span>
                    </LocaleLink>

                    <LocaleLink
                      href="/programs"
                      onClick={() => setEventsDropdownOpen(false)}
                      className={dropdownItemClass}
                    >
                      <span className="font-bold text-navy-900 group-hover:text-royal-800 group-focus-visible:text-royal-800 transition-colors duration-150 block">
                        {t('programs')}
                      </span>
                      <span className="text-slate-500 group-hover:text-royal-700/90 group-focus-visible:text-royal-700/90 transition-colors duration-150">
                        {t('safetySkillingCertifications')}
                      </span>
                    </LocaleLink>

                  </div>
                </div>
              )}

            </div>


            {/* RESOURCES */}

            <LocaleLink
              href="/resources"
              className={desktopLink('/resources')}
            >
              {t('resources')}
            </LocaleLink>


            {/* JOBS - EXISTING OPPORTUNITIES ROUTE */}

            <LocaleLink
              href="/opportunities"
              className={desktopLink('/opportunities')}
            >
              {t('jobs')}
            </LocaleLink>


            {/* CONTACT */}

            <LocaleLink
              href="/contact"
              className={desktopLink('/contact')}
            >
              {t('contact')}
            </LocaleLink>

          </nav>
        </div>
      </div>


      {/* ================================================== */}
      {/* MOBILE / TABLET NAVIGATION                          */}
      {/* ================================================== */}

      {mobileMenuOpen && (

        <div className="min-[1200px]:hidden absolute top-full left-0 w-full bg-white border-t border-slate-200 shadow-xl px-4 sm:px-6 py-4 max-h-[85vh] overflow-y-auto z-50">

          {/* Tagline */}

          <div className="p-3 rounded-xl bg-gradient-to-r from-royal-50 via-blue-50 to-emerald-50 border border-royal-200 text-royal-900 text-xs font-bold mb-4 flex items-center gap-2">

            <span className="w-2 h-2 rounded-full bg-lime" />

            {t('mobileTagline')}

          </div>


          {/* Navigation links */}

          <nav className="space-y-1">

            <LocaleLink
              href="/"
              onClick={closeMobileMenu}
              className={mobileLink('/')}
            >
              {t('home')}
            </LocaleLink>


            {/* About dropdown */}

            <div>

              <button
                onClick={() => setAboutDropdownOpen(!aboutDropdownOpen)}
                className="w-full flex justify-between items-center px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-700 transition-colors duration-150 hover:text-royal-800 hover:bg-lightBlue-50 focus-visible:outline-none focus-visible:text-royal-800 focus-visible:bg-lightBlue-50"
              >
                {t('about')}

                <ChevronDown className={`w-4 h-4 transition-transform ${
                  aboutDropdownOpen ? 'rotate-180' : ''
                }`} />
              </button>

              {aboutDropdownOpen && (
                <div className="ml-4 pl-3 border-l-2 border-slate-200 space-y-1">

                  <LocaleLink
                    href="/about"
                    onClick={closeMobileMenu}
                    className={mobileSubLink}
                  >
                    {t('aboutOverview')}
                  </LocaleLink>

                  <LocaleLink
                    href="/about#overview"
                    onClick={closeMobileMenu}
                    className={mobileSubLink}
                  >
                    {t('historyVisionMission')}
                  </LocaleLink>

                  <LocaleLink
                    href="/about#office-bearers"
                    onClick={closeMobileMenu}
                    className={mobileSubLink}
                  >
                    {t('officeBearersTerm')}
                  </LocaleLink>

                  <LocaleLink
                    href="/about#management-committee"
                    onClick={closeMobileMenu}
                    className={mobileSubLink}
                  >
                    {t('managementCommittee')}
                  </LocaleLink>

                  <LocaleLink
                    href="/about#charter-members"
                    onClick={closeMobileMenu}
                    className={mobileSubLink}
                  >
                    {t('charterMembers')}
                  </LocaleLink>

                </div>
              )}

            </div>


            <LocaleLink
              href="/industries"
              onClick={closeMobileMenu}
              className={mobileLink('/industries')}
            >
              {t('industries')}
            </LocaleLink>


            <LocaleLink
              href="/members"
              onClick={closeMobileMenu}
              className={mobileLink('/members')}
            >
              {t('members')}
            </LocaleLink>


            {/* Events dropdown */}

            <div>

              <button
                onClick={() => setEventsDropdownOpen(!eventsDropdownOpen)}
                className="w-full flex justify-between items-center px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-700 transition-colors duration-150 hover:text-royal-800 hover:bg-lightBlue-50 focus-visible:outline-none focus-visible:text-royal-800 focus-visible:bg-lightBlue-50"
              >
                {t('events')}

                <ChevronDown className={`w-4 h-4 transition-transform ${
                  eventsDropdownOpen ? 'rotate-180' : ''
                }`} />
              </button>

              {eventsDropdownOpen && (
                <div className="ml-4 pl-3 border-l-2 border-slate-200 space-y-1">

                  <LocaleLink
                    href="/events"
                    onClick={closeMobileMenu}
                    className={mobileSubLink}
                  >
                    {t('events')}
                  </LocaleLink>

                  <LocaleLink
                    href="/programs"
                    onClick={closeMobileMenu}
                    className={mobileSubLink}
                  >
                    {t('programs')}
                  </LocaleLink>

                </div>
              )}

            </div>


            <LocaleLink
              href="/resources"
              onClick={closeMobileMenu}
              className={mobileLink('/resources')}
            >
              {t('resources')}
            </LocaleLink>


            <LocaleLink
              href="/opportunities"
              onClick={closeMobileMenu}
              className={mobileLink('/opportunities')}
            >
              {t('jobs')}
            </LocaleLink>


            <LocaleLink
              href="/contact"
              onClick={closeMobileMenu}
              className={mobileLink('/contact')}
            >
              {t('contact')}
            </LocaleLink>

            <LocaleLink
              href="/application-status"
              onClick={closeMobileMenu}
              className={mobileLink('/application-status')}
            >
              {t('applicationStatus')}
            </LocaleLink>

          </nav>


          {/* Mobile authentication */}

          <div className="mt-4 pt-4 border-t border-slate-200">

            {user ? (

              <div className="space-y-2">

                <div className="p-3 bg-slate-100 rounded-xl">

                  <p className="text-sm font-bold text-navy-900" data-no-translate="true">
                    {user.name}
                  </p>

                  <p className="text-xs text-slate-500">
                    {user.role === 'ADMIN'
                      ? t('adminDashboard')
                      : user.role === 'MEMBER'
                        ? t('memberRole')
                        : t('applicantRole')}
                    {user.companyName ? (
                      <> • <span data-no-translate="true">{user.companyName}</span></>
                    ) : ''}
                  </p>

                </div>

                {user.role === 'ADMIN' ? (

                  <Link
                    href="/admin"
                    onClick={closeMobileMenu}
                    className="block px-3 py-2 text-sm font-bold text-royal-700 rounded-lg transition-colors duration-150 hover:text-royal-800 hover:bg-lightBlue-50 focus-visible:outline-none focus-visible:text-royal-800 focus-visible:bg-lightBlue-50"
                  >
                    <ShieldCheck className="w-4 h-4 inline mr-2" />
                    {t('adminDashboard')}
                  </Link>

                ) : (

                  <>
                    <Link
                      href="/member"
                      onClick={closeMobileMenu}
                      className="block px-3 py-2 text-sm font-bold text-royal-700 rounded-lg transition-colors duration-150 hover:text-royal-800 hover:bg-lightBlue-50"
                    >
                      <Building2 className="w-4 h-4 inline mr-2" />
                      {t('memberDashboard')}
                    </Link>

                    <Link
                      href="/member/networking"
                      onClick={closeMobileMenu}
                      className="block px-3 py-2 text-sm text-slate-700 rounded-lg transition-colors duration-150 hover:text-royal-800 hover:bg-lightBlue-50"
                    >
                      <Users className="w-4 h-4 inline mr-2" />
                      {t('memberNetworking')}
                    </Link>

                    <Link
                      href="/member/grievances"
                      onClick={closeMobileMenu}
                      className="block px-3 py-2 text-sm text-slate-700 rounded-lg transition-colors duration-150 hover:text-royal-800 hover:bg-lightBlue-50"
                    >
                      <HelpCircle className="w-4 h-4 inline mr-2" />
                      {t('grievances')}
                    </Link>
                  </>

                )}

                <button
                  onClick={handleLogout}
                  className="flex items-center gap-2 w-full px-3 py-2.5 text-sm font-bold text-red-600 hover:bg-red-50 rounded-lg"
                >
                  <LogOut className="w-4 h-4" />
                  {t('signOut')}
                </button>

              </div>

            ) : (

              <div className="space-y-2">

                <Link
                  href="/auth"
                  onClick={closeMobileMenu}
                  className="block w-full py-2.5 text-center text-sm font-bold rounded-lg border border-slate-300 text-navy-900 hover:bg-slate-50"
                >
                  {t('login')}
                </Link>

                <LocaleLink
                  href="/join"
                  onClick={closeMobileMenu}
                  className="block w-full py-2.5 text-center text-sm font-bold rounded-lg bg-lime hover:bg-lime-light text-navy-900"
                >
                  {t('apply')}
                </LocaleLink>

              </div>

            )}

          </div>

        </div>

      )}

    </header>
  );
}
