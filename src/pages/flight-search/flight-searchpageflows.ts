import type { Page } from '@playwright/test';
import type { CabinClass } from '../../models/flightSearchCriteria';
import { BaseFlow } from '../../core/base-flow';
import { FlightSearchPageMethods, type FlightSearchOutcome } from './flight-searchpagemethods';
import type { FareFamily } from './flight-searchpageLocators';

export class FlightSearchPageFlows extends BaseFlow {
  readonly methods: FlightSearchPageMethods;

  constructor(page: Page) {
    super('FlightSearchPageFlows');
    this.methods = new FlightSearchPageMethods(page);
  }

  async selectFlightAndFare(
    flightNumber: string,
    fareFamily: FareFamily,
    cabin?: CabinClass,
  ): Promise<void> {
    await this.steps.run(`Select flight ${flightNumber} with the ${fareFamily} fare`, async () => {
      await this.methods.chooseFareForFlight(flightNumber, fareFamily, cabin);
    });
  }

  async selectFirstAvailableFlightAndFare(
    fareFamily: FareFamily,
    cabin?: CabinClass,
  ): Promise<void> {
    await this.steps.run(
      `Select the first available ${cabin} flight with the ${fareFamily} fare`,
      async () => {
        await this.methods.chooseFareForFirstAvailableFlight(fareFamily, cabin);
      },
    );
  }

  async selectRecommendedFlightsAndFare(
    fareFamily: FareFamily,
    expectedFlightCount: number,
  ): Promise<void> {
    await this.steps.run(
      `Select the recommended flights with the ${fareFamily} fare`,
      async () => {
        await this.methods.chooseFareForRecommendedFlights(
          fareFamily,
          expectedFlightCount,
        );
      },
    );
  }

  async reviewFareOptions(flightNumber: string): Promise<string[]> {
    return this.steps.run(`Review fare options for flight ${flightNumber}`, async () => {
      await this.methods.openFareFamilies(flightNumber);
      return this.methods.getFareFamilyNames();
    });
  }

  async reviewNextDayDepartureFareOptions(flightNumber: string): Promise<string[]> {
    return this.steps.run(`Review next-day fare options for flight ${flightNumber}`, async () => {
      await this.methods.openNextDayDepartureFareFamilies(flightNumber);
      return this.methods.getFareFamilyNames();
    });
  }

  async waitForSearchOutcome(timeout?: number): Promise<FlightSearchOutcome> {
    return this.steps.run('Wait for a flight search result', () =>
      this.methods.waitForSearchOutcome(timeout),
    );
  }

  async getFlightResultSummaries(): Promise<string[]> {
    return this.steps.run('Read the flight search result summaries', () =>
      this.methods.getFlightResultSummaries(),
    );
  }

  async getNextDayDepartureFlightSummaries(): Promise<string[]> {
    return this.steps.run('Read the next-day departure summaries', () =>
      this.methods.getNextDayDepartureFlightSummaries(),
    );
  }

  async verifyNextDayDeparture(outcome: FlightSearchOutcome): Promise<void> {
    await this.steps.run('Verify the next-day departure search journey', async () => {
      await this.methods.verifyFlightSearchResult(outcome);
      await this.methods.verifyNextDayDepartureSectionVisible();
      await this.methods.verifyNextDayDepartureFlightTime();
      await this.methods.selectNextDayBusinessFlights();
    });
  }
}
