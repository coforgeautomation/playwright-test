import { mkdir, rename, rm, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import type { Page } from '@playwright/test';

export const REPRESENTATIVE_SCREENSHOTS = {
  search: '01-search.png',
  'flight-results': '02-flight-results.png',
  'fare-selection': '03-fare-selection.png',
  'guest-details': '04-guest-details.png',
  seats: '05-seats.png',
  bags: '06-bags.png',
  extras: '07-extras.png',
  lounge: '08-lounge.png',
  payment: '09-payment.png',
  'manage-booking': '10-manage-booking.png',
  'check-in': '11-check-in.png',
  'flight-status': '12-flight-status.png',
  'multi-city': '13-multi-city.png',
  'passenger-selector': '14-passenger-selector.png',
} as const;

export type RepresentativeScreenshot = keyof typeof REPRESENTATIVE_SCREENSHOTS;

export async function captureRepresentativeScreenshot(
  page: Page,
  screenshot: RepresentativeScreenshot,
): Promise<void> {
  const screenshotDirectory = path.resolve(process.cwd(), 'screenshots');
  await mkdir(screenshotDirectory, { recursive: true });
  const screenshotPath = path.join(
    screenshotDirectory,
    REPRESENTATIVE_SCREENSHOTS[screenshot],
  );
  const temporaryPath = path.join(
    screenshotDirectory,
    `.${REPRESENTATIVE_SCREENSHOTS[screenshot]}.${process.pid}.${randomUUID()}.tmp`,
  );
  // A reference screenshot is evidence only. A slow page (fonts or images still loading) must not fail the test:
  // try the full page, then the visible part, and skip the picture if the page still will not render one.
  let image: Buffer | undefined;
  try {
    image = await page.screenshot({ fullPage: true, timeout: 8_000 });
  } catch {
    try {
      image = await page.screenshot({ timeout: 5_000 });
    } catch {
      return;
    }
  }
  try {
    await writeFile(temporaryPath, image);
    await rename(temporaryPath, screenshotPath);
  } catch (error) {
    await rm(temporaryPath, { force: true });
    throw error;
  }
}
