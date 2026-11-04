'use client';

import React, { useState } from 'react';
import { Send, CheckCircle2 } from 'lucide-react';
import Button from '../common/Button';
import Input from '../common/Input';
import Alert from '../common/Alert';

export interface JobApplicationFormProps {
  opportunityId: string;
  opportunityTitle: string;
  onSuccess?: () => void;
}

export const JobApplicationForm: React.FC<JobApplicationFormProps> = ({
  opportunityId,
  opportunityTitle,
  onSuccess,
}) => {
  const [formData, setFormData] = useState({
    applicantName: '',
    applicantEmail: '',
    applicantPhone: '',
    coverLetter: '',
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
      const res = await fetch(`/api/opportunities/${opportunityId}/apply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit application.');
      }

      setStatusMessage({
        type: 'success',
        text: `Your candidacy has been submitted to the recruiting team for "${opportunityTitle}".`,
      });

      setFormData({
        applicantName: '',
        applicantEmail: '',
        applicantPhone: '',
        coverLetter: '',
      });

      if (onSuccess) onSuccess();
    } catch (err: any) {
      setStatusMessage({
        type: 'error',
        text: err.message || 'Error submitting application.',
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
          title={statusMessage.type === 'success' ? 'Application Dispatched' : 'Submission Error'}
        >
          {statusMessage.text}
        </Alert>
      )}

      <Input
        label="Full Legal Name"
        required
        placeholder="e.g. Ramesh V."
        value={formData.applicantName}
        onChange={(e) => setFormData({ ...formData, applicantName: e.target.value })}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input
          label="Email Address"
          type="email"
          required
          placeholder="ramesh@example.com"
          value={formData.applicantEmail}
          onChange={(e) => setFormData({ ...formData, applicantEmail: e.target.value })}
        />
        <Input
          label="Contact Number"
          type="tel"
          required
          placeholder="+91 98765 43210"
          value={formData.applicantPhone}
          onChange={(e) => setFormData({ ...formData, applicantPhone: e.target.value })}
        />
      </div>

      <div>
        <label className="block text-sm font-semibold text-slate-700 mb-1.5">
          Cover Letter / Relevant Experience
        </label>
        <textarea
          rows={4}
          className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 bg-white placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-royal-600 focus:border-royal-600"
          placeholder="Briefly state your qualifications, industrial background, and relevant experience..."
          value={formData.coverLetter}
          onChange={(e) => setFormData({ ...formData, coverLetter: e.target.value })}
        />
      </div>

      <Button
        type="submit"
        variant="primary"
        size="lg"
        isLoading={loading}
        className="w-full"
      >
        <Send className="w-4 h-4 mr-2" />
        Submit Job Application
      </Button>
    </form>
  );
};

export default JobApplicationForm;
