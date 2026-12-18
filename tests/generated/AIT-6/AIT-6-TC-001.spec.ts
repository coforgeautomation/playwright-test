// Generated for AIT-6-TC-001; replay status is recorded separately.
// Playwright automation generator: 2
import { test, expect } from "../../../src/fixtures/base.fixture.js";
import { requireTestData } from "../../../src/utils/test-data.utils.js";

test("AIT-6-TC-001", async ({ page, homepage: homepageFlow, flightSearch: flightSearchFlow }) => {
  const common = flightSearchFlow.methods.ui;
  const flightSearch = flightSearchFlow.methods;
  const home = homepageFlow.methods;
  let flightSearchOutcome: Awaited<ReturnType<typeof flightSearch.waitForSearchOutcome>> | undefined;

  // S1
  await test.step("S1: Open application", async () => {
    await homepageFlow.openApplication("https://www.etihad.com/en-in/");

  });

  // S2
  await test.step("S2: Wait for page load", async () => {
    await expect(page).toHaveURL("https://www.etihad.com/en-in/");

  });

  // S3
  await test.step("S3: Verify selected option Round Trip trip type is selected", async () => {
    await common.expectSelected(flightSearch.journeyTypeLocator("roundTrip"));

  });

  // S4
  await test.step("S4: The flight search widget loads with Round Trip selected as the default journey type.", async () => {
    await common.expectSelected(flightSearch.journeyTypeLocator("roundTrip"));

  });

});
