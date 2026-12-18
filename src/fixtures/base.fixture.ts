import { appendFileSync } from 'node:fs';
import { test as base, expect, type Response } from '@playwright/test';
import { HomepageFlows } from '../pages/home/homepageflows';
import { FlightSearchPageFlows } from '../pages/flight-search/flight-searchpageflows';
import { ErrorPageFlows } from '../pages/error/errorpageflows';
import { GuestInfoPageFlows } from '../pages/guest-info/guest-infopageflows';
import { SeatSelectionPageFlows } from '../pages/seat-selection/seat-selectionpageflows';
import { BaggagePageFlows } from '../pages/baggage/baggagepageflows';
import { ExtrasPageFlows } from '../pages/extras/extraspageflows';
import { PaymentPageFlows } from '../pages/payment/paymentpageflows';

type TestFixtures = {
  homepage: HomepageFlows;
  flightSearch: FlightSearchPageFlows;
  errorPage: ErrorPageFlows;
  guestInfo: GuestInfoPageFlows;
  seatSelection: SeatSelectionPageFlows;
  baggage: BaggagePageFlows;
  extras: ExtrasPageFlows;
  payment: PaymentPageFlows;
};

const TRACKING_HEADER = /(correlation|transaction|txn|trace|request)[-_]?id|^traceparent$|^x-amzn-trace-id$/i;
const MAX_TRACE_RECORDS = 500;

function sameSite(url: string, baseURL?: string): boolean {
  try {
    const domain = (value: string) => new URL(value).hostname.split('.').slice(-2).join('.');
    return !baseURL || domain(url) === domain(baseURL);
  } catch {
    return false;
  }
}

function trackingHeaders(headers: Record<string, string>): Record<string, string> {
  const found: Record<string, string> = {};
  for (const [name, value] of Object.entries(headers)) {
    if (TRACKING_HEADER.test(name) && value) found[name.toLowerCase()] = value;
  }
  return found;
}

// Fallbacks for failures with no tracking header: ids the app itself returns in JSON (search / session / transaction / booking).
const BODY_ID_KEY = /^(correlation|transaction|trace|tracking|search|session|booking|request|order|cart|basket|offer)[-_]?(id|ref|reference|number|code)$/i;
// Session-style cookies; auth / token cookies are excluded because they are credentials.
const SESSION_COOKIE = /(session|sess|sid|ecid|mcmid|visitor)/i;
const SECRET_COOKIE = /(auth|token|jwt|login|password|secret|csrf|xsrf)/i;

function collectBodyIds(value: unknown, found: Record<string, string>, depth = 0): void {
  if (depth > 4 || value === null || typeof value !== 'object' || Object.keys(found).length >= 5) return;
  for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
    if (BODY_ID_KEY.test(key) && (typeof item === 'string' || typeof item === 'number') && !(key in found)) {
      const text = String(item);
      if (text.length >= 4 && text.length <= 200) found[key] = text;
    } else {
      collectBodyIds(item, found, depth + 1);
    }
  }
}

export const test = base.extend<TestFixtures>({
  // Records the tracking ids (correlation / request / trace / transaction) of API calls so a failure can show them.
  // Stored: those header values, id-like fields of the app's own JSON responses, and session-style cookies.
  // Never stored: other headers, auth cookies, or whole bodies.
  page: async ({ page, context, baseURL }, use) => {
    const traceFile = process.env.UAT_NETWORK_TRACE_FILE;
    let recorded = 0;
    const onResponse = async (response: Response) => {
      if (!traceFile || recorded >= MAX_TRACE_RECORDS) return;
      try {
        const request = response.request();
        const resourceType = request.resourceType();
        if (!["fetch", "xhr", "document"].includes(resourceType)) return;
        const responseIds = trackingHeaders(await response.allHeaders());
        const requestIds = trackingHeaders(await request.allHeaders());
        const failing = response.status() >= 400;
        const bodyIds: Record<string, string> = {};
        if (resourceType !== 'document' && sameSite(response.url(), baseURL)
          && /json/i.test(response.headers()['content-type'] ?? '')) {
          try {
            const text = await response.text();
            if (text.length < 1_000_000) collectBodyIds(JSON.parse(text), bodyIds);
          } catch {
            // Redirects, empty or non-JSON bodies simply have no ids.
          }
        }
        if (!failing && Object.keys(responseIds).length === 0 && Object.keys(requestIds).length === 0
          && Object.keys(bodyIds).length === 0) return;
        recorded += 1;
        appendFileSync(traceFile, `${JSON.stringify({
          timestamp: new Date().toISOString(),
          method: request.method(),
          url: response.url(),
          status: response.status(),
          resourceType,
          responseIds,
          requestIds,
          bodyIds,
        })}\n`);
      } catch {
        // The page may already be closing; losing one record must never fail the test.
      }
    };
    if (traceFile) context.on("response", onResponse);
    await use(page);
    if (traceFile) {
      context.off("response", onResponse);
      try {
        const sessionIds: Record<string, string> = {};
        for (const cookie of await context.cookies()) {
          if (SESSION_COOKIE.test(cookie.name) && !SECRET_COOKIE.test(cookie.name) && cookie.value
            && sameSite(`https://${cookie.domain.replace(/^\./, '')}/`, baseURL)) {
            sessionIds[cookie.name] = cookie.value.slice(0, 200);
          }
        }
        if (Object.keys(sessionIds).length > 0) {
          appendFileSync(traceFile, `${JSON.stringify({ timestamp: new Date().toISOString(), method: 'SESSION', url: baseURL ?? '', status: 0, resourceType: 'session', responseIds: {}, requestIds: {}, bodyIds: {}, sessionIds })}\n`);
        }
      } catch {
        // Cookies are best effort.
      }
    }
  },
  homepage: async ({ page }, use) => {
    await use(new HomepageFlows(page));
  },
  flightSearch: async ({ page }, use) => {
    await use(new FlightSearchPageFlows(page));
  },
  errorPage: async ({ page }, use) => {
    await use(new ErrorPageFlows(page));
  },
  guestInfo: async ({ page }, use) => {
    await use(new GuestInfoPageFlows(page));
  },
  seatSelection: async ({ page }, use) => {
    await use(new SeatSelectionPageFlows(page));
  },
  baggage: async ({ page }, use) => {
    await use(new BaggagePageFlows(page));
  },
  extras: async ({ page }, use) => {
    await use(new ExtrasPageFlows(page));
  },
  payment: async ({ page }, use) => {
    await use(new PaymentPageFlows(page));
  },
});

export { expect };
