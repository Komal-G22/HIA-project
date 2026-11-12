
import React from 'react';
import Link from 'next/link';
import {
  Building2,
  MapPin,
  Phone,
  Mail,
  Clock,
} from 'lucide-react';

export default function Footer() {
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
              The apex representative body representing 450+ micro,
              small, medium, and heavy industries in KIADB Harohalli
              Industrial Area, Ramanagara District.
            </p>

            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span className="w-2 h-2 rounded-full bg-lime"></span>
              <span>Building a Stronger Harohalli Industrial Community</span>
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4 border-l-2 border-lime pl-2.5">
              Quick Navigation
            </h3>

            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/about" className="hover:text-lime transition-colors">
                  About HIA & Governance
                </Link>
              </li>
              <li>
                <Link href="/about#office-bearers" className="hover:text-lime transition-colors">
                  Office Bearers (2026–2028)
                </Link>
              </li>
              <li>
                <Link href="/members" className="hover:text-lime transition-colors">
                  Members Directory
                </Link>
              </li>
              <li>
                <Link href="/industries" className="hover:text-lime transition-colors">
                  Industrial Sectors & Map
                </Link>
              </li>
              <li>
                <Link href="/events" className="hover:text-lime transition-colors">
                  Events & Conclaves
                </Link>
              </li>
              <li>
                <Link href="/programs" className="hover:text-lime transition-colors">
                  Safety & Skilling Programs
                </Link>
              </li>
              <li>
                <Link href="/opportunities" className="hover:text-lime transition-colors">
                  Industrial Job Vacancies
                </Link>
              </li>
              <li>
                <Link href="/resources" className="hover:text-lime transition-colors">
                  Policies & Downloads
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Membership & Support */}
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4 border-l-2 border-lime pl-2.5">
              Membership & Helpdesk
            </h3>

            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/join" className="text-lime hover:underline font-medium">
                  Apply for HIA Membership
                </Link>
              </li>
              <li>
                <Link href="/application-status" className="hover:text-lime transition-colors">
                  Check Application Status
                </Link>
              </li>
              <li>
                <Link href="/auth" className="hover:text-lime transition-colors">
                  Member Portal Login
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-lime transition-colors">
                  Grievance & Support Desk
                </Link>
              </li>
              <li>
                <Link href="/resources" className="hover:text-lime transition-colors">
                  KIADB Land Guidelines
                </Link>
              </li>
              <li>
                <Link href="/resources" className="hover:text-lime transition-colors">
                  KSPCB Effluent Standards
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Secretariat Contact */}
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4 border-l-2 border-lime pl-2.5">
              HIA Secretariat Office
            </h3>

            <ul className="space-y-4 text-sm text-slate-300">

              {/* Clickable Office Address */}
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-lime shrink-0 mt-1" />
                <a
                  href="https://www.google.com/maps/search/?api=1&query=HIA+Administrative+Centre%2C+Plot+No.+1%2C+2nd+Phase+Main+Spine+Road%2C+KIADB+Harohalli+Industrial+Area%2C+Ramanagara+District%2C+Karnataka+562112"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-lime transition-colors hover:underline"
                  aria-label="Open HIA office address in Google Maps"
                >
                  HIA Administrative Centre, Plot No. 1,
                  2nd Phase Main Spine Road, KIADB Harohalli
                  Industrial Area, Ramanagara District,
                  Karnataka – 562112
                </a>
              </li>

              {/* Clickable Phone Numbers */}
              <li className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-lime shrink-0 mt-1" />
                <div className="flex flex-col gap-1">
                  <a
                    href="tel:+918027825000"
                    className="hover:text-lime transition-colors hover:underline"
                    aria-label="Call HIA Secretariat at 080 2782 5000"
                  >
                    +91 80 2782 5000
                  </a>

                  <a
                    href="tel:+919845012345"
                    className="hover:text-lime transition-colors hover:underline"
                    aria-label="Call HIA Secretariat at 98450 12345"
                  >
                    +91 98450 12345
                  </a>
                </div>
              </li>

              {/* Clickable Email Addresses */}
              <li className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-lime shrink-0 mt-1" />
                <div className="flex flex-col gap-1">
                  <a
                    href="mailto:info@harohalli-ia.org"
                    className="hover:text-lime transition-colors hover:underline break-all"
                  >
                    info@harohalli-ia.org
                  </a>

                  <a
                    href="mailto:secretariat@hia.org"
                    className="hover:text-lime transition-colors hover:underline break-all"
                  >
                    secretariat@hia.org
                  </a>
                </div>
              </li>

              {/* Office Timings */}
              <li className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-lime shrink-0 mt-1" />
                <span>
                  Mon – Sat: 9:30 AM – 5:30 PM (2nd Sat Holiday)
                </span>
              </li>

            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-slate-400">
          <p>
            © {new Date().getFullYear()} Harohalli Industrial Association (HIA).
            All rights reserved.
          </p>

          <div className="flex items-center gap-6 flex-wrap justify-center">
            <Link href="/about" className="hover:text-slate-200">
              Governance & Bylaws
            </Link>
            <Link href="/contact" className="hover:text-slate-200">
              Privacy Policy
            </Link>
            <Link href="/contact" className="hover:text-slate-200">
              Terms of Service
            </Link>
            <Link href="/auth" className="text-lime hover:underline">
              Officer Login
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}