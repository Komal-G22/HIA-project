'use client';

import React, { useState } from 'react';
import { CreditCard, Download, CheckCircle2, ShieldCheck, FileText } from 'lucide-react';

export default function MemberPaymentsPage() {
  const [invoices] = useState([
    {
      id: 'INV-2026-0042',
      description: 'Annual HIA Enterprise Membership Fee (2026–2027)',
      amount: 15000,
      date: '10-Apr-2026',
      method: 'Corporate Net Banking (Verified)',
      status: 'PAID',
    },
    {
      id: 'INV-2026-0819',
      description: 'Industrial Safety & Compliance Workshop (2 Participants)',
      amount: 2000,
      date: '28-Oct-2026',
      method: 'Online Card Payment (Verified)',
      status: 'PAID',
    },
  ]);

  const handleDownloadInvoice = (inv: any) => {
    const text = `HAROHALLI INDUSTRIAL ASSOCIATION (HIA)\nTAX INVOICE & PAYMENT RECEIPT\n----------------------------------------\nReceipt No: ${inv.id}\nDate: ${inv.date}\nParticulars: ${inv.description}\nAmount: INR ${inv.amount.toLocaleString('en-IN')}\nPayment Status: COMPLETED / VERIFIED (${inv.method})\n----------------------------------------\nHIA Secretariat, Plot No. 1, 2nd Phase KIADB Harohalli.`;
    const element = document.createElement('a');
    const file = new Blob([text], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = `${inv.id}.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <h1 className="text-2xl font-black text-navy-900 leading-tight">
          Payment History & Receipts
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Review all verified membership dues and conference participation fee receipts.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-[11px] font-bold text-navy-900 uppercase border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Receipt No.</th>
                <th className="py-3 px-4">Description</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Payment Method</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Invoice</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="py-3.5 px-4 font-mono font-bold text-royal-800">{inv.id}</td>
                  <td className="py-3.5 px-4 font-semibold text-navy-900">{inv.description}</td>
                  <td className="py-3.5 px-4 text-slate-500">{inv.date}</td>
                  <td className="py-3.5 px-4 font-mono font-bold text-navy-900">
                    ₹{inv.amount.toLocaleString('en-IN')}
                  </td>
                  <td className="py-3.5 px-4 text-slate-600">{inv.method}</td>
                  <td className="py-3.5 px-4">
                    <span className="inline-flex items-center gap-1 font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 text-[10px]">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" /> {inv.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      onClick={() => handleDownloadInvoice(inv)}
                      className="inline-flex items-center gap-1 text-royal-700 font-bold hover:underline"
                    >
                      <Download className="w-3.5 h-3.5" /> Receipt
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
