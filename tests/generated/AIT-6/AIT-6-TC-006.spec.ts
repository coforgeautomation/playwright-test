// Generated for AIT-6-TC-006; replay status is recorded separately.
// Playwright automation generator: 2
import { test, expect } from "../../../src/fixtures/base.fixture.js";
import { requireTestData } from "../../../src/utils/test-data.utils.js";

test("AIT-6-TC-006", async ({ page, homepage: homepageFlow, flightSearch: flightSearchFlow }) => {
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
  await test.step("S3: Click Origin field", async () => {
    await common.click(flightSearch.origin);
  });

  // S4
  await test.step("S4: Enter AUH in Origin field", async () => {
    await flightSearch.fillAirport("origin", requireTestData("originSearchValue"));

  });

  // S5
  await test.step("S5: Wait for airport suggestions", async () => {
    await flightSearch.waitForAirportSuggestions(requireTestData("originSearchValue"));
  });

  // S6
  await test.step("S6: Select suggestion matching AUH from airport suggestions", async () => {
    await flightSearch.selectFirstAirportSuggestion("origin");
  });

  // S7
  await test.step("S7: Click Search", async () => {
    await flightSearch.submitSearch();
  });

  // S8
  await test.step("S8: Verify Destination selection component is opened", async () => {
    await common.expectVisible(flightSearch.destination);

  });

});
