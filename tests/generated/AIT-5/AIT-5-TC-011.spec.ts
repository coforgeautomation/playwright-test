// Generated for AIT-5-TC-011; replay status is recorded separately.
// Case fingerprint: 9d983b0be7bc; code version 20261124.1
// Playwright automation generator: 2
import { test, expect } from "../../../src/fixtures/base.fixture.js";
import { requireTestData } from "../../../src/utils/test-data.utils.js";

test("AIT-5-TC-011", async ({ page, homepage: homepageFlow, flightSearch: flightSearchFlow, errorPage, guestInfo, seatSelection, baggage, extras, payment }) => {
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
        children: 0,
        infants: 0,
        infantsWithSeat: 0,
      },
      cabin: requireTestData("cabinClass"),
    } as Parameters<typeof homepageFlow.searchForFlights>[0]);
  });

  // S3
  await test.step("S3: Wait for flight search results or an availability status", async () => {
    flightSearchOutcome = await flightSearch.waitForSearchOutcome();
  });

  // S4
  await test.step("S4: Verify that flight search results are available", async () => {
    if (!flightSearchOutcome) throw new Error("Flight search outcome was not captured before verification.");
    await flightSearch.verifyFlightSearchResult(flightSearchOutcome);
  });

  // S5
  await test.step("S5: Select the first available Business flight with the Value fare", async () => {
    await flightSearchFlow.selectFirstAvailableFlightAndFare(requireTestData("fareFamily") as Parameters<typeof flightSearchFlow.selectFirstAvailableFlightAndFare>[0], requireTestData("cabinClass") as Parameters<typeof flightSearchFlow.selectFirstAvailableFlightAndFare>[1]);
  });

  // S6
  await test.step("S6: Select the first available Business flight with the Value fare", async () => {
    await flightSearchFlow.selectFirstAvailableFlightAndFare(requireTestData("fareFamily") as Parameters<typeof flightSearchFlow.selectFirstAvailableFlightAndFare>[0], requireTestData("cabinClass") as Parameters<typeof flightSearchFlow.selectFirstAvailableFlightAndFare>[1]);
  });

  // S7
  await test.step("S7: Enter guest details and continue to Seat Page", async () => {
    await guestInfo.enterGuestAndContactInformation({
      adults: Number(requireTestData("adultCount")),
      children: 0,
      infants: 0,
      infantsWithSeat: 0,
    });
  });

  // S8
  await test.step("S8: Continue without choosing seats", async () => {
    await seatSelection.skipSeatSelection();
  });

  // S9
  await test.step("S9: Continue from baggage selection", async () => {
    await baggage.methods.continueIfShown();
  });

  // S10
  await test.step("S10: Verify that the Extras page is displayed", async () => {
    await extras.methods.verifyPageLoaded();
  });

  // S11
  await test.step("S11: Verify that lounge access is available in Extras", async () => {
    await extras.methods.verifyLoungeTileAvailable();
  });

  // S12
  await test.step("S12: Add lounge access for eligible guests on every available flight sector", async () => {
    await extras.addLoungeAccessForAvailableSectors();
  });

  // S13
  await test.step("S13: Verify the Extras summary lists Lounge Access only for the JFK outbound departure and the Mumbai return departure", async () => {
    await extras.methods.verifyLoungeDetailsForAirport(requireTestData("expectedOutboundLoungeAirport"));
    await extras.methods.verifyLoungeDetailsForAirport(requireTestData("expectedReturnLoungeAirport"));
  });

  // S14
  await test.step("S14: Continue from Extras to payment", async () => {
    await extras.methods.checkout();
  });

  // S15
  await test.step("S15: Verify that the payment page is displayed", async () => {
    await payment.methods.verifyPageLoaded();
  });

});
