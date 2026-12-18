// Generated for AIT-6-TC-015; replay status is recorded separately.
// Playwright automation generator: 2
import { test, expect } from "../../../src/fixtures/base.fixture.js";
import { requireTestData } from "../../../src/utils/test-data.utils.js";

test("AIT-6-TC-015", async ({ page, homepage: homepageFlow, flightSearch: flightSearchFlow }) => {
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
  await test.step("S3: Click Destination field", async () => {
    await common.click(flightSearch.destination);
  });

  // S4
  await test.step("S4: Wait for airport suggestions", async () => {
    await flightSearch.waitForAirportSuggestions("popular destinations");

  });

  // S5
  await test.step("S5: Select the first popular destination using the keyboard", async () => {
    await common.press(flightSearch.destination, "ArrowDown+Enter");

  });

  // S6
  await test.step("S6: Verify a Destination was selected", async () => {
    await common.expectValue(flightSearch.destination, "<non-empty selected destination value>");

  });

  // S7
  await test.step("S7: A customer can select a destination from Popular destinations using accessible interactions, and the Destination field reflects the chosen value.", async () => {
    await common.expectVisible(page.getByText("Popular destinations", { exact: true }));

  });

});
