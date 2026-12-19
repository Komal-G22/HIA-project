
import React from 'react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { getLocale } from 'next-intl/server';
import prisma from '@/backend/db';
import { contentWithFallback } from '@/lib/cms/contentFallback';
import {
  Building2,
  MapPin,
  Phone,
  Mail,
  Clock,
} from 'lucide-react';

export default async function Footer() {
  const t = await getTranslations('footer');
  const locale = await getLocale();
  let savedContact: Record<string, any> = {};
  try {
    const saved = await prisma.siteContent.findUnique({ where: { key: 'contact_details' } });
    if (saved?.isPublished) {
      const value = JSON.parse(saved.value);
      savedContact = value?.[locale] && typeof value[locale] === 'object' ? value[locale] : value;
    }
  } catch (error) {
    console.warn('[HIA] Footer contact CMS could not be loaded:', error);
  }
  const contact = contentWithFallback({
    address: t('administrativeAddress'),
    phone: '+91 80 2782 5000 / +91 98450 12345',
    email: 'info@harohalli-ia.org / secretariat@hia.org',
    workingHours: t('officeHours'),
    directionsUrl: 'https://www.google.com/maps/search/?api=1&query=HIA+Administrative+Centre+Plot+No+1+2nd+Phase+Main+Spine+Road+KIADB+Harohalli+Industrial+Area+Ramanagara+District+Karnataka+562112',
  }, savedContact);
  const phones = typeof contact.phone === 'string' ? contact.phone.split(/\s*[/,;|]\s*/).filter(Boolean) : [];
  const emails = typeof contact.email === 'string' ? contact.email.split(/\s*[/,;|]\s*/).filter(Boolean) : [];

  return (
    <footer className="bg-navy-900 text-slate-300 pt-16 pb-8 border-t border-navy-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-navy-800">

          {/* Column 1: Association Info */}
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-lg bg-royal-700 flex items-center justify-center text-lime shadow">
                <Building2 className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xl font-black text-white tracking-tight">
                  HIA
                </span>
                <p className="text-xs text-slate-400 font-medium">
                  Harohalli Industrial Association
                </p>
              </div>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed mb-5">
              {t('associationDescription')}
            </p>

            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span className="w-2 h-2 rounded-full bg-lime"></span>
              <span>{t('tagline')}</span>
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4 border-l-2 border-lime pl-2.5">
              {t('quickNavigation')}
            </h3>

            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/about" className="hover:text-lime transition-colors">
                  {t('aboutGovernance')}
                </Link>
              </li>
              <li>
                <Link href="/about#office-bearers" className="hover:text-lime transition-colors">
                  {t('officeBearersTerm')}
                </Link>
              </li>
              <li>
                <Link href="/members" className="hover:text-lime transition-colors">
                  {t('membersDirectory')}
                </Link>
              </li>
              <li>
                <Link href="/industries" className="hover:text-lime transition-colors">
                  {t('industrialSectorsMap')}
                </Link>
              </li>
              <li>
                <Link href="/events" className="hover:text-lime transition-colors">
                  {t('eventsConclaves')}
                </Link>
              </li>
              <li>
                <Link href="/programs" className="hover:text-lime transition-colors">
                  {t('safetySkillingPrograms')}
                </Link>
              </li>
              <li>
                <Link href="/opportunities" className="hover:text-lime transition-colors">
                  {t('industrialJobVacancies')}
                </Link>
              </li>
              <li>
                <Link href="/resources" className="hover:text-lime transition-colors">
                  {t('policiesDownloads')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Membership & Support */}
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4 border-l-2 border-lime pl-2.5">
              {t('membershipSupport')}
            </h3>

            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/join" className="text-lime hover:underline font-medium">
                  {t('applyMembership')}
                </Link>
              </li>
              <li>
                <Link href="/application-status" className="hover:text-lime transition-colors">
                  {t('checkApplicationStatus')}
                </Link>
              </li>
              <li>
                <Link href="/auth" className="hover:text-lime transition-colors">
                  {t('memberPortalLogin')}
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-lime transition-colors">
                  {t('grievanceSupport')}
                </Link>
              </li>
              <li>
                <Link href="/resources" className="hover:text-lime transition-colors">
                  {t('kiadbLandGuidelines')}
                </Link>
              </li>
              <li>
                <Link href="/resources" className="hover:text-lime transition-colors">
                  {t('kspcbStandards')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Secretariat Contact */}
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4 border-l-2 border-lime pl-2.5">
              {t('secretariatOffice')}
            </h3>

            <ul className="space-y-4 text-sm text-slate-300">

              {/* Clickable Office Address */}
              {contact.address && <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-lime shrink-0 mt-1" />
                {contact.directionsUrl ? (
                  <a href={contact.directionsUrl} target="_blank" rel="noopener noreferrer" className="hover:text-lime transition-colors hover:underline" aria-label={t('openMap')} data-no-translate="true">{contact.address}</a>
                ) : <span data-no-translate="true">{contact.address}</span>}
              </li>}

              {/* Clickable Phone Numbers */}
              {phones.length > 0 && <li className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-lime shrink-0 mt-1" />
                <div className="flex flex-col gap-1">
                  {phones.map((phone: string) => <a key={phone} href={`tel:${phone.replace(/[^+\d]/g, '')}`} className="hover:text-lime transition-colors hover:underline" data-no-translate="true">{phone}</a>)}
                </div>
              </li>}

              {/* Clickable Email Addresses */}
              {emails.length > 0 && <li className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-lime shrink-0 mt-1" />
                <div className="flex flex-col gap-1">
                  {emails.map((email: string) => <a key={email} href={`mailto:${email}`} className="hover:text-lime transition-colors hover:underline break-all" data-no-translate="true">{email}</a>)}
                </div>
              </li>}

              {/* Office Timings */}
              {contact.workingHours && <li className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-lime shrink-0 mt-1" />
                <span>
                  {contact.workingHours}
                </span>
              </li>}

            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-slate-400">
          <p>
            © {new Date().getFullYear()} Harohalli Industrial Association (HIA).
            {t('allRightsReserved')}
          </p>

          <div className="flex items-center gap-6 flex-wrap justify-center">
            <Link href="/about" className="hover:text-slate-200">
              {t('governanceBylaws')}
            </Link>
            <Link href="/contact" className="hover:text-slate-200">
              {t('privacyPolicy')}
            </Link>
            <Link href="/contact" className="hover:text-slate-200">
              {t('termsOfService')}
            </Link>
            <Link href="/auth" className="text-lime hover:underline">
              {t('officerLogin')}
            </Link>
          </div>
        </div>

        <div className="mt-6 border-t border-navy-800 pt-4 text-center text-[11px] leading-relaxed text-slate-500 sm:text-xs">
          <p>© 2026 BSR IT Solutions Private Limited. Concept and Technology by BSR IT Solutions Private Limited.</p>
        </div>
      </div>
    </footer>
  );
}
