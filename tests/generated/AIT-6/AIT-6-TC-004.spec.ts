// Generated for AIT-6-TC-004; replay status is recorded separately.
// Playwright automation generator: 2
import { test, expect } from "../../../src/fixtures/base.fixture.js";
import { requireTestData } from "../../../src/utils/test-data.utils.js";

test("AIT-6-TC-004", async ({ page, homepage: homepageFlow, flightSearch: flightSearchFlow }) => {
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
  await test.step("S4: Verify message Popular destinations are displayed", async () => {
    await common.expectVisible(page.getByText("Popular destinations", { exact: true }));

  });

  // S5
  await test.step("S5: When the customer opens the Destination field without typing, popular destinations are displayed for selection.", async () => {
    await common.expectVisible(page.getByText("Popular destinations", { exact: true }));

  });

});
