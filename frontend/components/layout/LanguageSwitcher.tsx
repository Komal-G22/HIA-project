
'use client';

import { useLanguage, Language } from '@/app/providers/LanguageProvider';

const languages: { code: Language; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'kn', label: 'Kannada' },
  { code: 'hi', label: 'Hindi' },
  { code: 'ta', label: 'Tamil' },
  { code: 'te', label: 'Telugu' },
];

export interface LanguageSwitcherProps {
  className?: string;
  selectClassName?: string;
}

export default function LanguageSwitcher({
  className = '',
  selectClassName = '',
}: LanguageSwitcherProps) {
  const { language, setLanguage } = useLanguage();

  return (
    <div className={`flex items-center gap-2 ${className}`} data-no-translate="true">
      <span aria-hidden="true" data-no-translate="true">🌐</span>

      <select
        value={language}
        onChange={(event) => setLanguage(event.target.value as Language)}
        aria-label="Select website language"
        data-no-translate="true"
        className={`bg-white border border-slate-200 rounded-md px-2 py-1.5 text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 ${selectClassName}`}
      >
        {languages.map((item) => (
          <option key={item.code} value={item.code} data-no-translate="true">
            {item.label}
          </option>
        ))}
      </select>
    </div>
  );
}
