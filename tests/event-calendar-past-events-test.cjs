const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const root = path.join(__dirname, '..');

const helperSource = fs.readFileSync(path.join(root, 'lib/events/calendar.ts'), 'utf8');
const compiledHelper = ts.transpile(helperSource, {
  module: ts.ModuleKind.CommonJS,
  target: ts.ScriptTarget.ES2020,
  esModuleInterop: true,
});
const helperModule = { exports: {} };
vm.runInNewContext(compiledHelper, {
  exports: helperModule.exports,
  module: helperModule,
  require,
  Intl,
  Date,
  Number,
});
const { getKolkataToday, getInitialCalendarMonth } = helperModule.exports;

const now = new Date('2026-12-16T10:30:00Z');
assert.deepEqual(
  JSON.parse(JSON.stringify(getKolkataToday(now))),
  { year: 2026, month: 11, day: 16 },
  'Kolkata today is calculated dynamically'
);
const initialMonth = getInitialCalendarMonth(now);
assert.equal(initialMonth.getFullYear(), 2026);
assert.equal(initialMonth.getMonth(), 11);
assert.equal(initialMonth.getDate(), 1);

const calendar = fs.readFileSync(
  path.join(root, 'src/app/[locale]/(public)/events/page.tsx'),
  'utf8'
);
assert.match(calendar, /getInitialCalendarMonth/);
assert.match(calendar, /getKolkataToday/);
assert.doesNotMatch(calendar, /2026-10-01|new Date\(['"]2026/);
assert.match(calendar, /aria-current=\{isToday \? 'date' : undefined\}/);
assert.match(calendar, /ring-emerald-500/);
assert.match(calendar, /Blue: Published event/);
assert.match(calendar, /Green circle: Today/);
assert.match(calendar, /e\.isPublicVisible === false/);

const homepage = fs.readFileSync(
  path.join(root, 'src/app/[locale]/(public)/page.tsx'),
  'utf8'
);
assert.match(homepage, /PastEventsCarousel/);
assert.match(homepage, /eventType: 'PAST'/);
assert.match(homepage, /status: 'COMPLETED'/);
assert.match(homepage, /isPublicVisible: true/);
assert.match(homepage, /date: \{ lt: now \}/);
assert.ok(homepage.indexOf('UPCOMING EVENTS PREVIEW') < homepage.indexOf('PAST EVENTS PREVIEW'));

const carousel = fs.readFileSync(
  path.join(root, 'frontend/components/events/PastEventsCarousel.tsx'),
  'utf8'
);
assert.match(carousel, /scroll-smooth/);
assert.match(carousel, /snap-x snap-mandatory/);
assert.match(carousel, /scrollByCard/);
assert.match(carousel, /href=\{`\/events\/\$\{event\.slug\}`\}/);
assert.match(carousel, /translations: Record<string, string>/);
assert.match(carousel, /View Full Event Details|labels\.viewFullEventDetails/);

for (const localeFile of ['messages/en.json', 'messages/kn.json']) {
  const messages = JSON.parse(fs.readFileSync(path.join(root, localeFile), 'utf8'));
  assert.ok(messages.home.pastEvents);
  assert.ok(messages.home.viewFullEventDetails);
}

console.log('event-calendar-past-events-test: all assertions passed');
