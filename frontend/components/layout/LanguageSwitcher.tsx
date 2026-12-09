
'use client';

import { useLanguage, Language } from '@/app/providers/LanguageProvider';
import englishMessages from '@/messages/en.json';
import kannadaMessages from '@/messages/kn.json';
import { useRouter } from 'next/navigation';

const languages: { code: Language; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'kn', label: 'ಕನ್ನಡ (Kannada)' },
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
  const messages = language === 'kn' ? kannadaMessages : englishMessages;
  const router = useRouter();

  return (
    <div className={`flex items-center gap-2 ${className}`} data-no-translate="true">
      <span aria-hidden="true" data-no-translate="true">🌐</span>

      <select
        value={language}
        onChange={(event) => {
          const nextLanguage = event.target.value as Language;
          if (nextLanguage === language) return;
          setLanguage(nextLanguage);
          router.refresh();
        }}
        aria-label={messages.navigation.selectLanguage}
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
