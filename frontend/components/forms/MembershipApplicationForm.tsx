'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Building2, FileCheck, ArrowRight } from 'lucide-react';
import Button from '../common/Button';
import Input from '../common/Input';
import Alert from '../common/Alert';

export interface MembershipApplicationFormProps {
  onSuccess?: (application: any) => void;
}

export const MembershipApplicationForm: React.FC<MembershipApplicationFormProps> = ({
  onSuccess,
}) => {
  const router = useRouter();
  const [formData, setFormData] = useState({
    companyName: '',
    industrySector: 'Automotive & Auto Components',
    factoryAddress: '',
    contactPerson: '',
    email: '',
    phone: '',
    panNumber: '',
    gstin: '',
    kiadbAllotmentNo: '',
    powerSanctionKva: '250',
    waterSupplyKlpd: '10',
    totalEmployees: '50',
    membershipCategory: 'ORDINARY',
    membershipFee: 25000,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          powerSanctionKva: Number(formData.powerSanctionKva),
          waterSupplyKlpd: Number(formData.waterSupplyKlpd),
          totalEmployees: Number(formData.totalEmployees),
          documents: [
            {
              documentType: 'KIADB_ALLOTMENT',
              fileName: 'KIADB_Allotment_Letter.pdf',
              fileUrl: '/uploads/documents/kiadb_allotment.pdf',
              fileSize: 2048,
            },
            {
              documentType: 'GST_CERTIFICATE',
              fileName: 'GST_Registration.pdf',
              fileUrl: '/uploads/documents/gst_cert.pdf',
              fileSize: 1024,
            },
          ],
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit application.');
      }

      if (onSuccess) {
        onSuccess(data.application);
      } else {
        router.push(`/application-status?ref=${data.application?.applicationNo}`);
      }
    } catch (err: any) {
      setError(err.message || 'Submission failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <Alert variant="error" title="Submission Rejected">
          {error}
        </Alert>
      )}

      {/* Enterprise Details */}
      <div className="space-y-4">
        <h4 className="text-base font-bold text-navy-900 flex items-center gap-2 border-b pb-2">
          <Building2 className="w-5 h-5 text-royal-700" />
          1. Enterprise & Industry Identification
        </h4>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Industrial Enterprise Name"
            required
            placeholder="e.g. Precision Gears Pvt. Ltd."
            value={formData.companyName}
            onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
          />

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Primary Industrial Sector <span className="text-rose-500">*</span>
            </label>
            <select
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 bg-white text-sm focus:ring-2 focus:ring-royal-600 focus:outline-none"
              value={formData.industrySector}
              onChange={(e) => setFormData({ ...formData, industrySector: e.target.value })}
              required
            >
              <option value="Manufacturing & Fabrication">Manufacturing & Fabrication</option>
              <option value="Heavy & Precision Engineering">Heavy & Precision Engineering</option>
              <option value="Automotive & Auto Components">Automotive & Auto Components</option>
              <option value="Food, Beverage & Agro Processing">Food, Beverage & Agro Processing</option>
              <option value="Logistics, Warehousing & Supply Chain">Logistics, Warehousing & Supply Chain</option>
              <option value="IT, Telecom & Electronics">IT, Telecom & Electronics</option>
              <option value="Chemicals, Polymers & Packaging">Chemicals, Polymers & Packaging</option>
              <option value="Other Industrial Sectors">Other Industrial Sectors</option>
            </select>
          </div>
        </div>

        <Input
          label="Harohalli Factory / Plot Address"
          required
          placeholder="e.g. Plot No. 84, Phase 2, Harohalli Industrial Area, Ramanagara Dist - 562112"
          value={formData.factoryAddress}
          onChange={(e) => setFormData({ ...formData, factoryAddress: e.target.value })}
        />
      </div>

      {/* Contact Representation */}
      <div className="space-y-4 pt-2">
        <h4 className="text-base font-bold text-navy-900 flex items-center gap-2 border-b pb-2">
          <FileCheck className="w-5 h-5 text-royal-700" />
          2. Designated Corporate Representative
        </h4>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Input
            label="Representative Full Name"
            required
            placeholder="e.g. Ramesh V."
            value={formData.contactPerson}
            onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
          />
          <Input
            label="Corporate Email Address"
            type="email"
            required
            placeholder="contact@company.com"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          />
          <Input
            label="Mobile Number"
            type="tel"
            required
            placeholder="+91 98765 43210"
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
          />
        </div>
      </div>

      {/* Statutory Details */}
      <div className="space-y-4 pt-2">
        <h4 className="text-base font-bold text-navy-900 flex items-center gap-2 border-b pb-2">
          <FileCheck className="w-5 h-5 text-royal-700" />
          3. Statutory Registrations & Infrastructure
        </h4>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Input
            label="KIADB Allotment / Order No."
            placeholder="e.g. KIADB/HARO/PH2/1234"
            value={formData.kiadbAllotmentNo}
            onChange={(e) => setFormData({ ...formData, kiadbAllotmentNo: e.target.value })}
          />
          <Input
            label="Enterprise GSTIN"
            placeholder="e.g. 29ABCDE1234F1Z5"
            value={formData.gstin}
            onChange={(e) => setFormData({ ...formData, gstin: e.target.value })}
          />
          <Input
            label="Company PAN"
            placeholder="e.g. ABCDE1234F"
            value={formData.panNumber}
            onChange={(e) => setFormData({ ...formData, panNumber: e.target.value })}
          />
        </div>
      </div>

      <Button
        type="submit"
        variant="accent"
        size="lg"
        isLoading={loading}
        className="w-full sm:w-auto"
      >
        Submit Official Membership Application
        <ArrowRight className="w-4 h-4 ml-2" />
      </Button>
    </form>
  );
};

export default MembershipApplicationForm;
