import type { Page } from '@playwright/test';
import { BaseFlow } from '../../core/base-flow';
import type { PassengerCounts } from '../../models/flightSearchCriteria';
import { selectSyntheticGuestInformation } from '../../data/synthetic-passenger-data';
import { GuestInfoPageMethods } from './guest-infopagemethods';

export class GuestInfoPageFlows extends BaseFlow {
  readonly methods: GuestInfoPageMethods;
  private additionalDateOfBirths: string[] = [];

  constructor(page: Page) {
    super('GuestInfoPageFlows');
    this.methods = new GuestInfoPageMethods(page);
  }

  async verifyGuestInformationPage(): Promise<void> {
    await this.steps.run('Verify the guest information page', async () => {
      await this.methods.verifyPageLoaded();
    });
  }

  async enterGuestAndContactInformation(
    passengerCounts: PassengerCounts,
  ): Promise<void> {
    await this.steps.run('Enter guest details and continue to Seat Page', async () => {
      const guestInformation = await selectSyntheticGuestInformation(passengerCounts);
      await this.methods.fillTravelerNames(guestInformation.travelers);
      await this.methods.fillVisibleDateOfBirths(guestInformation.visibleDateOfBirths);
      await this.methods.fillContactDetails(guestInformation.contact);
      this.additionalDateOfBirths = guestInformation.additionalDateOfBirths;
      await this.methods.continue();
      if (this.additionalDateOfBirths.length > 0) {
        if (await this.methods.fillMissingDateOfBirths(this.additionalDateOfBirths)) {
          await this.methods.continue();
        }
      }
    });
  }

  async continueToSeatSelection(): Promise<void> {
    await this.steps.run('Continue to seat selection', async () => {
      
    });
  }

}
