// Generated for AIT-6-TC-012; replay status is recorded separately.
// Playwright automation generator: 2
import { test, expect } from "../../../src/fixtures/base.fixture.js";
import { requireTestData } from "../../../src/utils/test-data.utils.js";

test("AIT-6-TC-012", async ({ page, homepage: homepageFlow, flightSearch: flightSearchFlow }) => {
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
  await test.step("S3: Click Multi City trip type", async () => {
    await flightSearch.selectJourneyType("multiCity");

  });

  // S4
  await test.step("S4: Verify page navigation Multi City itinerary inputs are displayed", async () => {
    await common.expectVisible(flightSearch.journeyTypeLocator("multiCity"));

  });

  // S5
  await test.step("S5: Verify selected option Multi City trip type is selected", async () => {
    await common.expectSelected(flightSearch.journeyTypeLocator("multiCity"));

  });

  // S6
  await test.step("S6: The customer can select Multi City and the widget displays the multi-segment itinerary inputs with Multi City selected.", async () => {
    await common.expectVisible(page.getByText("Flight 1", { exact: true }));

  });

});
