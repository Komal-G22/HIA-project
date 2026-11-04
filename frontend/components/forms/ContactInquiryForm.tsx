'use client';

import React, { useState } from 'react';
import { Send, CheckCircle2, AlertCircle } from 'lucide-react';
import Button from '../common/Button';
import Input from '../common/Input';
import Alert from '../common/Alert';

export interface ContactInquiryFormProps {
  initialCategory?: string;
  onSuccess?: () => void;
}

export const ContactInquiryForm: React.FC<ContactInquiryFormProps> = ({
  initialCategory = 'GENERAL',
  onSuccess,
}) => {
  const [formData, setFormData] = useState({
    fullName: '',
    companyName: '',
    userType: 'NON_MEMBER',
    email: '',
    phone: '',
    category: initialCategory,
    subject: '',
    message: '',
  });

  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setStatusMessage(null);

    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit inquiry.');
      }

      setStatusMessage({
        type: 'success',
        text: `Your inquiry has been submitted successfully! Reference ticket: ${data.inquiry?.inquiryNumber || 'Recorded'}. Our secretariat will follow up with you shortly.`,
      });

      setFormData({
        fullName: '',
        companyName: '',
        userType: 'NON_MEMBER',
        email: '',
        phone: '',
        category: initialCategory,
        subject: '',
        message: '',
      });

      if (onSuccess) onSuccess();
    } catch (err: any) {
      setStatusMessage({
        type: 'error',
        text: err.message || 'An unexpected error occurred.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {statusMessage && (
        <Alert
          variant={statusMessage.type === 'success' ? 'success' : 'error'}
          title={statusMessage.type === 'success' ? 'Inquiry Dispatched' : 'Submission Error'}
        >
          {statusMessage.text}
        </Alert>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input
          label="Full Name"
          required
          placeholder="e.g. Anand Murthy"
          value={formData.fullName}
          onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
        />
        <Input
          label="Company / Enterprise Name"
          placeholder="e.g. Apex Engineering Ltd."
          value={formData.companyName}
          onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">
            Stakeholder Category <span className="text-rose-500">*</span>
          </label>
          <select
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 bg-white text-sm focus:ring-2 focus:ring-royal-600 focus:outline-none"
            value={formData.userType}
            onChange={(e) => setFormData({ ...formData, userType: e.target.value })}
            required
          >
            <option value="MEMBER">HIA Active Member</option>
            <option value="NON_MEMBER">Non-Member Industry / Visitor</option>
            <option value="BUSINESS">Prospective Investor / Vendor</option>
            <option value="GOVERNMENT">Government / Statutory Authority</option>
          </select>
        </div>

        <Input
          label="Email Address"
          type="email"
          required
          placeholder="office@example.com"
          value={formData.email}
          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
        />

        <Input
          label="Phone / Mobile"
          type="tel"
          placeholder="+91 98765 43210"
          value={formData.phone}
          onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">
            Inquiry Department <span className="text-rose-500">*</span>
          </label>
          <select
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 bg-white text-sm focus:ring-2 focus:ring-royal-600 focus:outline-none"
            value={formData.category}
            onChange={(e) => setFormData({ ...formData, category: e.target.value })}
            required
          >
            <option value="GENERAL">General Inquiries & Secretariat</option>
            <option value="MEMBERSHIP">Membership Eligibility & Applications</option>
            <option value="EVENTS">Events, Seminars & Workshops</option>
            <option value="BUSINESS">Industrial Infrastructure & Business Support</option>
            <option value="GRIEVANCE">Industrial Grievance & Technical Support</option>
          </select>
        </div>

        <Input
          label="Subject"
          required
          placeholder="Brief summary of your inquiry"
          value={formData.subject}
          onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
        />
      </div>

      <div>
        <label className="block text-sm font-semibold text-slate-700 mb-1.5">
          Detailed Message <span className="text-rose-500">*</span>
        </label>
        <textarea
          rows={4}
          required
          className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 bg-white placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-royal-600 focus:border-royal-600"
          placeholder="Please write down your requirements or query with specific details..."
          value={formData.message}
          onChange={(e) => setFormData({ ...formData, message: e.target.value })}
        />
      </div>

      <Button
        type="submit"
        variant="primary"
        size="lg"
        isLoading={loading}
        className="w-full sm:w-auto"
      >
        <Send className="w-4 h-4 mr-2" />
        Submit Official Inquiry
      </Button>
    </form>
  );
};

export default ContactInquiryForm;
