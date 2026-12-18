// Generated for AIT-5-TC-012; replay status is recorded separately.
// Case fingerprint: 28d7e581d42f; code version 20261124.1
// Playwright automation generator: 2
import { test, expect } from "../../../src/fixtures/base.fixture.js";
import { requireTestData } from "../../../src/utils/test-data.utils.js";

test("AIT-5-TC-012", async ({ page, homepage: homepageFlow, flightSearch: flightSearchFlow, errorPage, guestInfo, seatSelection, baggage, extras, payment }) => {
  const common = flightSearchFlow.methods.ui;
  const flightSearch = flightSearchFlow.methods;
  const home = homepageFlow.methods;
  let flightSearchOutcome: Awaited<ReturnType<typeof flightSearch.waitForSearchOutcome>> | undefined;

  // S1
  await test.step("S1: Open the Etihad application", async () => {
    await homepageFlow.openApplication("https://www.ppe.etihad.com/en-in/");
  });

  // S2
  await test.step("S2: Open the Manage Booking page", async () => {
    await home.navigateToManageBooking();
  });

  // S3
  await test.step("S3: Enter SEEDED-PNR-PLACEHOLDER in the Trip reference or ticket number textbox", async () => {
    await home.enterTripReference(requireTestData("bookingReference"));
  });

  // S4
  await test.step("S4: Enter SEEDED-LASTNAME-PLACEHOLDER in the Last name textbox", async () => {
    await home.enterManageLastName(requireTestData("lastName"));
  });

  // S5
  await test.step("S5: Click the Search button on Manage booking", async () => {
    await home.searchManageBooking();
  });

  // S6
  await test.step("S6: Open the Extras section of the trip", async () => {
    await home.openTripExtras();
  });

  // S7
  await test.step("S7: Verify that lounge access is available in Extras", async () => {
    await home.verifyPostBookingLoungeOffered();
  });

  // S8
  await test.step("S8: Add lounge access for eligible guests on every available flight sector", async () => {
    await extras.addLoungeAccessForAvailableSectors();
  });

  // S9
  await test.step("S9: Verify the cart summary lists Lounge Access with the correct amount", async () => {
    await common.expectVisible(extras.methods.locators.loungeAddedStatus, 'Lounge Access added in summary');
    await extras.methods.verifyLoungePricePerGuestDisplayed();
  });

  // S10
  await test.step("S10: Continue from Extras to payment", async () => {
    await extras.methods.checkout();
  });

  // S11
  await test.step("S11: Verify that the payment page is displayed with the booking and the lounge charge", async () => {
    await payment.methods.verifyPageLoaded();
    await expect(payment.methods.locators.heading).toBeVisible();
  });

});
