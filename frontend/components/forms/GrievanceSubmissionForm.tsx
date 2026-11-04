'use client';

import React, { useState } from 'react';
import { AlertOctagon, Send } from 'lucide-react';
import Button from '../common/Button';
import Input from '../common/Input';
import Alert from '../common/Alert';

export interface GrievanceSubmissionFormProps {
  onSuccess?: (grievance: any) => void;
}

export const GrievanceSubmissionForm: React.FC<GrievanceSubmissionFormProps> = ({
  onSuccess,
}) => {
  const [formData, setFormData] = useState({
    category: 'POWER',
    priority: 'MEDIUM',
    subject: '',
    description: '',
    location: '',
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
      const res = await fetch('/api/grievances', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit grievance.');
      }

      setStatusMessage({
        type: 'success',
        text: `Industrial grievance filed successfully! Docket Number: ${data.grievance?.referenceNo || 'Pending'}. HIA Infrastructure Cell has been notified.`,
      });

      setFormData({
        category: 'POWER',
        priority: 'MEDIUM',
        subject: '',
        description: '',
        location: '',
      });

      if (onSuccess) onSuccess(data.grievance);
    } catch (err: any) {
      setStatusMessage({
        type: 'error',
        text: err.message || 'Error lodging grievance.',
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
          title={statusMessage.type === 'success' ? 'Grievance Docketed' : 'Filing Error'}
        >
          {statusMessage.text}
        </Alert>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">
            Grievance Category <span className="text-rose-500">*</span>
          </label>
          <select
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 bg-white text-sm focus:ring-2 focus:ring-royal-600 focus:outline-none"
            value={formData.category}
            onChange={(e) => setFormData({ ...formData, category: e.target.value })}
            required
          >
            <option value="POWER">BESCOM Electricity & Feeder Outage</option>
            <option value="WATER">KIADB Water Supply & Pressure Shortage</option>
            <option value="DRAINAGE">Industrial Effluent & CETP Drainage</option>
            <option value="ROADS">Internal Roads, Streetlights & Connectivity</option>
            <option value="SECURITY">Industrial Safety, Traffic & Security</option>
            <option value="GOVERNMENT">Statutory Clearances & Government Liaison</option>
            <option value="OTHER">Other Common Industrial Infrastructure</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">
            Urgency / Severity Level <span className="text-rose-500">*</span>
          </label>
          <select
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 bg-white text-sm focus:ring-2 focus:ring-royal-600 focus:outline-none"
            value={formData.priority}
            onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
            required
          >
            <option value="LOW">Low (Routine maintenance observation)</option>
            <option value="MEDIUM">Medium (Affecting partial operations)</option>
            <option value="HIGH">High (Critical production halt / outage)</option>
            <option value="EMERGENCY">Emergency (Hazard, fire or severe safety risk)</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input
          label="Subject / Headline"
          required
          placeholder="e.g. 11kV Feeder Tripping along 2nd Cross Road"
          value={formData.subject}
          onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
        />
        <Input
          label="Specific Location / Landmark"
          required
          placeholder="e.g. Plot 42-B, Harohalli Phase 2"
          value={formData.location}
          onChange={(e) => setFormData({ ...formData, location: e.target.value })}
        />
      </div>

      <div>
        <label className="block text-sm font-semibold text-slate-700 mb-1.5">
          Detailed Technical Description <span className="text-rose-500">*</span>
        </label>
        <textarea
          rows={4}
          required
          className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 bg-white placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-royal-600 focus:border-royal-600"
          placeholder="Describe the nature of the issue, duration, affected machinery or facilities, and any prior communication with authorities..."
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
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
        Lodge Industrial Grievance
      </Button>
    </form>
  );
};

export default GrievanceSubmissionForm;
