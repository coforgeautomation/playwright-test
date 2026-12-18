import type { Locator, Page } from '@playwright/test';
import { BasePage } from '../../core/base-page';
import { ExtrasPageLocators } from './extraspageLocators';

export class ExtrasPageMethods extends BasePage {
  readonly locators: ExtrasPageLocators;

  constructor(page: Page) {
    super(page, 'Extras');
    this.locators = new ExtrasPageLocators(page);
  }

  async verifyPageLoaded(): Promise<void> {
    await this.steps.run('Verify the extras page is displayed', async () => {
      await this.locators.heading.waitFor({ state: 'visible' });
      await this.captureScreenshot('extras');
    });
  }

  /** The Lounge Access tile (with an Add action) is offered on the Extras page. */
  async verifyLoungeTileAvailable(): Promise<void> {
    await this.steps.run('Verify the Lounge Access tile is offered in extras', async () => {
      await this.locators.ancillaryCard('Lounge Access').waitFor({ state: 'visible' });
      await this.captureScreenshot('lounge');
    });
  }

  /** Every Lounge line in the booking summary shows the expected guest count, for example "Lounge(2)". */
  async verifyLoungeSummaryGuestCount(guestCount: number): Promise<void> {
    await this.steps.run(`Verify the summary lists lounge access for ${guestCount} guest(s)`, async () => {
      const lines = this.page.getByRole('button', { name: /^Lounge\(\d+\)$/ });
      await lines.first().waitFor({ state: 'visible' });
      const names = await lines.allInnerTexts();
      const mismatched = names.map(name => name.replace(/\s+/g, '')).filter(name => name !== `Lounge(${guestCount})`);
      if (mismatched.length > 0) {
        throw new Error(`Expected every lounge line to show ${guestCount} guest(s), found: ${mismatched.join(', ')}.`);
      }
    });
  }

  /** A lounge tab for the sector exists, for example "BOS - AUH". */
  async verifyLoungeSegmentListed(route: string): Promise<void> {
    await this.steps.run(`Verify the lounge page lists the segment ${route}`, async () => {
      await this.locators.loungeFlightTab(route).waitFor({ state: 'visible', timeout: 30000 });
    });
  }

  /** No lounge tab for the sector, for example the Economy sector "JFK - BOS". The tabs must have loaded first, so a page that has not rendered yet cannot pass. */
  async verifyLoungeSegmentNotListed(route: string): Promise<void> {
    await this.steps.run(`Verify the lounge page does not list the segment ${route}`, async () => {
      await this.locators.loungeFlightTabs.first().waitFor({ state: 'visible', timeout: 30000 });
      const count = await this.locators.loungeFlightTab(route).count();
      if (count > 0) throw new Error(`The lounge page lists the segment ${route}, which should not offer a lounge.`);
    });
  }

  async verifyLoungeHeadingVisible(): Promise<void> {
    await this.steps.run('Verify the lounge heading is visible', async () => {
      await this.locators.loungeAccessHeading.waitFor({ state: 'visible', timeout: 30000 });
    });
  }

  async verifyLoungeSubHeadingVisible(): Promise<void> {
    await this.steps.run('Verify the lounge sub-heading is visible', async () => {
      await this.locators.loungeSubHeading.waitFor({ state: 'visible', timeout: 30000 });
    });
  }

  /** At least two amenities are listed, so a page that shows a single stray label does not pass as a list. */
  async verifyLoungeAmenitiesVisible(): Promise<void> {
    await this.steps.run('Verify the lounge amenities list is visible', async () => {
      await this.locators.loungeAmenities.first().waitFor({ state: 'visible', timeout: 30000 });
      const shown = await this.locators.loungeAmenities.count();
      if (shown < 2) throw new Error(`Expected a list of lounge amenities, found ${shown}.`);
    });
  }

  /** The banner image is visible and actually loaded (not a broken image). */
  async verifyLoungeImageLoaded(): Promise<void> {
    await this.steps.run('Verify the lounge image is visible and not broken', async () => {
      const image = this.locators.loungePageImage;
      await image.waitFor({ state: 'visible', timeout: 30000 });
      const loaded = await image.evaluate((element) => (element as HTMLImageElement).complete && (element as HTMLImageElement).naturalWidth > 0);
      if (!loaded) throw new Error('The lounge image did not load (it is a broken image).');
    });
  }

  /** The cart summary shows the lounge line ("Lounge(1)") and the amount to pay. */
  async verifyLoungeAmountInCartSummary(): Promise<void> {
    await this.steps.run('Verify the cart summary lists the lounge access with its amount', async () => {
      await this.page.getByRole('button', { name: /^Lounge\(\d+\)$/ }).first().waitFor({ state: 'visible', timeout: 30000 });
      const amount = this.page.getByText(/^(AED|USD)\s?[\d,]+(\.\d+)?$/).last();
      await amount.waitFor({ state: 'visible', timeout: 15000 });
    });
  }

  /** The lounge page banner ("Relax at our <lounge> in <airport>") names the airport the lounge details are for. */
  async verifyLoungeDetailsForAirport(airport: string): Promise<void> {
    await this.steps.run(`Verify the lounge page shows lounge details for ${airport}`, async () => {
      const banner = this.page.locator('.banner-description').first();
      await banner.waitFor({ state: 'visible' });
      const text = (await banner.innerText()).replace(/\s+/g, ' ');
      if (!text.toLowerCase().includes(airport.toLowerCase())) {
        throw new Error(`The lounge page shows "${text}", not lounge details for ${airport}.`);
      }
    });
  }

  /** The lounge page offers the stated access duration, for example "4 hours". */
  async verifyLoungeAccessDuration(duration: string): Promise<void> {
    await this.steps.run(`Verify the lounge page shows ${duration} of lounge access`, async () => {
      await this.page.getByText(duration, { exact: true }).first().waitFor({ state: 'visible' });
    });
  }

  async verifyNoLoungeDetailsForAirport(airport: string): Promise<void> {
    await this.steps.run(`Verify the lounge page does not show lounge details for ${airport}`, async () => {
      const banner = this.page.locator('.banner-description').first();
      await banner.waitFor({ state: 'visible' });
      const text = (await banner.innerText()).replace(/\s+/g, ' ');
      if (text.toLowerCase().includes(airport.toLowerCase())) {
        throw new Error(`The lounge page unexpectedly shows lounge details for ${airport}: "${text}".`);
      }
    });
  }

  /** Guest checkbox by position on the lounge page ("Passenger 1" is the first guest listed), whatever the synthetic names are. */
  private loungeGuestAt(position: number): Locator {
    return this.locators.loungeGuestCheckboxesOnPage.nth(position - 1);
  }

  async selectLoungeGuestByPosition(position: number): Promise<void> {
    await this.steps.run(`Select the lounge checkbox for passenger ${position}`, async () => {
      const guest = this.loungeGuestAt(position);
      await guest.waitFor({ state: 'visible' });
      if (!(await guest.isChecked())) await this.ui.check(guest, `passenger ${position} lounge checkbox`);
    });
  }

  async verifyLoungeGuestUnchecked(position: number): Promise<void> {
    await this.steps.run(`Verify the lounge checkbox for passenger ${position} is unchecked`, async () => {
      const guest = this.loungeGuestAt(position);
      await guest.waitFor({ state: 'visible' });
      if (await guest.isChecked()) throw new Error(`The lounge checkbox for passenger ${position} is already checked.`);
    });
  }

  /** The lounge page shows a price per guest, for example "USD60.00 per guest". */
  async verifyLoungePricePerGuestDisplayed(): Promise<void> {
    await this.steps.run('Verify the lounge price per guest is displayed', async () => {
      await this.page.getByText('per guest', { exact: true }).first().waitFor({ state: 'visible' });
      await this.page.getByText(/^[A-Z]{3}\s?\d[\d,.]*$/).first().waitFor({ state: 'visible' });
    });
  }

  /** Opens the lounge page from the Lounge Access tile unless it is already open. */
  async openLoungeAccess(): Promise<void> {
    await this.steps.run('Open the lounge access page', async () => {
      if (await this.locators.loungeAccessHeading.isVisible()) return;
      // During booking the tile is called "Lounge Access"; on the Manage trip page after booking it is called "Business lounge".
      const bookingTile = this.locators.ancillaryAddButton('Lounge Access');
      const tripTile = this.page.getByRole('button', { name: 'Add Business lounge', exact: true });
      await bookingTile.or(tripTile).first().waitFor({ state: 'visible', timeout: 60000 });
      const tile = (await bookingTile.isVisible()) ? bookingTile : tripTile;
      await this.ui.click(tile, 'add lounge access');
      // The lounge page loads slowly after a booking has been made (a spinner shows first).
      await this.locators.loungeAccessHeading.waitFor({ state: 'visible', timeout: 60000 });
    });
  }

  async verifyLoungeAccessAvailable(): Promise<void> {
    await this.steps.run('Verify lounge access is displayed in extras', async () => {
      await this.locators.loungeAccessHeading.waitFor({ state: 'visible' });
      await this.captureScreenshot('lounge');
    });
  }

  async selectLoungeFlight(route: string): Promise<void> {
    await this.steps.run(`Select flight ${route} for lounge access`, async () => {
      await this.verifyLoungeAccessAvailable();
      await this.ui.click(this.locators.loungeFlightTab(route), `flight ${route}`);
    });
  }

  async selectLoungeGuests(names: string[]): Promise<void> {
    await this.steps.run('Select guests for lounge access', async () => {
      if (names.length === 0) {
        throw new TypeError('At least one guest must be selected for lounge access.');
      }
      for (const name of names) {
        const guest = this.locators.loungeGuestCheckbox(name);
        await this.ui.waitFor(guest, 'visible', `guest ${name}`);
        if (!(await guest.isChecked())) {
          await this.ui.check(guest, `guest ${name}`);
        }
      }
    });
  }

  async selectAllAvailableLoungeGuestsForEveryFlight(): Promise<void> {
    await this.steps.run('Select available lounge guests for every flight', async () => {
      await this.verifyLoungeAccessAvailable();
      const tabs = this.locators.loungeFlightTabs;
      const tabCount = await tabs.count();
      if (tabCount === 0) {
        // A single-sector booking has no flight tabs: the guest checkboxes sit directly on the lounge page.
        const guests = this.locators.loungeGuestCheckboxesOnPage;
        const guestCount = await guests.count();
        let selected = 0;
        for (let guestIndex = 0; guestIndex < guestCount; guestIndex += 1) {
          const guest = guests.nth(guestIndex);
          if (await guest.isEnabled()) {
            if (!(await guest.isChecked())) {
              await this.ui.check(guest, `available guest ${guestIndex + 1}`);
            }
            selected += 1;
          }
        }
        if (selected === 0) {
          throw new Error('No guests were eligible for lounge access.');
        }
        return;
      }

      let selectedGuestCount = 0;
      for (let tabIndex = 0; tabIndex < tabCount; tabIndex += 1) {
        const route = (await tabs.nth(tabIndex).innerText()).trim();
        if (!route) {
          throw new Error(`Could not read the route for lounge sector ${tabIndex + 1}.`);
        }
        await this.ui.click(this.locators.loungeFlightTab(route), `flight ${route}`);

        const guests = this.locators.loungeGuestCheckboxes(route);
        const guestCount = await guests.count();
        for (let guestIndex = 0; guestIndex < guestCount; guestIndex += 1) {
          const guest = guests.nth(guestIndex);
          if (await guest.isEnabled()) {
            if (!(await guest.isChecked())) {
              await this.ui.check(guest, `available guest ${guestIndex + 1} on ${route}`);
            }
            selectedGuestCount += 1;
          }
        }
      }

      if (selectedGuestCount === 0) {
        throw new Error('No guests were eligible for lounge access on any flight sector.');
      }
    });
  }

  /** Ticks only the first guest on every flight sector of the lounge page (or on the page itself for a single sector). */
  async selectFirstLoungeGuestForEveryFlight(): Promise<void> {
    await this.steps.run('Select the first guest for lounge access on every flight', async () => {
      await this.verifyLoungeAccessAvailable();
      const tabs = this.locators.loungeFlightTabs;
      const tabCount = await tabs.count();
      const pick = async (guests: Locator, label: string) => {
        const guest = guests.first();
        await guest.waitFor({ state: 'visible' });
        if (!(await guest.isChecked())) await this.ui.check(guest, `first guest on ${label}`);
      };
      if (tabCount === 0) {
        await pick(this.locators.loungeGuestCheckboxesOnPage, 'the lounge page');
        return;
      }
      for (let tabIndex = 0; tabIndex < tabCount; tabIndex += 1) {
        const route = (await tabs.nth(tabIndex).innerText()).trim();
        await this.ui.click(this.locators.loungeFlightTab(route), `flight ${route}`);
        await pick(this.locators.loungeGuestCheckboxes(route), route);
      }
    });
  }

  async continueFromLoungeAccess(): Promise<void> {
    await this.steps.run('Continue from lounge selection', async () => {
      await this.ui.click(this.locators.loungeContinueButton, 'continue from lounge');
    });
  }

  async addAncillary(name: string): Promise<void> {
    await this.steps.run(`Add the ${name} ancillary`, async () => {
      await this.verifyPageLoaded();
      const addButton = this.locators.ancillaryAddButton(name);
      await this.ui.waitFor(addButton, 'visible', `${name} add button`);
      if (!(await addButton.isEnabled())) {
        throw new Error(`${name} is not available to add.`);
      }
      await this.ui.click(addButton, `add ${name}`);
    });
  }

  async addAllAvailableAncillaries(): Promise<number> {
    return this.steps.run('Add every available ancillary', async () => {
      await this.verifyPageLoaded();
      const addButtons = this.locators.availableAncillaryAddButtons;
      const availableCount = await addButtons.count();
      if (availableCount === 0) {
        throw new Error('No available ancillary options were found on the extras page.');
      }

      let addedCount = 0;
      while (addedCount < availableCount) {
        const remainingBeforeClick = await addButtons.count();
        const button = addButtons.first();
        await button.waitFor({ state: 'visible' });
        if (!(await button.isEnabled())) {
          throw new Error(`Ancillary option ${addedCount + 1} is not available to add.`);
        }
        await this.ui.click(button, `add ancillary option ${addedCount + 1}`);
        let skippedDonation = false;
        if (await this.locators.priorityAccessHeading.isVisible()) {
          await this.selectAllPriorityAccessGuests();
        }
        if (await this.locators.donationHeading.isVisible()) {
          skippedDonation = true;
          await this.steps.run('Continue without making a donation', async () => {
            await this.ui.click(
              this.locators.donationContinueButton,
              'continue without donation',
            );
            await this.locators.donationHeading.waitFor({ state: 'hidden' });
          });
        }
        const remainingAfterClick = await addButtons.count();
        if (remainingAfterClick >= remainingBeforeClick) {
          if (skippedDonation) {
            break;
          }
          throw new Error(
            `The ancillary option ${addedCount + 1} was not marked as added.`,
          );
        }
        addedCount += 1;
      }
      return addedCount;
    });
  }

  private async selectAllPriorityAccessGuests(): Promise<void> {
    await this.steps.run('Select every eligible guest for Priority access', async () => {
      const guests = this.locators.priorityAccessGuestCheckboxes;
      const guestCount = await guests.count();
      let selectedCount = 0;

      for (let index = 0; index < guestCount; index += 1) {
        const guest = guests.nth(index);
        if (await guest.isEnabled()) {
          if (!(await guest.isChecked())) {
            await this.ui.check(guest, `Priority access guest ${index + 1}`);
          }
          selectedCount += 1;
        }
      }

      if (selectedCount === 0) {
        throw new Error('No guests were eligible for Priority access.');
      }

      await this.ui.click(
        this.locators.priorityAccessContinueButton,
        'continue from Priority access',
      );
      await this.locators.priorityAccessHeading.waitFor({ state: 'hidden' });
    });
  }

  /** Presses Continue/Check out and leaves any lounge prompt open, so the prompt itself can be verified. */
  async continueWithoutHandlingLoungePrompt(): Promise<void> {
    await this.steps.run('Continue from extras without handling the lounge prompt', async () => {
      await this.ui.click(this.locators.checkoutButton, 'checkout');
    });
  }

  /** The lounge non-selection validation pop-up is shown and the traveller is still on the Extras page. */
  async verifyLoungePromptDisplayed(): Promise<void> {
    await this.steps.run('Verify the lounge non-selection validation pop-up', async () => {
      await this.locators.loungePromptDialog.waitFor({ state: 'visible' });
      // The modal hides the page behind it from the accessibility tree, so confirm the journey did not move on via the URL.
      if (/payment/i.test(this.page.url())) {
        throw new Error('The traveller reached the payment page instead of being stopped by the lounge prompt.');
      }
      await this.captureScreenshot('lounge');
    });
  }

  /** The Business Value warning popup lets the traveller either continue without a lounge or add one. */
  async verifyLoungePromptOptions(): Promise<void> {
    await this.steps.run('Verify the lounge prompt offers both options', async () => {
      const dialog = this.locators.loungePromptDialog;
      await this.ui.expectVisible(dialog.getByRole('button', { name: 'Continue without lounge', exact: true }).filter({ hasText: 'Continue without lounge' }), 'Continue without lounge button');
      await this.ui.expectVisible(dialog.getByRole('button', { name: /Add Lounge Access/i }).filter({ hasText: /Add Lounge Access/i }).first(), 'Add Lounge Access button');
    });
  }

  async checkout(): Promise<void> {
    await this.steps.run('Continue from extras checkout', async () => {
      await this.ui.click(this.locators.checkoutButton, 'checkout');
      const loungePrompt = this.locators.loungePromptDialog;
      if (await loungePrompt.isVisible()) {
        await this.steps.run('Review the lounge access prompt', async () => {
          await this.captureScreenshot('lounge');
          await this.ui.click(
            this.locators.continueWithoutLoungeButton,
            'continue without lounge',
          );
          await loungePrompt.waitFor({ state: 'hidden' });
        });
      }
    });
  }
  async verifyFirstClassLoungeIncluded(): Promise<void> { await this.steps.run('Verify the First class lounge is 1 x Added and Included', async () => { await this.ui.expectVisible(this.locators.firstClassLoungeHeading, 'First class lounge'); await this.ui.expectVisible(this.locators.loungeAddedStatus, '1 x Added status'); await this.ui.expectVisible(this.locators.loungeIncludedLabel, 'Included label'); }); }
  /** Business Comfort / Deluxe: the First class lounge is a paid upsell, so its tile has an Add button and is not already added. */
  async verifyFirstClassLoungeOfferedForPurchase(): Promise<void> { await this.steps.run('Verify the First class lounge is offered as a paid upsell', async () => { await this.ui.expectVisible(this.locators.firstClassLoungeHeading, 'First class lounge'); await this.ui.expectVisible(this.locators.firstClassLoungeTile.getByRole('button', { name: 'Add', exact: true }), 'Add button on the First class lounge tile'); await this.ui.expectHidden(this.locators.loungeAddedStatus, '1 x Added status'); }); }
  /** Economy fares are never eligible for the First class lounge. */
  async verifyFirstClassLoungeNotOffered(): Promise<void> { await this.steps.run('Verify the First class lounge is not offered', async () => { await this.ui.expectHidden(this.locators.firstClassLoungeHeading, 'First class lounge'); }); }
  /** The complimentary Business lounge is listed under the passenger in the booking summary as Complimentary / Included. */
  async verifyComplimentaryLoungeInSummary(): Promise<void> { await this.steps.run('Verify the complimentary lounge is shown in the booking summary', async () => { await this.ui.expectVisible(this.page.getByText(/^\s*Complimentary\b/i).filter({ hasText: /Included/i }).first(), 'Complimentary / Included label in the summary'); await this.ui.expectVisible(this.page.getByRole('button', { name: /lounge/i }).first(), 'lounge benefit in the summary'); }); }
  async verifyLoungeDiscountPercentageDisplayed(): Promise<void> { await this.steps.run('Verify the Lounge Access tile displays a discount percentage', async () => { await this.ui.expectVisible(this.locators.loungeDiscountPercentage, 'Lounge Access discount percentage'); }); }
  async verifyLoungeTileNotShown(): Promise<void> { await this.steps.run('Verify the Lounge Access tile is not shown', async () => { await this.ui.expectHidden(this.locators.loungeAccessTile, 'Lounge Access tile'); }); }
  async verifyLoungePurchasedInBookingSummary(): Promise<void> { await this.steps.run('Verify the Booking Summary lists the purchased lounge with a purchased status', async () => { await this.ui.expectVisible(this.locators.bookingSummaryPurchasedStatus, 'purchased lounge status in booking summary'); }); }





}
