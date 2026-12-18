import type { Page } from '@playwright/test';
import { BaseFlow } from '../../core/base-flow';
import { ExtrasPageMethods } from './extraspagemethods';

export class ExtrasPageFlows extends BaseFlow {
  readonly methods: ExtrasPageMethods;

  constructor(page: Page) {
    super('ExtrasPageFlows');
    this.methods = new ExtrasPageMethods(page);
  }

  async verifyExtrasPage(): Promise<void> {
    await this.steps.run('Verify the extras page', async () => {
      await this.methods.verifyPageLoaded();
    });
  }

  async addAvailableAncillary(name: string): Promise<void> {
    await this.steps.run(`Add the ${name} ancillary`, async () => {
      await this.methods.addAncillary(name);
    });
  }

  async addEveryAvailableAncillary(): Promise<number> {
    return this.steps.run('Add every available ancillary option', async () =>
      this.methods.addAllAvailableAncillaries(),
    );
  }

  async addLoungeAccess(route: string, guestNames: string[]): Promise<void> {
    await this.steps.run('Add lounge access for selected guests', async () => {
      await this.methods.openLoungeAccess();
      await this.methods.selectLoungeFlight(route);
      await this.methods.selectLoungeGuests(guestNames);
      await this.methods.continueFromLoungeAccess();
    });
  }

  async addLoungeAccessForAvailableSectors(): Promise<void> {
    await this.steps.run('Add lounge access for available sectors', async () => {
      await this.methods.openLoungeAccess();
      await this.methods.selectAllAvailableLoungeGuestsForEveryFlight();
      await this.methods.continueFromLoungeAccess();
    });
  }

  async continueToPayment(): Promise<void> {
    await this.steps.run('Continue from extras to payment', async () => {
      await this.methods.checkout();
    });
  }
}
