// Generated for AIT-5-TC-006; replay status is recorded separately.
// Case fingerprint: ca60aaa9366b; code version 20261124.1
// Playwright automation generator: 2
import { test, expect } from "../../../src/fixtures/base.fixture.js";
import { requireTestData } from "../../../src/utils/test-data.utils.js";

test("AIT-5-TC-006", async ({ page, homepage: homepageFlow, flightSearch: flightSearchFlow, errorPage, guestInfo, seatSelection, baggage, extras, payment }) => {
  test.setTimeout(720000);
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
  await test.step("S4: Select the first available Business flight with the Value fare", async () => {
    await flightSearchFlow.selectFirstAvailableFlightAndFare(requireTestData("fareFamily") as Parameters<typeof flightSearchFlow.selectFirstAvailableFlightAndFare>[0], requireTestData("cabinClass") as Parameters<typeof flightSearchFlow.selectFirstAvailableFlightAndFare>[1]);
  });

  // S5
  await test.step("S5: Enter guest details and continue to Seat Page", async () => {
    await guestInfo.enterGuestAndContactInformation({
      adults: Number(requireTestData("adultCount")),
      children: 0,
      infants: 0,
      infantsWithSeat: 0,
    });
  });

  // S6
  await test.step("S6: Continue without choosing seats", async () => {
    await seatSelection.skipSeatSelection();
  });

  // S7
  await test.step("S7: Continue from baggage selection", async () => {
    await baggage.methods.continueIfShown();
  });

  // S8
  await test.step("S8: Verify that the Extras page is displayed", async () => {
    await extras.methods.verifyPageLoaded();
  });

  // S9
  await test.step("S9: Click the Add button on the Lounge Access tile", async () => {
    await extras.methods.openLoungeAccess();
  });

  // S10
  await test.step("S10: Verify the lounge page lists the segment BOS - AUH", async () => {
    await extras.methods.verifyLoungeSegmentListed(requireTestData("expectedLoungeSegment1") as string);
  });

  // S11
  await test.step("S11: Verify the lounge page lists the segment AUH - BOM", async () => {
    await extras.methods.verifyLoungeSegmentListed(requireTestData("expectedLoungeSegment2") as string);
  });

  // S12
  await test.step("S12: Verify the lounge page shows the Boston lounge", async () => {
    await extras.methods.verifyLoungeDetailsForAirport("Boston");
  });

  // S13
  await test.step("S13: Verify the lounge page does not list the segment JFK - BOS", async () => {
    await extras.methods.verifyLoungeSegmentNotListed(requireTestData("expectedExcludedSegment") as string);
  });

  // S14
  await test.step("S14: Verify the lounge page does not list BOM as a lounge airport", async () => {
    await extras.methods.verifyNoLoungeDetailsForAirport(requireTestData("destinationAirport"));
  });

  // S15
  await test.step("S15: Select every eligible guest for lounge access on every flight", async () => {
    await extras.methods.selectAllAvailableLoungeGuestsForEveryFlight();
  });

  // S16
  await test.step("S16: Continue after selecting lounge access", async () => {
    await extras.methods.continueFromLoungeAccess();
  });

  // S17
  await test.step("S17: Continue from Extras to payment", async () => {
    await extras.methods.checkout();
  });

  // S18
  await test.step("S18: Verify that the payment page is displayed", async () => {
    await payment.methods.verifyPageLoaded();
  });

  // S19
  await test.step("S19: Complete the payment using the test card", async () => {
    await payment.methods.completeBookingWithTestCard();
  });

  // S20
  await test.step("S20: Verify that the booking confirmation page is displayed", async () => {
    expect(payment.methods.createdBookingReference).toMatch(/^[A-Z0-9]{6}$/);
  });

  // S21
  await test.step("S21: Verify that a PNR is generated", async () => {
    expect(payment.methods.createdBookingReference).toMatch(/^[A-Z0-9]{6}$/);
  });

});
