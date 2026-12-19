import { readFile } from 'node:fs/promises';

// The summer break runs from late July to mid September, the longest legitimate silence.
const MAX_SILENT_DAYS = 60;

const index = JSON.parse(await readFile('data/v1/index.json', 'utf8')) as {
  days: { date: string }[];
};

const last = index.days.at(-1)?.date;
if (!last) throw new Error('data/v1/index.json lists no voting days');

// Between a dissolution and the constitutive session of the new Cortes there are no
// plenary votes at all; after it, the silence is counted from the constitution.
// Add the next one here when the Cortes are dissolved again (it is announced at
// https://www.congreso.es/es/cem/disolucion).
const DISSOLUTIONS = [{ decree: 'RD 806/2026', dissolved: '2026-10-06', constituted: '2026-12-23' }];

const today = new Date().toISOString().slice(0, 10);
const dissolved = DISSOLUTIONS.find((d) => today >= d.dissolved && today < d.constituted);
if (dissolved) {
  console.log(`Cortes dissolved (${dissolved.decree}) until ${dissolved.constituted}: no votings expected`);
  process.exit(0);
}
const since = [last, ...DISSOLUTIONS.map((d) => d.constituted).filter((d) => d <= today)].sort().at(-1)!;

const silentDays = Math.floor((Date.now() - Date.parse(since)) / 86_400_000);
// Ordinary sessions run September-December and February-June (art. 73 CE);
// outside them a long silence is expected, inside it means the scraper broke.
const month = new Date().getMonth() + 1;
const inSession = (month >= 9 && month <= 12) || (month >= 2 && month <= 6);

console.log(`last voting day ${last}, ${silentDays} silent days since ${since}, in session: ${inSession}`);
if (inSession && silentDays > MAX_SILENT_DAYS) {
  console.error(`no new votings in ${silentDays} days: the scraper is probably broken`);
  process.exit(1);
}
