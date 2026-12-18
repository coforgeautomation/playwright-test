import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';

/** A booking a test case created on the site under test, kept so a later case can open it from Manage Booking. */
export type CreatedBooking = { reference: string; lastName: string; siteUrl: string; createdAt: string };

function storeFile(): string {
  // Tests run from the playwright-test folder; the store sits with the other automation data at the repository root.
  return path.resolve(process.cwd(), '..', 'output', 'automation', 'created-bookings.json');
}

function readAll(): CreatedBooking[] {
  try {
    const parsed = JSON.parse(readFileSync(storeFile(), 'utf8')) as unknown;
    return Array.isArray(parsed) ? (parsed as CreatedBooking[]) : [];
  } catch {
    return [];
  }
}

/** Remembers the newest bookings only; old ones are dropped because the pre-production site clears them. */
export function rememberCreatedBooking(booking: Omit<CreatedBooking, 'createdAt'>): void {
  const file = storeFile();
  mkdirSync(path.dirname(file), { recursive: true });
  const kept = readAll().filter(existing => existing.reference !== booking.reference).slice(-19);
  kept.push({ ...booking, createdAt: new Date().toISOString() });
  const temporary = `${file}.${process.pid}.tmp`;
  writeFileSync(temporary, JSON.stringify(kept, null, 2), 'utf8');
  renameSync(temporary, file);
}

/** Booking and Manage Booking sit on different hosts of the same environment (ppe-digital... and www.ppe...), so PPE hosts are treated as one site. */
function siteKey(url: string): string {
  const host = new URL(url).host;
  return /(^|[.-])ppe([.-]|$)/i.test(host) ? "ppe" : host;
}

/** The newest booking created for the given site, or an error that tells the tester which case has to run first. */
export function mostRecentCreatedBooking(siteUrl: string): CreatedBooking {
  const key = siteKey(siteUrl);
  const match = readAll().filter(booking => siteKey(booking.siteUrl) === key).at(-1);
  if (!match) {
    throw new Error('No booking has been created by an earlier test case on this site yet. Run a case that completes a booking first (for example one that pays with the test card).');
  }
  return match;
}
