'use client';

import React, { useState } from 'react';
import { Users, CheckCircle, AlertCircle, ShieldCheck } from 'lucide-react';
import Button from '../common/Button';
import Input from '../common/Input';
import Alert from '../common/Alert';
import { formatCurrency } from '@/lib/shared/utils';

export interface ParticipantField {
  name: string;
  email: string;
  phone: string;
  designation: string;
}

export interface EventRegistrationFormProps {
  eventId: string;
  eventTitle: string;
  registrationFee: number;
  maxParticipantsPerCompany?: number;
  onSuccess?: () => void;
  onCancel?: () => void;
}

export const EventRegistrationForm: React.FC<EventRegistrationFormProps> = ({
  eventId,
  eventTitle,
  registrationFee,
  maxParticipantsPerCompany = 2,
  onSuccess,
  onCancel,
}) => {
  const [participants, setParticipants] = useState<ParticipantField[]>([
    { name: '', email: '', phone: '', designation: '' },
    { name: '', email: '', phone: '', designation: '' },
  ]);

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successData, setSuccessData] = useState<any | null>(null);

  const updateParticipant = (index: number, field: keyof ParticipantField, value: string) => {
    const updated = [...participants];
    updated[index][field] = value;
    setParticipants(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage(null);

    // Filter out participant 2 if completely blank, but require at least participant 1
    const validParticipants = participants.filter((p) => p.name.trim() !== '');

    if (validParticipants.length === 0) {
      setErrorMessage('Please provide details for at least Participant 1.');
      setLoading(false);
      return;
    }

    if (validParticipants.length > maxParticipantsPerCompany) {
      setErrorMessage(
        `Maximum ${maxParticipantsPerCompany} participants allowed per member company.`
      );
      setLoading(false);
      return;
    }

    try {
      const res = await fetch(`/api/events/${eventId}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ participants: validParticipants }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to complete registration.');
      }

      setSuccessData(data);
      if (onSuccess) onSuccess();
    } catch (err: any) {
      setErrorMessage(err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  if (successData) {
    return (
      <div className="text-center py-6 space-y-4">
        <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
          <CheckCircle className="w-8 h-8" />
        </div>
        <h4 className="text-xl font-bold text-navy-900">Registration Confirmed!</h4>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          Your company has been registered for <strong>{eventTitle}</strong>.
          Receipt ID: <span className="font-mono font-bold">{successData.registration?.paymentRef || 'CONFIRMED'}</span>
        </p>
        <div className="p-4 bg-slate-50 rounded-xl text-left text-xs space-y-2 border border-slate-200">
          <p className="font-semibold text-slate-700">Registered Delegates:</p>
          {successData.registration?.participants?.map((p: any, idx: number) => (
            <p key={idx} className="text-slate-600">
              {idx + 1}. {p.name} ({p.designation || 'Representative'}) - {p.email}
            </p>
          ))}
        </div>
        {onCancel && (
          <Button variant="outline" onClick={onCancel} className="mt-4">
            Close Window
          </Button>
        )}
      </div>
    );
  }

  const activeCount = participants.filter((p) => p.name.trim() !== '').length || 1;
  const totalAmount = registrationFee * activeCount;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {errorMessage && (
        <Alert variant="error" title="Registration Blocked">
          {errorMessage}
        </Alert>
      )}

      <div className="bg-blue-50 border border-blue-200 p-4 rounded-xl text-xs text-blue-900 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-royal-600 shrink-0 mt-0.5" />
        <div>
          <p className="font-bold">Member Enterprise Registration Policy</p>
          <p className="mt-0.5 text-blue-800">
            Registration Fee: {registrationFee > 0 ? `${formatCurrency(registrationFee)} per participant` : 'Free entry for members'}. Maximum of <strong>2 delegates</strong> allowed per company. Duplicate entries will be rejected automatically.
          </p>
        </div>
      </div>

      {/* Participant 1 */}
      <div className="p-4 border border-slate-200 rounded-xl bg-slate-50/50 space-y-3">
        <h5 className="text-sm font-bold text-navy-900 flex items-center gap-2">
          <span className="w-5 h-5 bg-navy-900 text-white rounded-full text-xs flex items-center justify-center">1</span>
          Delegate 1 (Primary Participant) <span className="text-rose-500">*</span>
        </h5>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Full Name"
            required
            placeholder="e.g. Rajesh Kumar"
            value={participants[0].name}
            onChange={(e) => updateParticipant(0, 'name', e.target.value)}
          />
          <Input
            label="Corporate Designation"
            placeholder="e.g. Safety Director"
            value={participants[0].designation}
            onChange={(e) => updateParticipant(0, 'designation', e.target.value)}
          />
          <Input
            label="Work Email"
            type="email"
            required
            placeholder="rajesh@company.com"
            value={participants[0].email}
            onChange={(e) => updateParticipant(0, 'email', e.target.value)}
          />
          <Input
            label="Mobile Number"
            type="tel"
            required
            placeholder="+91 98765 43210"
            value={participants[0].phone}
            onChange={(e) => updateParticipant(0, 'phone', e.target.value)}
          />
        </div>
      </div>

      {/* Participant 2 */}
      <div className="p-4 border border-slate-200 rounded-xl bg-slate-50/50 space-y-3">
        <h5 className="text-sm font-bold text-navy-900 flex items-center gap-2">
          <span className="w-5 h-5 bg-navy-700 text-white rounded-full text-xs flex items-center justify-center">2</span>
          Delegate 2 (Optional Second Participant)
        </h5>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Full Name"
            placeholder="e.g. Suresh R."
            value={participants[1].name}
            onChange={(e) => updateParticipant(1, 'name', e.target.value)}
          />
          <Input
            label="Corporate Designation"
            placeholder="e.g. Compliance Officer"
            value={participants[1].designation}
            onChange={(e) => updateParticipant(1, 'designation', e.target.value)}
          />
          <Input
            label="Work Email"
            type="email"
            placeholder="suresh@company.com"
            value={participants[1].email}
            onChange={(e) => updateParticipant(1, 'email', e.target.value)}
          />
          <Input
            label="Mobile Number"
            type="tel"
            placeholder="+91 98765 43211"
            value={participants[1].phone}
            onChange={(e) => updateParticipant(1, 'phone', e.target.value)}
          />
        </div>
      </div>

      {/* Fee Calculation Summary */}
      <div className="flex items-center justify-between p-4 bg-navy-900 text-white rounded-xl">
        <div>
          <span className="text-xs text-slate-300 block">Total Payable</span>
          <span className="text-xl font-black text-lime">{formatCurrency(totalAmount)}</span>
        </div>
        <div className="flex items-center gap-3">
          {onCancel && (
            <Button type="button" variant="ghost" className="text-white hover:bg-navy-800" onClick={onCancel}>
              Cancel
            </Button>
          )}
          <Button type="submit" variant="accent" isLoading={loading}>
            Confirm Registration
          </Button>
        </div>
      </div>
    </form>
  );
};

export default EventRegistrationForm;
