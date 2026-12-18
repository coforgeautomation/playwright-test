// Generated for AIT-12-TC-004; replay status is recorded separately.
// Case fingerprint: 9f879410c8f4; code version 20261124.1
// Playwright automation generator: 2
import { test, expect } from "../../../src/fixtures/base.fixture.js";
import { requireTestData } from "../../../src/utils/test-data.utils.js";

test("AIT-12-TC-004", async ({ page, homepage: homepageFlow, flightSearch: flightSearchFlow, errorPage, guestInfo, seatSelection, baggage, extras, payment }) => {
  const common = flightSearchFlow.methods.ui;
  const flightSearch = flightSearchFlow.methods;
  const home = homepageFlow.methods;
  let flightSearchOutcome: Awaited<ReturnType<typeof flightSearch.waitForSearchOutcome>> | undefined;

  // S1
  await test.step("S1: Open the Etihad application", async () => {
    await homepageFlow.openApplication("https://www.ppe.etihad.com/en-in/");
  });

  // S2
  await test.step("S2: Search for flights using the selected trip type, route, passenger counts, cabin, and travel dates", async () => {
    flightSearchOutcome = await homepageFlow.searchForFlights({
      tripType: requireTestData("tripType"),
      origin: { query: requireTestData("originAirport") },
      destination: { query: requireTestData("destinationAirport") },
      departureDate: requireTestData("departureDate"),
      passengers: {
        adults: Number(requireTestData("adultCount")),
        children: Number(requireTestData("childCount")),
        infants: Number(requireTestData("infantCount")),
        infantsWithSeat: Number(requireTestData("infantWithSeatCount")),
      },
      cabin: requireTestData("cabinClass"),
    } as Parameters<typeof homepageFlow.searchForFlights>[0]);
  });

  // S3
  await test.step("S3: Wait for flight search results or an availability status", async () => {
    flightSearchOutcome = await flightSearch.waitForSearchOutcome();
  });

  // S4
  await test.step("S4: Show the next-day departure options", async () => {
    await flightSearch.scrollToNextDayDepartures();
  });

  // S5
  await test.step("S5: Verify that next-day departure options are displayed", async () => {
    await flightSearch.verifyNextDayDepartureSectionVisible();
  });

  // S6
  await test.step("S6: Click the Details control on the first flight card inside the Next Day Departure section", async () => {
    const nextDaySummaries = await flightSearch.getNextDayDepartureFlightSummaries();
    const nextDayFlightMatch = nextDaySummaries[0]?.match(/\b[A-Z0-9]{2}\s?\d{3,4}\b/);
    expect(nextDayFlightMatch).not.toBeNull();
    await flightSearch.openNextDayDepartureFlightDetails(nextDayFlightMatch![0].replace(/\s+/g, ''));
  });

  // S7
  await test.step("S7: Verify Element Visible: the flight details panel showing flight number, route, and local departure and arrival times", async () => {
    await common.expectVisible(flightSearchFlow.methods.locators.flightDetailsDialog, 'flight details panel');
  });

});
