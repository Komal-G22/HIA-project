'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { CompanyLogo } from '@/frontend/components/company/CompanyProfileHeader';
import {
  Users,
  Search,
  Send,
  Mail,
  MapPin,
  FileText,
  Phone,
  CheckCircle2,
  AlertCircle,
  X,
  Layers,
  Wrench,
  Truck,
  ArrowRight,
} from 'lucide-react';

export default function MemberNetworkingPage() {
  const [activeTab, setActiveTab] = useState<'partners' | 'suppliers' | 'inbox' | 'sent'>('partners');
  const [partners, setPartners] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [inbox, setInbox] = useState<any[]>([]);
  const [sent, setSent] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  // Inquiry Modal State
  const [inquiryModalOpen, setInquiryModalOpen] = useState(false);
  const [selectedRecipient, setSelectedRecipient] = useState<any>(null);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [attachmentFileName, setAttachmentFileName] = useState('');
  const [sending, setSending] = useState(false);
  const [sendSuccess, setSendSuccess] = useState(false);

  useEffect(() => {
    fetchTabData();
  }, [activeTab]);

  const fetchTabData = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/networking?tab=${activeTab}`);
      const result = await res.json();
      if (result.success && result.data) {
        if (activeTab === 'partners') setPartners(result.data.partners || []);
        if (activeTab === 'suppliers') setSuppliers(result.data.suppliers || []);
        if (activeTab === 'inbox') setInbox(result.data.inbox || []);
        if (activeTab === 'sent') setSent(result.data.sent || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenSendModal = (recipient: any) => {
    setSelectedRecipient(recipient);
    setSubject('');
    setMessage('');
    setSendSuccess(false);
    setInquiryModalOpen(true);
  };

  const handleSendInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRecipient) return;
    setSending(true);

    try {
      const res = await fetch('/api/networking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipientCompanyId: selectedRecipient.id,
          subject,
          message,
          attachmentUrl: attachmentFileName ? `/uploads/${attachmentFileName}` : null,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setSendSuccess(true);
        if (activeTab === 'sent') fetchTabData();
      } else {
        alert(data.error || 'Failed to send inquiry');
      }
    } catch (err: any) {
      alert(err.message || 'Error occurred');
    } finally {
      setSending(false);
    }
  };

  const filteredPartners = partners.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sector.toLowerCase().includes(search.toLowerCase()) ||
      p.productsServices.toLowerCase().includes(search.toLowerCase())
  );

  const filteredSuppliers = suppliers.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.category.toLowerCase().includes(search.toLowerCase()) ||
      s.products.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2 h-2 rounded-full bg-lime"></span>
              <span className="text-xs font-bold uppercase tracking-wider text-royal-800">
                Members-Only B2B Corridor
              </span>
            </div>
            <h1 className="text-2xl font-black text-navy-900 leading-tight">
              Member Networking & Vendor Hub
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Connect directly with authorized plant heads, send private RFQs, and discover Harohalli industrial vendors.
            </p>
          </div>
        </div>

        {/* Tab Controls */}
        <div className="flex flex-wrap gap-2 pt-6 mt-6 border-t border-slate-100">
          <button
            onClick={() => setActiveTab('partners')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
              activeTab === 'partners'
                ? 'bg-navy-900 text-white shadow'
                : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            🏢 Business Partner Discovery
          </button>
          <button
            onClick={() => setActiveTab('suppliers')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
              activeTab === 'suppliers'
                ? 'bg-navy-900 text-white shadow'
                : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            🔧 Supplier & Vendor Directory
          </button>
          <button
            onClick={() => setActiveTab('inbox')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
              activeTab === 'inbox'
                ? 'bg-navy-900 text-white shadow'
                : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            📥 Received Inquiries ({inbox.length})
          </button>
          <button
            onClick={() => setActiveTab('sent')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
              activeTab === 'sent'
                ? 'bg-navy-900 text-white shadow'
                : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            📤 Sent RFQs ({sent.length})
          </button>
        </div>
      </div>

      {/* SEARCH BAR (For Partners and Suppliers) */}
      {(activeTab === 'partners' || activeTab === 'suppliers') && (
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-7 top-6" />
          <input
            type="text"
            placeholder={
              activeTab === 'partners'
                ? 'Search member manufacturers by capabilities, sector, or name...'
                : 'Search verified suppliers by product, hardware, or service...'
            }
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-royal-700"
          />
        </div>
      )}

      {/* CONTENT SECTIONS */}
      {loading ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-slate-200">
          <div className="animate-spin rounded-full h-8 w-8 border-4 border-royal-700 border-t-transparent mx-auto mb-3"></div>
          <p className="text-xs font-semibold text-slate-600">Loading networking data...</p>
        </div>
      ) : activeTab === 'partners' ? (
        /* PARTNER DISCOVERY */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPartners.map((company) => (
            <div
              key={company.id}
              className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between shadow-sm card-hover-effect"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="font-mono text-xs font-bold text-royal-800 bg-royal-50 px-2.5 py-0.5 rounded border border-royal-200" data-no-translate="true">
                    {company.membershipNo}
                  </span>
                  <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded truncate max-w-[130px]">
                    {company.sector}
                  </span>
                </div>

                <div className="mb-2 flex min-w-0 items-center gap-3">
                  <CompanyLogo company={company} size="sm" />
                  <h3 className="min-w-0 break-words font-bold text-base text-navy-900" data-no-translate="true">{company.name}</h3>
                </div>
                <p className="text-xs text-slate-500 mb-3 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-royal-700 shrink-0" />
                  <span className="truncate" data-no-translate="true">{company.address}</span>
                </p>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs text-slate-600 mb-4">
                  <strong className="text-navy-900 block mb-1">Capabilities & Products:</strong>
                  <p className="line-clamp-2">{company.productsServices}</p>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <Link
                  href={`/members/${company.id}`}
                  className="text-xs font-bold text-slate-500 hover:text-navy-900"
                >
                  View Profile
                </Link>
                <button
                  onClick={() => handleOpenSendModal(company)}
                  className="px-3.5 py-1.5 bg-navy-900 hover:bg-royal-900 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow"
                >
                  <Send className="w-3 h-3 text-lime" />
                  Send RFQ / Inquiry
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : activeTab === 'suppliers' ? (
        /* SUPPLIER DIRECTORY */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredSuppliers.map((sup) => (
            <div
              key={sup.id}
              className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between shadow-sm card-hover-effect"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded border border-emerald-200">
                    Verified Vendor
                  </span>
                  <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                    {sup.category}
                  </span>
                </div>

                <h3 className="font-bold text-navy-900 text-base mb-1">{sup.name}</h3>
                <p className="text-xs text-slate-500 mb-3">{sup.location}</p>

                <div className="space-y-2 text-xs text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-100 mb-4">
                  <div>
                    <strong className="text-navy-900">Products:</strong> {sup.products}
                  </div>
                  <div>
                    <strong className="text-navy-900">Services:</strong> {sup.services}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-500 font-mono">{sup.contactPhone}</span>
                <a
                  href={`mailto:${sup.contactEmail}`}
                  className="px-3 py-1.5 bg-royal-700 hover:bg-royal-800 text-white font-bold rounded-lg text-xs"
                >
                  Contact Supplier
                </a>
              </div>
            </div>
          ))}
        </div>
      ) : activeTab === 'inbox' ? (
        /* INBOX */
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          {inbox.length === 0 ? (
            <div className="p-12 text-center text-xs text-slate-500">
              Your company has not received any B2B inquiries yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {inbox.map((item) => (
                <div key={item.id} className="p-6 hover:bg-slate-50/60 transition-colors">
                  <div className="flex justify-between items-start gap-4 mb-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-royal-700 bg-royal-50 px-2 py-0.5 rounded">
                        From: {item.senderCompany?.name} ({item.senderCompany?.membershipNo})
                      </span>
                      <h4 className="font-bold text-navy-900 text-sm mt-1">{item.subject}</h4>
                    </div>
                    <span className="text-xs text-slate-400 whitespace-nowrap">
                      {new Date(item.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line bg-slate-50 p-3 rounded-lg border border-slate-100">
                    {item.message}
                  </p>
                  <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                    <span>Contact: {item.senderCompany?.contactEmail}</span>
                    <button
                      onClick={() => handleOpenSendModal(item.senderCompany)}
                      className="text-royal-700 font-bold hover:underline"
                    >
                      Reply to {item.senderCompany?.name} →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* SENT INQUIRIES */
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          {sent.length === 0 ? (
            <div className="p-12 text-center text-xs text-slate-500">
              You have not sent any outbound RFQs to member industries.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {sent.map((item) => (
                <div key={item.id} className="p-6 hover:bg-slate-50/60 transition-colors">
                  <div className="flex justify-between items-start gap-4 mb-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-royal-700 bg-royal-50 px-2 py-0.5 rounded">
                        To: {item.recipientCompany?.name} ({item.recipientCompany?.membershipNo})
                      </span>
                      <h4 className="font-bold text-navy-900 text-sm mt-1">{item.subject}</h4>
                    </div>
                    <span className="text-xs text-slate-400 whitespace-nowrap">
                      {new Date(item.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line bg-slate-50 p-3 rounded-lg border border-slate-100">
                    {item.message}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SEND INQUIRY MODAL */}
      {inquiryModalOpen && selectedRecipient && (
        <div className="fixed inset-0 z-50 bg-navy-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-200 relative">
            <button
              onClick={() => setInquiryModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>

            {sendSuccess ? (
              <div className="text-center py-6">
                <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold text-navy-900 mb-2">B2B Inquiry Sent!</h3>
                <p className="text-xs text-slate-600 mb-6">
                  Your business inquiry has been delivered directly to {selectedRecipient.name}’s member dashboard inbox.
                </p>
                <button
                  onClick={() => setInquiryModalOpen(false)}
                  className="px-6 py-2.5 bg-navy-900 text-white rounded-xl text-xs font-bold"
                >
                  Close
                </button>
              </div>
            ) : (
              <div>
                <h3 className="text-lg font-bold text-navy-900 mb-1">
                  Send B2B Inquiry to {selectedRecipient.name}
                </h3>
                <p className="text-xs text-slate-500 mb-5">
                  Sector: {selectedRecipient.sector} • Membership No: {selectedRecipient.membershipNo}
                </p>

                <form onSubmit={handleSendInquiry} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Inquiry Subject *</label>
                    <input
                      type="text"
                      required
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="e.g. Request for Quote: Machining Capacity for 4-axis VMC"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-royal-700"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Message / Requirements *</label>
                    <textarea
                      required
                      rows={5}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Detail batch sizes, drawings, material specifications, or procurement questions..."
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-royal-700"
                    ></textarea>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Optional CAD Drawing / Specification</label>
                    <input
                      type="file"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          setAttachmentFileName(e.target.files[0].name);
                        }
                      }}
                      className="text-xs text-slate-500"
                    />
                  </div>

                  <div className="pt-2 flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setInquiryModalOpen(false)}
                      className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={sending}
                      className="px-6 py-2.5 bg-navy-900 hover:bg-royal-900 text-white font-bold text-xs rounded-xl shadow disabled:opacity-50 flex items-center gap-1.5"
                    >
                      {sending ? 'Sending...' : 'Send Inquiry'}
                      <Send className="w-3.5 h-3.5 text-lime" />
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
