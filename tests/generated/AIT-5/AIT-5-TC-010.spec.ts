// Generated for AIT-5-TC-010; replay status is recorded separately.
// Case fingerprint: da7b0a99a5ec; code version 20261124.1
// Playwright automation generator: 2
import { test, expect } from "../../../src/fixtures/base.fixture.js";
import { requireTestData } from "../../../src/utils/test-data.utils.js";

test("AIT-5-TC-010", async ({ page, homepage: homepageFlow, flightSearch: flightSearchFlow, errorPage, guestInfo, seatSelection, baggage, extras, payment }) => {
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
  await test.step("S9: Continue from Extras to payment", async () => {
    await extras.methods.checkout();
  });

  // S10
  await test.step("S10: Verify that the payment page is displayed", async () => {
    await payment.methods.verifyPageLoaded();
  });

  // S11
  await test.step("S11: Complete the payment to create the booking", async () => {
    await payment.methods.completeBookingWithTestCard();
  });

  // S12
  await test.step("S12: Verify that the booking confirmation page is displayed", async () => {
    expect(payment.methods.createdBookingReference).toMatch(/^[A-Z0-9]{6}$/);
  });

  // S13
  await test.step("S13: Open Manage Booking to find the newly created booking", async () => {
    await homepageFlow.openApplication();
    await home.navigateToManageBooking();
  });

  // S14
  await test.step("S14: Search for the booking using the created booking reference", async () => {
    await home.searchForCreatedBooking(payment.methods.createdBookingReference);
  });

  // S15
  await test.step("S15: Open the Extras section of the trip", async () => {
    await home.openTripExtras();
  });

  // S16
  await test.step("S16: Click the Add button on the Lounge Access tile", async () => {
    await extras.methods.openLoungeAccess();
  });

  // S17
  await test.step("S17: Select every eligible guest for lounge access on every flight", async () => {
    await extras.methods.selectAllAvailableLoungeGuestsForEveryFlight();
  });

  // S18
  await test.step("S18: Continue after selecting lounge access", async () => {
    await extras.methods.continueFromLoungeAccess();
  });

  // S19
  await test.step("S19: Verify the cart summary lists the lounge access with its displayed amount", async () => {
    await extras.methods.verifyLoungeAmountInCartSummary();
  });

  // S20
  await test.step("S20: Continue from Extras to payment", async () => {
    await extras.methods.checkout();
  });

  // S21
  await test.step("S21: Verify that the payment page is displayed", async () => {
    await payment.methods.verifyPageLoaded();
  });

  // S22
  await test.step("S22: Complete the payment using the test card", async () => {
    await payment.methods.payWithTestCard();
  });

  // S23
  await test.step("S23: Verify that the purchase success message is displayed", async () => {
    await payment.methods.verifyPurchaseSuccessMessage();
  });

  // S24
  await test.step("S24: Verify the Booking Summary lists the purchased lounge service with a purchased status", async () => {
    await home.verifyPurchasedLoungeListed();
  });

  // S25
  await test.step("S25: Verify the charged amount equals the amount quoted before payment", async () => {
    await payment.methods.verifyChargedAmountMatchesQuote();
  });

  // S26
  await test.step("S26: Verify that no duplicate lounge purchase is created", async () => {
    await home.verifyNoDuplicateLoungePurchase();
  });

});
