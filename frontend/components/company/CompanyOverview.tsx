'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import SafeImage from '../common/SafeImage';
import { Building2, Calendar, Globe, Mail, MapPin, Phone, Users, Factory, Pencil, Image as ImageIcon, Briefcase } from 'lucide-react';
import type { CompanyProfile } from './CompanyProfileHeader';

function Card({
  title,
  children,
  action,
}: {
  title: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-base font-bold text-navy-900">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function EmptyHint({ text, canEdit, onEdit }: { text: string; canEdit: boolean; onEdit?: () => void }) {
  if (!canEdit) return <p className="text-sm text-slate-400">Not added yet.</p>;
  return (
    <button
      type="button"
      onClick={onEdit}
      className="flex w-full items-center gap-2 rounded-xl border border-dashed border-slate-300 px-4 py-3 text-left text-sm text-slate-500 hover:border-royal-400 hover:text-royal-700"
    >
      <Pencil className="h-4 w-4 shrink-0" /> {text}
    </button>
  );
}

function ExpandableText({ text }: { text: string }) {
  const [expanded, setExpanded] = useState(false);
  const long = text.length > 420;
  return (
    <div>
      <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
        {long && !expanded ? `${text.slice(0, 420).trimEnd()}…` : text}
      </p>
      {long && (
        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          className="mt-2 text-sm font-semibold text-royal-700 hover:underline"
        >
          {expanded ? 'Show less' : 'Read more'}
        </button>
      )}
    </div>
  );
}

/** Splits "Valves, pumps; castings" or one-per-line text into chips. */
function toChips(text: string): string[] {
  const parts = text
    .split(/\n|;|,(?![^()]*\))/)
    .map((part) => part.replace(/^[-•*\s]+/, '').trim())
    .filter(Boolean);
  return parts.length > 1 && parts.every((part) => part.length <= 60) ? parts : [];
}

export default function CompanyOverview({
  company,
  canEdit,
  onEdit,
  aside,
}: {
  company: CompanyProfile;
  canEdit: boolean;
  onEdit?: () => void;
  /** Extra cards for the right column (e.g. a contact call-to-action). */
  aside?: React.ReactNode;
}) {
  const [activeImage, setActiveImage] = useState<number | null>(null);
  const productChips = toChips(company.productsServices || '');
  const editAction = canEdit ? (
    <button
      type="button"
      onClick={onEdit}
      className="inline-flex items-center gap-1 text-xs font-semibold text-royal-700 hover:underline"
      aria-label="Edit"
    >
      <Pencil className="h-3.5 w-3.5" /> Edit
    </button>
  ) : undefined;

  const details = [
    { icon: Factory, label: 'Industry', value: company.sector },
    { icon: Calendar, label: 'Established', value: company.establishedYear },
    { icon: Users, label: 'Company size', value: company.employeeCount && `${company.employeeCount} employees` },
    { icon: Building2, label: 'Membership', value: company.membershipNo },
  ].filter((item) => item.value);

  const contacts = [
    { icon: MapPin, label: 'Address', value: company.address },
    company.website && { icon: Globe, label: 'Website', value: company.website, href: company.website },
    company.contactEmail && {
      icon: Mail,
      label: 'Email',
      value: company.contactEmail,
      href: `mailto:${company.contactEmail}`,
    },
    company.contactPhone && {
      icon: Phone,
      label: 'Phone',
      value: company.contactPhone,
      href: `tel:${company.contactPhone.replace(/\s/g, '')}`,
    },
  ].filter(Boolean) as Array<{ icon: typeof MapPin; label: string; value: string; href?: string }>;

  const gallery = company.gallery || [];

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <Card title={`About ${company.name}`} action={editAction}>
          {company.overview ? (
            <p className="text-sm sm:text-base font-medium leading-relaxed text-navy-900">{company.overview}</p>
          ) : (
            <EmptyHint text="Add a short introduction about your company" canEdit={canEdit} onEdit={onEdit} />
          )}
          {company.description && (
            <div className="mt-4 border-t border-slate-100 pt-4">
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">Company description</h3>
              <ExpandableText text={company.description} />
            </div>
          )}
          {!company.description && canEdit && (
            <div className="mt-4">
              <EmptyHint text="Add a detailed company description" canEdit={canEdit} onEdit={onEdit} />
            </div>
          )}
        </Card>

        <Card title="Products and services" action={editAction}>
          {productChips.length > 0 ? (
            <ul className="flex flex-wrap gap-2">
              {productChips.map((chip) => (
                <li
                  key={chip}
                  className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700"
                >
                  {chip}
                </li>
              ))}
            </ul>
          ) : company.productsServices ? (
            <ExpandableText text={company.productsServices} />
          ) : (
            <EmptyHint text="List the products and services you offer" canEdit={canEdit} onEdit={onEdit} />
          )}
        </Card>

        {(gallery.length > 0 || canEdit) && (
          <Card title="Company photos" action={gallery.length > 0 ? editAction : undefined}>
            {gallery.length > 0 ? (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {gallery.map((image, index) => (
                  <li key={image.url}>
                    <button
                      type="button"
                      onClick={() => setActiveImage(index)}
                      className="group block w-full overflow-hidden rounded-xl border border-slate-200 text-left"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <SafeImage
                        src={image.url}
                        alt={image.caption || `${company.name} photo ${index + 1}`}
                        className="aspect-[4/3] w-full bg-white object-contain p-1 transition-transform group-hover:scale-105"
                      />
                    </button>
                    {image.caption && <p className="mt-1 truncate text-xs text-slate-500">{image.caption}</p>}
                  </li>
                ))}
              </ul>
            ) : (
              <button
                type="button"
                onClick={onEdit}
                className="flex w-full flex-col items-center gap-2 rounded-xl border border-dashed border-slate-300 py-8 text-sm text-slate-500 hover:border-royal-400 hover:text-royal-700"
              >
                <ImageIcon className="h-6 w-6" /> Add photos of your factory, products or team
              </button>
            )}
          </Card>
        )}

        {company.opportunities && company.opportunities.length > 0 && (
          <Card title={`Open opportunities at ${company.name}`}>
            <ul className="divide-y divide-slate-100">
              {company.opportunities.map((opp) => (
                <li key={opp.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-navy-900">{opp.title}</p>
                    <p className="text-xs text-slate-500">
                      {opp.location} · {opp.employmentType}
                    </p>
                  </div>
                  <Link
                    href={`/opportunities/${opp.id}`}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full border border-royal-700 px-3 py-1 text-xs font-bold text-royal-700 hover:bg-royal-50"
                  >
                    <Briefcase className="h-3.5 w-3.5" /> View
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>

      <div className="space-y-6">
        <Card title="Business details" action={editAction}>
          <dl className="space-y-3">
            {details.map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex items-start gap-3">
                <Icon className="mt-0.5 h-4 w-4 shrink-0 text-royal-700" />
                <div className="min-w-0">
                  <dt className="text-xs text-slate-500">{label}</dt>
                  <dd className="text-sm font-semibold text-navy-900 break-words" data-no-translate="true">
                    {value}
                  </dd>
                </div>
              </div>
            ))}
          </dl>
        </Card>

        <Card title="Location and contact" action={editAction}>
          <dl className="space-y-3">
            {contacts.map(({ icon: Icon, label, value, href }) => (
              <div key={label} className="flex items-start gap-3">
                <Icon className="mt-0.5 h-4 w-4 shrink-0 text-royal-700" />
                <div className="min-w-0">
                  <dt className="text-xs text-slate-500">{label}</dt>
                  <dd className="text-sm text-navy-900 break-words" data-no-translate="true">
                    {href ? (
                      <a
                        href={href}
                        className="font-semibold text-royal-700 hover:underline"
                        {...(href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                      >
                        {value}
                      </a>
                    ) : (
                      value
                    )}
                  </dd>
                </div>
              </div>
            ))}
          </dl>
          {company.address && (
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(company.address)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-royal-700 hover:underline"
            >
              <MapPin className="h-3.5 w-3.5" /> View on map
            </a>
          )}
        </Card>

        {aside}
      </div>

      {activeImage !== null && gallery[activeImage] && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-4"
          onClick={() => setActiveImage(null)}
          role="dialog"
          aria-label="Company photo"
        >
          <figure className="max-h-full max-w-4xl" onClick={(event) => event.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <SafeImage src={gallery[activeImage].url} alt={gallery[activeImage].caption || `${company.name} company photo`} className="max-h-[80vh] rounded-xl" />
            {gallery[activeImage].caption && (
              <figcaption className="mt-2 text-center text-sm text-white">{gallery[activeImage].caption}</figcaption>
            )}
            <button
              type="button"
              onClick={() => setActiveImage(null)}
              className="mx-auto mt-3 block rounded-full bg-white px-4 py-1.5 text-xs font-bold text-navy-900"
            >
              Close
            </button>
          </figure>
        </div>
      )}
    </div>
  );
}
