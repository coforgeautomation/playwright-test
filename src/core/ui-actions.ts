import {
  expect,
  type BrowserContext,
  type Frame,
  type FrameLocator,
  type Locator,
  type Page,
} from '@playwright/test';
import { StepRunner } from './step-runner';

type LocatorWaitState = 'attached' | 'detached' | 'visible' | 'hidden';
type ActionOptions = Parameters<Locator['click']>[0];
type ElementTimeoutOptions = { timeout?: number };
type LocatorDescriptor = {
  strategy: 'role' | 'label' | 'testId' | 'placeholder' | 'text' | 'css';
  value: string;
  role?: Parameters<Page['getByRole']>[0];
  exact?: boolean;
  scope?: string;
};

export class UIActions {
  private readonly defaultTimeout = 30_000;

  constructor(
    private readonly page: Page,
    private readonly steps: StepRunner,
  ) {}

  locator(descriptor: LocatorDescriptor): Locator {
    const root = descriptor.scope
      ? this.page.locator(`[role=${JSON.stringify(descriptor.scope)}]`)
      : this.page;
    switch (descriptor.strategy) {
      case 'role':
        if (!descriptor.role) {
          throw new Error('Role locator descriptor is missing its role');
        }
        return root.getByRole(descriptor.role, {
          name: descriptor.value,
          exact: descriptor.exact,
        });
      case 'label':
        return root.getByLabel(descriptor.value, { exact: descriptor.exact });
      case 'testId':
        return root.getByTestId(descriptor.value);
      case 'placeholder':
        return root.getByPlaceholder(descriptor.value, { exact: descriptor.exact });
      case 'text':
        return root.getByText(descriptor.value, { exact: descriptor.exact });
      case 'css':
        return root.locator(descriptor.value);
    }
  }

  openApplication(url = '/'): Promise<unknown> {
    return this.navigate(url, 'Open application');
  }

  private timeoutOptions<T extends ElementTimeoutOptions>(
    options: T | undefined,
  ): T {
    return { timeout: this.defaultTimeout, ...options } as T;
  }

  click(
    locator: Locator,
    description = 'target',
    options?: ActionOptions,
  ): Promise<void> {
    return this.steps.run(`Click: ${description}`, () =>
      locator.click(this.timeoutOptions(options)),
    );
  }

  dblclick(
    locator: Locator,
    description: string,
    options?: Parameters<Locator['dblclick']>[0],
  ): Promise<void> {
    return this.steps.run(`Double click: ${description}`, () =>
      locator.dblclick(this.timeoutOptions(options)),
    );
  }

  doubleClick(
    locator: Locator,
    description: string,
    options?: Parameters<Locator['dblclick']>[0],
  ): Promise<void> {
    return this.dblclick(locator, description, options);
  }

  hover(
    locator: Locator,
    description: string,
    options?: Parameters<Locator['hover']>[0],
  ): Promise<void> {
    return this.steps.run(`Hover: ${description}`, () =>
      locator.hover(this.timeoutOptions(options)),
    );
  }

  fill(
    locator: Locator,
    value: string,
    description = 'target',
    options?: Parameters<Locator['fill']>[1],
  ): Promise<void> {
    return this.steps.run(`Fill: ${description}`, () =>
      locator.fill(value, this.timeoutOptions(options)),
    );
  }

  clear(
    locator: Locator,
    description: string,
    options?: Parameters<Locator['clear']>[0],
  ): Promise<void> {
    return this.steps.run(`Clear: ${description}`, () =>
      locator.clear(this.timeoutOptions(options)),
    );
  }

  type(
    locator: Locator,
    text: string,
    description: string,
    options?: Parameters<Locator['pressSequentially']>[1],
  ): Promise<void> {
    return this.steps.run(`Type: ${description}`, () =>
      locator.pressSequentially(text, this.timeoutOptions(options)),
    );
  }

  press(
    locator: Locator,
    key: string,
    description = 'target',
    options?: Parameters<Locator['press']>[1],
  ): Promise<void> {
    return this.steps.run(`Press ${key}: ${description}`, () =>
      locator.press(key, this.timeoutOptions(options)),
    );
  }

  check(locator: Locator, description: string): Promise<void> {
    return this.steps.run(`Check: ${description}`, () =>
      locator.check({ timeout: this.defaultTimeout }),
    );
  }

  uncheck(
    locator: Locator,
    description: string,
    options?: Parameters<Locator['uncheck']>[0],
  ): Promise<void> {
    return this.steps.run(`Uncheck: ${description}`, () =>
      locator.uncheck(this.timeoutOptions(options)),
    );
  }

  setChecked(
    locator: Locator,
    checked: boolean,
    description: string,
    options?: Parameters<Locator['setChecked']>[1],
  ): Promise<void> {
    return this.steps.run(`Set checked to ${checked}: ${description}`, () =>
      locator.setChecked(checked, this.timeoutOptions(options)),
    );
  }

  selectOption(
    locator: Locator,
    values: Parameters<Locator['selectOption']>[0],
    description: string,
    options?: Parameters<Locator['selectOption']>[1],
  ): Promise<string[]> {
    return this.steps.run(`Select option: ${description}`, () =>
      locator.selectOption(values, this.timeoutOptions(options)),
    );
  }

  waitFor(
    locator: Locator,
    state: LocatorWaitState,
    description: string,
    timeout = this.defaultTimeout,
  ): Promise<void> {
    return this.steps.run(`Wait for ${state}: ${description}`, () =>
      locator.waitFor({ state, timeout }),
    );
  }

  waitForElement(
    locator: Locator,
    description: string,
    timeout = this.defaultTimeout,
  ): Promise<void> {
    return this.waitFor(locator, 'visible', description, timeout);
  }

  waitForElementToBeVisible(
    locator: Locator,
    description: string,
    timeout = this.defaultTimeout,
  ): Promise<void> {
    return this.waitFor(locator, 'visible', description, timeout);
  }

  waitForElementToBeHidden(
    locator: Locator,
    description: string,
    timeout = this.defaultTimeout,
  ): Promise<void> {
    return this.waitFor(locator, 'hidden', description, timeout);
  }

  waitForTimeout(milliseconds: number, description = 'UI delay'): Promise<void> {
    return this.steps.run(`Wait ${milliseconds} ms: ${description}`, () =>
      this.page.waitForTimeout(milliseconds),
    );
  }

  scrollIntoView(
    locator: Locator,
    description: string,
    timeout = this.defaultTimeout,
  ): Promise<void> {
    return this.steps.run(`Scroll to: ${description}`, () =>
      locator.scrollIntoViewIfNeeded({ timeout }),
    );
  }

  dragTo(
    source: Locator,
    target: Locator,
    description: string,
    options?: Parameters<Locator['dragTo']>[1],
  ): Promise<void> {
    return this.steps.run(`Drag: ${description}`, () =>
      source.dragTo(target, this.timeoutOptions(options)),
    );
  }

  uploadFiles(
    locator: Locator,
    files: Parameters<Locator['setInputFiles']>[0],
    description: string,
    options?: Parameters<Locator['setInputFiles']>[1],
  ): Promise<void> {
    return this.steps.run(`Upload files: ${description}`, () =>
      locator.setInputFiles(files, options),
    );
  }

  focus(
    locator: Locator,
    description: string,
  ): Promise<void> {
    return this.steps.run(`Focus: ${description}`, () => locator.focus());
  }

  blur(
    locator: Locator,
    description: string,
  ): Promise<void> {
    return this.steps.run(`Blur: ${description}`, () =>
      locator.evaluate((element: HTMLElement) => (element as HTMLElement).blur()),
    );
  }

  screenshot(
    locator: Locator,
    description: string,
    options?: Parameters<Locator['screenshot']>[0],
  ): Promise<Buffer> {
    return this.steps.run(`Capture element screenshot: ${description}`, () =>
      locator.screenshot(options),
    );
  }

  navigate(
    url: string,
    description: string,
    options?: Parameters<Page['goto']>[1],
  ): Promise<unknown> {
    return this.steps.run(`Navigate: ${description}`, () =>
      this.page.goto(url, { waitUntil: 'domcontentloaded', ...options }),
    );
  }

  goto(
    url: string,
    description: string,
    options?: Parameters<Page['goto']>[1],
  ): Promise<unknown> {
    return this.navigate(url, description, options);
  }

  reload(
    description = 'Reload the current page',
    options?: Parameters<Page['reload']>[0],
  ): Promise<unknown> {
    return this.steps.run(description, () =>
      this.page.reload({ ...options }),
    );
  }

  goBack(
    description = 'Navigate to the previous page',
    options?: Parameters<Page['goBack']>[0],
  ): Promise<unknown> {
    return this.steps.run(description, () => this.page.goBack(options));
  }

  goForward(
    description = 'Navigate to the next page',
    options?: Parameters<Page['goForward']>[0],
  ): Promise<unknown> {
    return this.steps.run(description, () => this.page.goForward(options));
  }

  waitForLoadState(
    state: 'load' | 'domcontentloaded' | 'networkidle' = 'load',
    description = `Wait for ${state}`,
    timeout = this.defaultTimeout,
  ): Promise<void> {
    return this.steps.run(description, () =>
      this.page.waitForLoadState(state, { timeout }),
    );
  }

  waitForPageLoad(
    description = 'Wait for page load',
    timeout = this.defaultTimeout,
  ): Promise<void> {
    return this.waitForLoadState('load', description, timeout);
  }

  waitForURL(
    url: Parameters<Page['waitForURL']>[0],
    description = 'Wait for page URL',
    options?: Parameters<Page['waitForURL']>[1],
  ): Promise<void> {
    return this.steps.run(description, () =>
      this.page.waitForURL(url, {
        timeout: this.defaultTimeout,
        ...options,
      }),
    );
  }

  waitForResponse(
    predicate: Parameters<Page['waitForResponse']>[0],
    description: string,
    options?: Parameters<Page['waitForResponse']>[1],
  ): Promise<Awaited<ReturnType<Page['waitForResponse']>>> {
    return this.steps.run(description, () =>
      this.page.waitForResponse(predicate, {
        timeout: this.defaultTimeout,
        ...options,
      }),
    );
  }

  waitForRequest(
    predicate: Parameters<Page['waitForRequest']>[0],
    description: string,
    options?: Parameters<Page['waitForRequest']>[1],
  ): Promise<Awaited<ReturnType<Page['waitForRequest']>>> {
    return this.steps.run(description, () =>
      this.page.waitForRequest(predicate, {
        timeout: this.defaultTimeout,
        ...options,
      }),
    );
  }

  waitForNavigation(
    description = 'Wait for navigation',
    options?: Parameters<Page['waitForNavigation']>[0],
  ): Promise<Awaited<ReturnType<Page['waitForNavigation']>>> {
    return this.steps.run(description, () =>
      this.page.waitForNavigation({
        timeout: this.defaultTimeout,
        ...options,
      }),
    );
  }

  waitForPopup(
    description = 'Wait for popup page',
    options?: { timeout?: number },
  ): Promise<Page> {
    return this.steps.run(description, () =>
      this.page.waitForEvent('popup', {
        timeout: this.defaultTimeout,
        ...options,
      }),
    );
  }

  waitForSelector(
    selector: string,
    description = `Wait for selector ${selector}`,
    options?: Parameters<Page['waitForSelector']>[1],
  ): Promise<Awaited<ReturnType<Page['waitForSelector']>>> {
    return this.steps.run(description, () =>
      this.page.waitForSelector(selector, {
        timeout: this.defaultTimeout,
        ...options,
      }),
    );
  }

  waitForFunction(
    pageFunction: Parameters<Page['waitForFunction']>[0],
    arg?: Parameters<Page['waitForFunction']>[1],
    options?: Parameters<Page['waitForFunction']>[2],
  ): Promise<Awaited<ReturnType<Page['waitForFunction']>>> {
    return this.steps.run('Wait for page function', () =>
      this.page.waitForFunction(pageFunction, arg, {
        timeout: this.defaultTimeout,
        ...options,
      }),
    );
  }

  textContent(
    locator: Locator,
    description: string,
    options?: Parameters<Locator['textContent']>[0],
  ): Promise<string | null> {
    return this.steps.run(`Read text: ${description}`, () =>
      locator.textContent(this.timeoutOptions(options)),
    );
  }

  inputValue(
    locator: Locator,
    description: string,
    options?: Parameters<Locator['inputValue']>[0],
  ): Promise<string> {
    return this.steps.run(`Read input value: ${description}`, () =>
      locator.inputValue(this.timeoutOptions(options)),
    );
  }

  getAttribute(
    locator: Locator,
    name: string,
    description: string,
    options?: Parameters<Locator['getAttribute']>[1],
  ): Promise<string | null> {
    return this.steps.run(`Read attribute ${name}: ${description}`, () =>
      locator.getAttribute(name, this.timeoutOptions(options)),
    );
  }

  isVisible(
    locator: Locator,
    description = 'Check element visibility',
  ): Promise<boolean> {
    return this.steps.run(description, () => locator.isVisible());
  }

  isEnabled(
    locator: Locator,
    description = 'Check element enabled state',
  ): Promise<boolean> {
    return this.steps.run(description, () => locator.isEnabled());
  }

  isChecked(
    locator: Locator,
    description = 'Check checkbox state',
  ): Promise<boolean> {
    return this.steps.run(description, () => locator.isChecked());
  }

  count(
    locator: Locator,
    description = 'Count matching elements',
  ): Promise<number> {
    return this.steps.run(description, () => Promise.resolve(locator.count()));
  }

  clickIfPresent(locator: Locator, description = 'optional control'): Promise<void> {
    return this.steps.run(`Click if present: ${description}`, async () => {
      const count = await locator.count();
      if (count > 1) {
        throw new Error(`Expected at most one optional control, found ${count}`);
      }
      if (count === 1 && await locator.isVisible()) {
        await locator.click({ timeout: this.defaultTimeout });
      }
    });
  }

  expectVisible(locator: Locator, description = 'target'): Promise<void> {
    return this.steps.run(`Expect visible: ${description}`, () => expect(locator).toBeVisible());
  }

  expectHidden(locator: Locator, description = 'target'): Promise<void> {
    return this.steps.run(`Expect hidden: ${description}`, () => expect(locator).toBeHidden());
  }

  expectEnabled(locator: Locator, description = 'target'): Promise<void> {
    return this.steps.run(`Expect enabled: ${description}`, () => expect(locator).toBeEnabled());
  }

  expectDisabled(locator: Locator, description = 'target'): Promise<void> {
    return this.steps.run(`Expect disabled: ${description}`, () => expect(locator).toBeDisabled());
  }

  expectValue(locator: Locator, value: string, description = 'target'): Promise<void> {
    return this.steps.run(`Expect value: ${description}`, () => expect(locator).toHaveValue(value));
  }

  expectContainsText(locator: Locator, expected: string, description = 'target'): Promise<void> {
    return this.steps.run(`Expect text: ${description}`, async () => {
      const tagName = await locator.evaluate(element => element.tagName.toLowerCase());
      if (tagName === 'input' || tagName === 'textarea') {
        const escaped = expected.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        await expect(locator).toHaveValue(new RegExp(escaped, 'i'));
      } else {
        await expect(locator).toContainText(expected);
      }
    });
  }

  expectSelected(locator: Locator, description = 'target'): Promise<void> {
    return this.steps.run(`Expect selected: ${description}`, async () => {
      const selected = await locator.getAttribute('aria-selected');
      const pressed = await locator.getAttribute('aria-pressed');
      if (selected !== null) return expect(locator).toHaveAttribute('aria-selected', 'true');
      if (pressed !== null) return expect(locator).toHaveAttribute('aria-pressed', 'true');
      await expect(locator).toBeChecked();
    });
  }

  expectUnselected(locator: Locator, description = 'target'): Promise<void> {
    return this.steps.run(`Expect unselected: ${description}`, async () => {
      const selected = await locator.getAttribute('aria-selected');
      const pressed = await locator.getAttribute('aria-pressed');
      if (selected !== null) return expect(locator).toHaveAttribute('aria-selected', 'false');
      if (pressed !== null) return expect(locator).toHaveAttribute('aria-pressed', 'false');
      await expect(locator).not.toBeChecked();
    });
  }

  getTitle(description = 'Read page title'): Promise<string> {
    return this.steps.run(description, () => this.page.title());
  }

  getURL(description = 'Read page URL'): Promise<string> {
    return this.steps.run(description, () => Promise.resolve(this.page.url()));
  }

  getPage(): Page {
    return this.page;
  }

  getContext(): BrowserContext {
    return this.page.context();
  }

  getPages(): Page[] {
    return this.page.context().pages();
  }

  async switchToPage(
    indexOrPage: number | Page,
    description = 'Switch to page',
  ): Promise<Page> {
    return this.steps.run(description, async () => {
      const target =
        typeof indexOrPage === 'number'
          ? this.page.context().pages()[indexOrPage]
          : indexOrPage;
      if (!target) {
        throw new Error(`Page not found for index or page reference: ${String(indexOrPage)}`);
      }
      await target.bringToFront();
      return target;
    });
  }

  async newPage(description = 'Open new page'): Promise<Page> {
    return this.steps.run(description, () => this.page.context().newPage());
  }

  newContextPage(description = 'Open new page'): Promise<Page> {
    return this.newPage(description);
  }

  createPage(description = 'Open new page'): Promise<Page> {
    return this.newPage(description);
  }

  closePage(
    page: Page = this.page,
    description = 'Close page',
  ): Promise<void> {
    return this.steps.run(description, () => page.close());
  }

  closeContext(
    description = 'Close browser context',
  ): Promise<void> {
    return this.steps.run(description, () => this.page.context().close());
  }

  getCookies(): Promise<Awaited<ReturnType<BrowserContext['cookies']>>> {
    return this.page.context().cookies();
  }

  addCookies(
    cookies: Parameters<BrowserContext['addCookies']>[0],
  ): Promise<void> {
    return this.page.context().addCookies(cookies);
  }

  clearCookies(): Promise<void> {
    return this.page.context().clearCookies();
  }

  storageState(
    options?: Parameters<BrowserContext['storageState']>[0],
  ): Promise<Awaited<ReturnType<BrowserContext['storageState']>>> {
    return this.page.context().storageState(options);
  }

  pageScreenshot(
    description = 'Capture page screenshot',
    options?: Parameters<Page['screenshot']>[0],
  ): Promise<Buffer> {
    return this.steps.run(description, () => this.page.screenshot(options));
  }

  frameLocator(selector: string): FrameLocator {
    return this.page.frameLocator(selector);
  }

  getFrame(
    selector: string | { name?: string; url?: string | RegExp },
  ): Frame | null {
    if (typeof selector === 'string') {
      return this.page.frames().find(
        (frame) => frame.name() === selector || frame.url().includes(selector),
      ) ?? null;
    }
    return this.page.frame(selector);
  }

  waitForFrame(
    selector: string,
    description = `Wait for frame ${selector}`,
    timeout = this.defaultTimeout,
  ): Promise<Frame> {
    return this.steps.run(description, async () => {
      const deadline = Date.now() + timeout;
      while (Date.now() < deadline) {
        const frame = this.getFrame(selector);
        if (frame) {
          return frame;
        }
        await this.page.waitForTimeout(Math.min(100, deadline - Date.now()));
      }
      throw new Error(`Frame "${selector}" was not available within ${timeout} ms`);
    });
  }

  switchToFrame(
    selector: string | { name?: string; url?: string | RegExp },
  ): Frame | null {
    return this.getFrame(selector);
  }

  switchFrame(
    selector: string | { name?: string; url?: string | RegExp },
  ): Frame | null {
    return this.switchToFrame(selector);
  }

  switchToDefaultContent(): void {
    this.page.mainFrame();
  }
}
