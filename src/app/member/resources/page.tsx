'use client';

import React, { useState, useEffect } from 'react';
import { FileText, Download, Lock, Calendar } from 'lucide-react';

export default function MemberResourcesPage() {
  const [resources, setResources] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchResources();
  }, []);

  const fetchResources = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/resources');
      const data = await res.json();
      if (data.resources) {
        // Show both member-only and general resources with unlocked status
        setResources(data.resources);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = (res: any) => {
    const text = `HAROHALLI INDUSTRIAL ASSOCIATION (HIA) CONFIDENTIAL REPOSITORY\nDocument: ${res.title}\nCategory: ${res.category}\nAuthorized Member Access Only`;
    const element = document.createElement('a');
    const file = new Blob([text], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = `${res.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.pdf`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <h1 className="text-2xl font-black text-navy-900 leading-tight">
          Member-Only Resources & Regulatory Files
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Exclusive documents including CETP agreements, BESCOM annual infrastructure audit reports, and legal forms.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {resources.map((res) => (
          <div
            key={res.id}
            className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between shadow-sm"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-royal-800 bg-royal-50 px-2.5 py-0.5 rounded border border-royal-200">
                  {res.category}
                </span>
                <span className="font-mono text-xs font-bold text-slate-500">{res.fileType}</span>
              </div>
              <h3 className="font-bold text-navy-900 text-sm mb-2">{res.title}</h3>
              <p className="text-xs text-slate-600 line-clamp-3 mb-4 leading-relaxed">{res.description}</p>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <span className="text-[11px] text-slate-400">
                {new Date(res.publishDate).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}
              </span>
              <button
                onClick={() => handleDownload(res)}
                className="px-4 py-1.5 bg-navy-900 hover:bg-royal-900 text-white rounded-lg text-xs font-bold flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5 text-lime" /> Download
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
