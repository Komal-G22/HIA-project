'use client';

import React from 'react';
import englishMessages from '@/messages/en.json';
import kannadaMessages from '@/messages/kn.json';
import { useLanguage } from '@/app/providers/LanguageProvider';
import {
  isValidEmail,
  normalizeGSTIN,
  normalizeIndianContactPhone,
  normalizeIndianMobile,
  normalizeRequiredText,
} from '@/lib/shared/validation';

type ValidationKey = keyof typeof englishMessages.validation;
export type FieldRule =
  | 'required'
  | 'name'
  | 'company'
  | 'companyOptional'
  | 'address'
  | 'subject'
  | 'message'
  | 'experienceOptional'
  | 'email'
  | 'mobile'
  | 'mobileOptional'
  | 'gstinOptional'
  | 'contactPhone';

export function useFieldValidation() {
  const { language } = useLanguage();
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [validFields, setValidFields] = React.useState<Record<string, boolean>>({});

  const getError = (value: unknown, rule: FieldRule): string | null => {
    if (rule === 'required') {
      return typeof value === 'string' && value.trim()
        ? null
        : validationText(language, 'requiredField');
    }
    if (rule === 'name') {
      return normalizeRequiredText(value, 2, 120)
        ? null
        : validationText(language, 'nameRequired');
    }
    if (rule === 'company') {
      return normalizeRequiredText(value, 2, 200)
        ? null
        : validationText(language, 'validCompanyName');
    }
    if (
      rule === 'companyOptional' &&
      (value === null || (typeof value === 'string' && !value.trim()))
    ) return null;
    if (rule === 'companyOptional' && normalizeRequiredText(value, 1, 200)) return null;
    if (rule === 'companyOptional') return validationText(language, 'validCompanyName');
    if (rule === 'address') {
      return normalizeRequiredText(value, 10, 1000)
        ? null
        : validationText(language, 'validAddress');
    }
    if (rule === 'subject') {
      return normalizeRequiredText(value, 3, 200)
        ? null
        : validationText(language, 'validSubject');
    }
    if (rule === 'message') {
      return normalizeRequiredText(value, 10, 5000)
        ? null
        : validationText(language, 'validMessage');
    }
    if (
      rule === 'experienceOptional' &&
      (value === null || (typeof value === 'string' && !value.trim()))
    ) return null;
    if (
      rule === 'experienceOptional' &&
      typeof value === 'string' &&
      /^\d{1,2}$/.test(value) &&
      Number(value) <= 60
    ) return null;
    if (rule === 'experienceOptional') return validationText(language, 'validExperience');
    if (rule === 'email') {
      if (typeof value !== 'string' || !value.trim()) {
        return validationText(language, 'emailRequired');
      }
      return isValidEmail(value) ? null : validationText(language, 'validEmail');
    }
    if (
      rule === 'mobileOptional' &&
      (value === null || (typeof value === 'string' && !value.trim()))
    ) return null;
    if (
      rule === 'gstinOptional' &&
      (value === null || (typeof value === 'string' && !value.trim()))
    ) return null;
    if (rule === 'gstinOptional' && normalizeGSTIN(value)) return null;
    if (rule === 'gstinOptional') return validationText(language, 'validGSTIN');
    if (rule === 'contactPhone' && normalizeIndianContactPhone(value)) return null;
    if (rule === 'mobile' && normalizeIndianMobile(value)) return null;
    return validationText(language, rule === 'contactPhone' ? 'validContactPhone' : 'validIndianMobile');
  };

  const validate = (field: string, value: unknown, rule: FieldRule): boolean => {
    const error = getError(value, rule);
    setErrors((current) => ({ ...current, [field]: error || '' }));
    setValidFields((current) => ({
      ...current,
      [field]: !error && !isEmptyOptional(value, rule),
    }));
    return !error;
  };

  const validateAll = (
    fields: Record<string, { value: unknown; rule: FieldRule }>
  ): boolean => {
    const nextErrors: Record<string, string> = {};
    const nextValid: Record<string, boolean> = {};
    for (const [field, { value, rule }] of Object.entries(fields)) {
      const error = getError(value, rule);
      nextErrors[field] = error || '';
      nextValid[field] = !error && !isEmptyOptional(value, rule);
    }
    setErrors((current) => ({ ...current, ...nextErrors }));
    setValidFields((current) => ({ ...current, ...nextValid }));
    return Object.values(nextErrors).every((error) => !error);
  };

  return {
    errors,
    validFields,
    validate,
    validateAll,
    getError,
    getText: (key: ValidationKey) => validationText(language, key),
  };
}

export function FieldValidationMessage({
  error,
  valid,
}: {
  error?: string;
  valid?: boolean;
}) {
  const { language } = useLanguage();
  if (error) return <p className="mt-1 text-[11px] text-red-600" role="alert">{error}</p>;
  if (valid) return <p className="mt-1 text-[11px] text-emerald-700">{validationText(language, 'fieldValid')}</p>;
  return null;
}

function validationText(language: 'en' | 'kn', key: ValidationKey): string {
  return (language === 'kn' ? kannadaMessages.validation : englishMessages.validation)[key];
}

function isEmptyOptional(value: unknown, rule: FieldRule): boolean {
  return (
    (rule === 'mobileOptional' || rule === 'gstinOptional' || rule === 'companyOptional' || rule === 'experienceOptional') &&
    (value === null || (typeof value === 'string' && !value.trim()))
  );
}
