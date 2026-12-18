import type { Locator, Page } from '@playwright/test';

export class ExtrasPageLocators {
  constructor(private readonly page: Page) {}

  get heading(): Locator {
    return this.page.getByRole('heading', { name: 'Extras', exact: true });
  }

  get priorityAccessHeading(): Locator {
    return this.page.getByRole('heading', { name: 'Priority access', exact: true });
  }

  get priorityAccessGuestCheckboxes(): Locator {
    return this.page.getByRole('checkbox');
  }

  get priorityAccessContinueButton(): Locator {
    return this.page.getByRole('button', { name: 'Continue', exact: true });
  }

  get donationHeading(): Locator {
    return this.page.getByRole('heading', { name: 'Donation', exact: true });
  }

  get donationContinueButton(): Locator {
    return this.page.getByRole('button', { name: 'Continue', exact: true });
  }

  get loungeAccessHeading(): Locator {
    return this.page.getByRole('heading', {
      name: /^(?=.*(?:Lounge|Club)).*\saccess$/i,
    });
  }

  get loungeFlightTabs(): Locator {
    return this.page.getByRole('tab');
  }

  get checkoutButton(): Locator {
    return this.page.getByRole('button', {
      name: /^(Check out|Continue(?: without extras)?)$/i,
    });
  }

  get loungeContinueButton(): Locator {
    return this.page.getByRole('button', { name: 'Continue', exact: true });
  }

  get availableAncillaryAddButtons(): Locator {
    return this.page.getByRole('button', { name: 'Add', exact: true });
  }

  get loungePromptDialog(): Locator {
    return this.page
      .getByRole('dialog')
      .filter({ has: this.page.getByRole('heading', { name: 'Lounge access not included', exact: true }) });
  }

  get continueWithoutLoungeButton(): Locator {
    return this.loungePromptDialog
      .getByRole('button', { name: 'Continue without lounge', exact: true })
      .last();
  }

  ancillaryCard(name: string): Locator {
    return this.page
      .getByText(new RegExp(`^${escapeRegExp(name)}$`, 'i'))
      .locator('xpath=ancestor::*[.//button[normalize-space(.)="Add"]][1]');
  }

  ancillaryAddButton(name: string): Locator {
    return this.ancillaryCard(name).getByRole('button', { name: 'Add', exact: true });
  }

  loungeFlightTab(route: string): Locator {
    return this.page.getByRole('tab', { name: route, exact: true });
  }

  loungeGuestCheckboxes(route: string): Locator {
    return this.page.getByRole('tabpanel', { name: route, exact: true }).getByRole('checkbox');
  }

  /** Guest checkboxes on the lounge page when the booking has a single sector (no flight tabs). */
  get loungeGuestCheckboxesOnPage(): Locator {
    return this.page.getByRole('checkbox');
  }

  loungeGuestCheckbox(name: string): Locator {
    return this.page.getByRole('checkbox', { name: new RegExp(escapeRegExp(name), 'i') });
  }
  get firstClassLoungeHeading(): Locator { return this.page.getByText('First class lounge', { exact: true }); }

  /** The Extras tile that holds the First class lounge, so its status labels are not confused with other tiles. */
  get firstClassLoungeTile(): Locator {
    // The nearest ancestor that holds the tile's own action (Add/View) or its Included label, so another tile's "Included" is never read as this one's.
    return this.firstClassLoungeHeading.locator('xpath=ancestor::*[.//button or .//*[normalize-space(.)="Included"]][1]');
  }

  get loungeAddedStatus(): Locator { return this.firstClassLoungeTile.getByText('1 x Added', { exact: true }); }

  get loungeIncludedLabel(): Locator { return this.firstClassLoungeTile.getByText('Included', { exact: true }); }
  get loungeDiscountPercentage(): Locator { return this.ancillaryCard('Lounge Access').getByText(/\d+\s*%/); }
  loungeAirportText(airport: string): Locator { return this.page.getByText(airport); }
  get loungeAccessTile(): Locator { return this.page.getByText('Lounge Access', { exact: true }); }
  loungeAccessDuration(duration: string): Locator { return this.page.getByText(duration); }
  /** The lounge page banner. The site names the image file `lounge-teaser.png` (the generic image) and gives it no usable alt text, so it is found by its file. */
  /** The line under the lounge page title, for example "Relax at our The Club in Boston". */
  get loungeSubHeading(): Locator { return this.page.getByText(/^Relax at our .+ in .+$/).first(); }
  /** The amenities shown on the lounge page (each is a plain text item with an icon). */
  get loungeAmenities(): Locator { return this.page.getByText(/^(Wi-Fi|Conference|Flight information|Disabled Access|Shower facilities)$/); }
  get loungePageImage(): Locator { return this.page.locator('img.main-img[src*="lounge-teaser"]').first(); }
  get bookingSummaryPurchasedStatus(): Locator { return this.page.getByText('Purchased', { exact: true }); }







}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
