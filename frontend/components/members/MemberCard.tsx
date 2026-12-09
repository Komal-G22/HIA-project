import React from 'react';
import Link from 'next/link';
import { Building2, MapPin, Phone, Mail, Globe, ArrowRight } from 'lucide-react';
import Badge from '../common/Badge';
import Button from '../common/Button';

export interface MemberCardProps {
  id: string;
  name: string;
  membershipNo: string | null;
  sector: string;
  productsServices?: string;
  address: string;
  contactEmail?: string;
  contactPhone?: string;
  website?: string | null;
}

export const MemberCard: React.FC<MemberCardProps> = ({
  id,
  name,
  membershipNo,
  sector,
  productsServices,
  address,
  contactEmail,
  contactPhone,
  website,
}) => {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="w-12 h-12 rounded-xl bg-navy-50 text-navy-900 flex items-center justify-center shrink-0">
            <Building2 className="w-6 h-6" />
          </div>
          <Badge variant="success">
            {membershipNo ? (
              <span data-no-translate="true">{membershipNo}</span>
            ) : (
              'HIA Active Member'
            )}
          </Badge>
        </div>

        <div>
          <span className="text-xs font-semibold text-royal-700 uppercase tracking-wider">
            {sector}
          </span>
          <h3 className="text-lg font-bold text-navy-900 leading-snug mt-0.5" data-no-translate="true">
            {name}
          </h3>
        </div>

        {productsServices && (
          <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
            {productsServices}
          </p>
        )}

        <div className="pt-3 border-t border-slate-100 text-xs text-slate-500 space-y-1.5">
          <p className="flex items-center gap-2 truncate">
            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate" data-no-translate="true">{address}</span>
          </p>
          {contactPhone && (
            <p className="flex items-center gap-2">
              <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span data-no-translate="true">{contactPhone}</span>
            </p>
          )}
        </div>
      </div>

      <div className="pt-6 flex items-center gap-2">
        <Link href={`/members/${id}`} className="flex-1">
          <Button variant="primary" size="sm" className="w-full">
            View Company Profile
            <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
          </Button>
        </Link>
        {website && (
          <a
            href={website.startsWith('http') ? website : `https://${website}`}
            target="_blank"
            rel="noopener noreferrer"
            className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:text-royal-700 hover:bg-slate-50 transition-colors"
            title="Visit Website"
          >
            <Globe className="w-4 h-4" />
          </a>
        )}
      </div>
    </div>
  );
};

export default MemberCard;
