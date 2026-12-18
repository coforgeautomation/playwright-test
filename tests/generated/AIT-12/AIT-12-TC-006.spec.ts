// Generated for AIT-12-TC-006; replay status is recorded separately.
// Case fingerprint: 64be50e014af; code version 20261124.1
// Playwright automation generator: 2
import { test, expect } from "../../../src/fixtures/base.fixture.js";
import { requireTestData } from "../../../src/utils/test-data.utils.js";

test("AIT-12-TC-006", async ({ page, homepage: homepageFlow, flightSearch: flightSearchFlow, errorPage, guestInfo, seatSelection, baggage, extras, payment }) => {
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
      returnDate: requireTestData("returnDate"),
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
  await test.step("S4: Select the first available Economy flight with the Basic fare", async () => {
    await flightSearchFlow.selectFirstAvailableFlightAndFare(requireTestData("fareFamily") as Parameters<typeof flightSearchFlow.selectFirstAvailableFlightAndFare>[0], requireTestData("cabinClass") as Parameters<typeof flightSearchFlow.selectFirstAvailableFlightAndFare>[1]);
  });

  // S5
  await test.step("S5: Wait for flight search results or an availability status", async () => {
    flightSearchOutcome = await flightSearch.waitForSearchOutcome();

  });

  // S6
  await test.step("S6: Show the next-day departure options", async () => {
    await flightSearch.scrollToNextDayDepartures();
  });

  // S7
  await test.step("S7: Verify that next-day departure options are displayed", async () => {
    await flightSearch.verifyNextDayDepartureSectionVisible();
  });

  // S8
  await test.step("S8: Verify next-day departures are between 00:00 and 03:00", async () => {
    await flightSearch.verifyNextDayDepartureFlightTime();
  });

});
