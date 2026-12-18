import fs from "node:fs";
import path from "node:path";
import { test, expect } from "../../src/fixtures/base.fixture";

// Local-only helper: keeps one headed browser open and runs the snippets written to <SIGNUP_DIR>/cmd.js, so an account can
// be created across a manual OTP step. After each snippet it writes the visible form fields to state.json and a screenshot.
const dir = process.env.SIGNUP_DIR ?? "";

test("sign-up session", async ({ page, homepage }) => {
  test.skip(!dir, "SIGNUP_DIR is not set");
  test.setTimeout(30 * 60_000);
  const AsyncFunction = Object.getPrototypeOf(async () => undefined).constructor as new (...args: string[]) => (...args: unknown[]) => Promise<unknown>;
  const snapshot = async (result: unknown) => {
    const fields = await page.locator("input:visible, select:visible, textarea:visible, button:visible, [role=combobox]:visible, [role=checkbox]:visible, h1:visible, h2:visible, [role=alert]:visible, .error:visible, mat-error:visible").evaluateAll(els =>
      els.map(e => `${e.tagName}|id=${e.id}|name=${e.getAttribute("name") ?? ""}|type=${e.getAttribute("type") ?? ""}|ph=${e.getAttribute("placeholder") ?? ""}|val=${(e as HTMLInputElement).value ?? ""}|${(e.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 60)}`));
    fs.writeFileSync(path.join(dir, "state.json"), JSON.stringify({ url: page.url(), result: String(result ?? ""), fields }, null, 1));
    await page.screenshot({ path: path.join(dir, "screen.png") }).catch(() => undefined);
  };
  await homepage.openApplication(process.env.SIGNUP_START_URL ?? "https://www.ppe.etihad.com/en-in/etihadguest/join");
  await page.waitForTimeout(6000);
  await snapshot("ready");
  let last = "";
  const deadline = Date.now() + 29 * 60_000;
  while (Date.now() < deadline && !fs.existsSync(path.join(dir, "stop"))) {
    const file = path.join(dir, "cmd.js");
    const code = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
    if (code && code !== last) {
      last = code;
      let result: unknown;
      try {
        result = await new AsyncFunction("page", "expect", code)(page, expect);
      } catch (error) {
        result = `ERROR: ${error instanceof Error ? error.message.slice(0, 500) : String(error)}`;
      }
      await snapshot(result);
    }
    await page.waitForTimeout(1500);
  }
});
