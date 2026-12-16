export function getKolkataToday(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);

  const value = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value;

  return {
    year: Number(value('year')),
    month: Number(value('month')) - 1,
    day: Number(value('day')),
  };
}

export function getInitialCalendarMonth(now = new Date()) {
  const today = getKolkataToday(now);
  return new Date(today.year, today.month, 1);
}
