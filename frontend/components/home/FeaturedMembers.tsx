import React from 'react';
import Link from 'next/link';
import { Building2, ArrowRight } from 'lucide-react';
import Button from '../common/Button';
import Badge from '../common/Badge';

export interface CompanyItem {
  id: string;
  name: string;
  membershipNo: string | null;
  sector: string;
  address: string;
}

export interface FeaturedMembersProps {
  companies: CompanyItem[];
}

export const FeaturedMembers: React.FC<FeaturedMembersProps> = ({ companies }) => {
  return (
    <div className="py-16 bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 gap-4">
          <div>
            <Badge variant="outline" className="mb-2">
              Industrial Roster
            </Badge>
            <h2 className="text-3xl font-black text-navy-900 tracking-tight">
              Prominent Harohalli Enterprises
            </h2>
            <p className="text-slate-600 mt-2">
              Leading manufacturing, automotive, and technology enterprises operating in KIADB Harohalli.
            </p>
          </div>
          <Link href="/members">
            <Button variant="outline" size="sm">
              Search All 450+ Members
              <ArrowRight className="w-4 h-4 ml-1.5" />
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {companies.map((company) => (
            <Link
              key={company.id}
              href={`/members/${company.id}`}
              className="p-5 rounded-xl border border-slate-200 hover:border-royal-500 hover:shadow-md transition-all group flex items-start gap-4"
            >
              <div className="w-12 h-12 rounded-xl bg-navy-50 text-navy-900 group-hover:bg-royal-700 group-hover:text-white transition-colors flex items-center justify-center shrink-0">
                <Building2 className="w-6 h-6" />
              </div>
              <div className="overflow-hidden">
                <span className="font-mono text-[10px] uppercase font-bold text-royal-700">
                  {company.membershipNo ? (
                    <span data-no-translate="true">{company.membershipNo}</span>
                  ) : (
                    'HIA Registered'
                  )}
                </span>
                <h4 className="font-bold text-navy-900 group-hover:text-royal-700 transition-colors truncate" data-no-translate="true">
                  {company.name}
                </h4>
                <p className="text-xs text-slate-500 truncate mt-0.5">{company.sector}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
};

export default FeaturedMembers;
