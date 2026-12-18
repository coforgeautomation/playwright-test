import fs from "node:fs";
import { test } from "../../src/fixtures/base.fixture";

// Creates one confirmed PPE booking (Business Value, nonstop from a global lounge airport) so post-booking cases have real data.
// Card details come from environment variables; nothing here is stored in the repo. Output goes to SEED_BOOKING_OUT.
const card = {
  cardNumber: process.env.SEED_CARD_NUMBER ?? "",
  cardholderName: process.env.SEED_CARD_NAME ?? "UAT Synthetic",
  expiryMonth: process.env.SEED_CARD_EXPIRY_MONTH ?? "",
  expiryYear: process.env.SEED_CARD_EXPIRY_YEAR ?? "",
  securityCode: process.env.SEED_CARD_CVV ?? "",
};

test("seed a Business Value booking", async ({ page, homepage, flightSearch, guestInfo, seatSelection, baggage, extras, payment }) => {
  test.skip(!card.cardNumber, "SEED_CARD_NUMBER is not set");
  test.setTimeout(300_000);
  await homepage.openApplication();
  // PPE airport suggestions are occasionally flaky; retrying the search is safe because nothing is booked yet.
  for (let attempt = 1; ; attempt += 1) {
    try {
    await homepage.searchForFlights({
      tripType: "One way",
      origin: { query: "Abu Dhabi", optionMatch: "AUH" },
      destination: { query: "Mumbai", optionMatch: "BOM" },
      departureDate: process.env.SEED_DATE ?? "2027-01-12",
      passengers: { adults: 1, children: 0, infants: 0, infantsWithSeat: 0 },
      cabin: "Business",
    });
      break;
    } catch (error) {
      if (attempt >= 4) throw error;
    }
  }
  await flightSearch.selectFirstAvailableFlightAndFare("Value", "Business");
  await guestInfo.enterGuestAndContactInformation({ adults: 1, children: 0, infants: 0, infantsWithSeat: 0 });
  await seatSelection.skipSeatSelection();
  await baggage.methods.continueIfShown();
  await extras.methods.verifyPageLoaded();
  // Same steps as the automated lounge cases (TC-003/TC-007): add lounge access and check the summary before paying.
  // SEED_ADD_LOUNGE=no books without lounge access, for cases that expect the Lounge Access tile to still be offered.
  if (process.env.SEED_ADD_LOUNGE !== "no") {
    await extras.addLoungeAccessForAvailableSectors();
    await extras.methods.verifyLoungeSummaryGuestCount(1);
  }
  await extras.methods.checkout();
  await payment.methods.verifyPageLoaded();
  await payment.methods.fillCardDetails({ ...card, billingCountry: process.env.SEED_COUNTRY ?? "United States" });
  await payment.methods.fillBillingAddress({ line1: "1 Test Street", zipCode: "10001", city: "New York", state: "New York" });
  await payment.methods.acceptTerms();
  const typedDigits = await payment.methods.cardNumberDigits();
  console.log("CARD VALUE LENGTH", typedDigits);
  await page.screenshot({ path: "test-results/seed-before-pay.png", fullPage: true });
  if (typedDigits !== card.cardNumber.length) throw new Error("Card number was not accepted by the form; not submitting.");
  await payment.methods.submitPayment();

  // Wait for the confirmation page (the journey leaves the payment step) and record what it shows.
  await page.waitForURL(url => !/\/payment/i.test(url.pathname), { timeout: 120_000 }).catch(() => undefined);
  await page.waitForTimeout(10_000);
  const text = (await page.locator("body").innerText()).replace(/\s+/g, " ");
  const out = process.env.SEED_BOOKING_OUT;
  if (out) fs.writeFileSync(out, JSON.stringify({ url: page.url(), text: text.slice(0, 4000) }, null, 2));
  await page.screenshot({ path: "test-results/seed-booking-confirmation.png", fullPage: true });
});
