import { expect, type Page } from '@playwright/test';
import { BasePage } from '../../core/base-page';
import type {
  CabinClass,
  FlightSearchLeg,
  PassengerCategory,
  PassengerCounts,
  TravelDate,
} from '../../models/flightSearchCriteria';
import {
  getTotalPassengers,
  validateDifferentAirports,
  validatePassengerCounts,
} from '../../utils/flightSearch.utils';
import { HomepageLocators, type TripType } from './homepageLocators';
import { DateUtils } from '../../utils/date.utils';
import { selectSyntheticGuestInformation } from '../../data/synthetic-passenger-data';
import { mostRecentCreatedBooking } from '../../data/created-bookings';

const PASSENGER_CATEGORIES: Record<keyof PassengerCounts, PassengerCategory> = {
  adults: 'Adults',
  children: 'Children',
  infants: 'Infants',
  infantsWithSeat: 'Infants with Seat',
  youngAdults: 'Young Adults',
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export class HomepageMethods extends BasePage {
  readonly locators: HomepageLocators;

  constructor(page: Page) {
    super(page, 'Homepage');
    this.locators = new HomepageLocators(page);
  }

  async open(url = './'): Promise<void> {
    await this.steps.run('Navigate to the Etihad homepage', async () => {
      await this.ui.navigate(url, 'homepage');
    });
  }

  async selectTripType(type: TripType): Promise<void> {
    await this.steps.run(`Select the ${type} trip type`, async () => {
      await this.ui.click(this.locators.tripTypeTab(type), `${type} trip type`);
    });
  }

  async selectOrigin(query: string, optionMatch = query): Promise<string> {
    return this.steps.run('Select the origin airport', () =>
      this.selectAirport(this.locators.originInput, query, optionMatch, 'origin'),
    );
  }

  async selectDestination(query: string, optionMatch = query): Promise<string> {
    return this.steps.run('Select the destination airport', () =>
      this.selectAirport(this.locators.destinationInput, query, optionMatch, 'destination'),
    );
  }

  async getOriginSuggestions(query: string): Promise<string[]> {
    return this.steps.run('Get matching origin airport suggestions', () =>
      this.searchAirportSuggestions(this.locators.originInput, query, 'origin'),
    );
  }

  async getDestinationSuggestions(query: string): Promise<string[]> {
    return this.steps.run('Get matching destination airport suggestions', () =>
      this.searchAirportSuggestions(this.locators.destinationInput, query, 'destination'),
    );
  }

  async getPopularDestinations(field: 'origin' | 'destination'): Promise<string[]> {
    return this.steps.run(`Get popular ${field} destinations`, async () => {
      const input = field === 'origin' ? this.locators.originInput : this.locators.destinationInput;
      await this.prepareAirportInput(input, field);
      await this.ui.click(input, `${field} airport field`);
      await this.locators.popularDestinationsHeading.waitFor({ state: 'visible' });
      return (await this.locators.airportOptions.allInnerTexts()).map((text) =>
        text.replace(/\s+/g, ' ').trim(),
      );
    });
  }

  async isAirportControlVisible(field: 'origin' | 'destination'): Promise<boolean> {
    return this.steps.run(`Check whether the ${field} airport control is visible`, async () => {
      const input = field === 'origin' ? this.locators.originInput : this.locators.destinationInput;
      return (await input.isVisible()) || (await this.locators.airportSummaryTab(field).isVisible());
    });
  }

  async selectMultiCitySegments(segments: FlightSearchLeg[]): Promise<void> {
    await this.steps.run('Enter all multi-city flight segments', async () => {
      for (let index = 0; index < segments.length; index += 1) {
        const originInput = this.locators.multiCityOriginInput(index);
        if (!(await originInput.isVisible())) {
          await this.ui.click(this.locators.addMultiCityFlightButton, 'add multi-city segment');
          await originInput.waitFor({ state: 'visible' });
        }

        const segment = segments[index];
        const selectedOrigin = await this.selectAirport(
          originInput,
          segment.origin.query,
          segment.origin.optionMatch ?? segment.origin.query,
        );
        const selectedDestination = await this.selectAirport(
          this.locators.multiCityDestinationInput(index),
          segment.destination.query,
          segment.destination.optionMatch ?? segment.destination.query,
        );
        validateDifferentAirports(
          { query: selectedOrigin },
          { query: selectedDestination },
        );
        if (!(await this.locators.calendarMonthButtons.first().isVisible())) {
          await this.ui.click(this.locators.multiCityDateField(index), `segment ${index + 1} date`);
        }
        await this.locators.calendarMonthButtons.first().waitFor({ state: 'visible' });
        await this.selectCalendarDate(segment.departureDate);
      }
    });
  }

  async openPassengerAndCabinPanel(): Promise<void> {
    await this.steps.run('Open the passenger and cabin panel', async () => {
      const adultCount = this.locators.passengerCountInput('Adults');
      if (!(await adultCount.isVisible())) {
        await this.ui.click(this.locators.guestCabinCard, 'guest and cabin panel');
        await adultCount.waitFor({ state: 'visible' });
      }
    });
  }

  async setPassengerCount(category: PassengerCategory, targetCount: number): Promise<void> {
    await this.steps.run(`Set the ${category} passenger count to ${targetCount}`, async () => {
      if (!Number.isInteger(targetCount) || targetCount < 0) {
        throw new TypeError('Passenger count must be a non-negative integer.');
      }

      const countInput = this.locators.passengerCountInput(category);
      let currentCount = Number(await countInput.inputValue());
      if (!Number.isInteger(currentCount)) {
        throw new Error(`Could not read the current ${category} count.`);
      }

      while (currentCount !== targetCount) {
        const incrementing = targetCount > currentCount;
        const control = incrementing
          ? this.locators.passengerIncrementButton(category)
          : this.locators.passengerDecrementButton(category);

        if (!(await control.isEnabled())) {
          throw new RangeError(
            `The Etihad passenger selector does not allow ${category} to be set to ${targetCount}.`,
          );
        }

        await this.ui.click(control, `${incrementing ? 'increase' : 'decrease'} ${category}`);
        currentCount = Number(await countInput.inputValue());
      }
    });
  }

  async setPassengerCounts(passengers: PassengerCounts): Promise<void> {
    await this.steps.run('Set and verify all passenger counts', async () => {
      validatePassengerCounts(passengers);

      await this.setPassengerCount('Adults', passengers.adults);
      await this.setPassengerCount('Children', passengers.children);
      await this.setPassengerCount('Infants', passengers.infants);
      await this.setPassengerCount('Infants with Seat', passengers.infantsWithSeat);
      const youngAdultCount = passengers.youngAdults ?? 0;
      const youngAdultInput = this.locators.passengerCountInput('Young Adults');
      if (await youngAdultInput.count()) {
        await this.setPassengerCount('Young Adults', youngAdultCount);
      } else if (youngAdultCount > 0) {
        throw new RangeError('The Etihad passenger selector does not offer a Young Adults category.');
      }

      const selectedCount = await this.getPassengerCounts();
      const actualCounts: Record<PassengerCategory, number> = {
        Adults: selectedCount.adults,
        Children: selectedCount.children,
        Infants: selectedCount.infants,
        'Infants with Seat': selectedCount.infantsWithSeat,
        'Young Adults': selectedCount.youngAdults ?? 0,
      };
      const expectedCounts: Array<[PassengerCategory, number]> = [
        ['Adults', passengers.adults],
        ['Children', passengers.children],
        ['Infants', passengers.infants],
        ['Infants with Seat', passengers.infantsWithSeat],
        ['Young Adults', passengers.youngAdults ?? 0],
      ];

      for (const [category, expectedCount] of expectedCounts) {
        if (actualCounts[category] !== expectedCount) {
          throw new Error(`The passenger selector did not apply the requested ${category} count.`);
        }
      }

      if (getTotalPassengers(selectedCount) !== getTotalPassengers(passengers)) {
        throw new Error('The passenger selector did not apply the requested passenger total.');
      }
    });
  }

  async getPassengerCounts(): Promise<PassengerCounts> {
    return this.steps.run('Read the current passenger counts', async () => ({
      adults: Number(await this.locators.passengerCountInput(PASSENGER_CATEGORIES.adults).inputValue()),
      children: Number(
        await this.locators.passengerCountInput(PASSENGER_CATEGORIES.children).inputValue(),
      ),
      infants: Number(await this.locators.passengerCountInput(PASSENGER_CATEGORIES.infants).inputValue()),
      infantsWithSeat: Number(
        await this.locators.passengerCountInput(PASSENGER_CATEGORIES.infantsWithSeat).inputValue(),
      ),
      youngAdults: await this.getYoungAdultCount(),
    }));
  }

  async selectCabin(cabin: CabinClass): Promise<void> {
    await this.steps.run(`Select and verify the ${cabin} cabin`, async () => {
      await this.ui.click(this.locators.cabinTab(cabin), `${cabin} cabin`);
      if (!(await this.locators.cabinInput(cabin).isChecked())) {
        throw new Error(`${cabin} cabin was not selected.`);
      }

      for (const otherCabin of ['Economy', 'Business', 'First'] as const) {
        if (otherCabin !== cabin && (await this.locators.cabinInput(otherCabin).isChecked())) {
          throw new Error(`Selecting ${cabin} left ${otherCabin} selected.`);
        }
      }
    });
  }

  async getSelectedCabin(): Promise<CabinClass> {
    return this.steps.run('Read the selected cabin class', async () => {
      const selectedCabins: CabinClass[] = [];
      for (const cabin of ['Economy', 'Business', 'First'] as const) {
        if (await this.locators.cabinInput(cabin).isChecked()) {
          selectedCabins.push(cabin);
        }
      }

      if (selectedCabins.length !== 1) {
        throw new Error(`Expected one selected cabin, found ${selectedCabins.length}.`);
      }

      return selectedCabins[0];
    });
  }

  async getGuestCabinSummary(): Promise<string> {
    return this.steps.run('Read the guest and cabin summary', async () => {
      await this.locators.guestCabinSummary.waitFor({ state: 'visible' });
      return (await this.locators.guestCabinSummary.innerText()).replace(/\s+/g, ' ').trim();
    });
  }

  async expectTravelCalendarOpen(): Promise<void> {
    await this.steps.run('Verify the travel date calendar is open', async () => {
      await expect(this.locators.calendarMonthButtons.first()).toBeVisible();
    });
  }

  async assertGuestCabinSummary(passengers: PassengerCounts, cabin: CabinClass): Promise<void> {
    await this.steps.run('Verify the guest and cabin summary', async () => {
      const total = getTotalPassengers(passengers);
      const expectedSummary = `${total} ${total === 1 ? 'Guest' : 'Guests'}, ${cabin}`;
      const actualSummary = await this.getGuestCabinSummary();
      if (actualSummary !== expectedSummary) {
        throw new Error(
          `Passenger summary mismatch: expected "${expectedSummary}", received "${actualSummary}".`,
        );
      }
    });
  }

  async applyPassengerAndCabinSelection(): Promise<void> {
    await this.steps.run('Apply passenger and cabin selections', async () => {
      await this.ui.click(this.locators.applyPassengerButton, 'apply passenger and cabin selection');
      await this.locators.passengerPanel.waitFor({ state: 'hidden' });
    });
  }

  async selectTravelDates(departureDate: TravelDate, returnDate?: TravelDate): Promise<void> {
    await this.steps.run('Select departure and return travel dates', async () => {
      await this.openTravelCalendar();
      await this.selectCalendarDate(departureDate);

      if (returnDate) {
        await this.openTravelCalendar();
        await this.selectCalendarDate(returnDate);
      }
    });
  }

  async searchFlights(): Promise<void> {
    await this.steps.run('Submit the flight search', async () => {
      await this.locators.searchButton.waitFor({ state: 'visible' });
      await this.ui.scrollIntoView(this.locators.searchButton, 'flight search button');
      await this.ui.click(this.locators.searchButton, 'search flights');
    });
  }

  async isTripTypeSelected(type: TripType): Promise<boolean> {
    return this.steps.run(`Check whether ${type} is the selected trip type`, async () =>
      (await this.locators.tripTypeTab(type).getAttribute('aria-selected')) === 'true',
    );
  }

  async navigateToBook(): Promise<void> {
    await this.steps.run('Open the booking navigation', async () => {
      await this.ui.click(this.locators.bookNavigationLink, 'book navigation');
    });
  }

  async navigateHome(): Promise<void> {
    await this.steps.run('Navigate to the homepage', async () => {
      await this.ui.click(this.locators.homeLink, 'home navigation');
    });
  }

  async navigateToManageBooking(): Promise<void> {
    await this.steps.run('Open manage booking', async () => {
      await this.ui.click(this.locators.manageNavigationLink, 'manage booking navigation');
      await this.verifyNavigationPage(/manage|booking/i, 'manage booking');
      await this.captureScreenshot('manage-booking');
    });
  }

  async navigateToCheckIn(): Promise<void> {
    await this.steps.run('Open check-in', async () => {
      await this.ui.click(this.locators.checkInNavigationLink, 'check-in navigation');
      await this.verifyNavigationPage(/check.?in/i, 'check-in');
      await this.captureScreenshot('check-in');
    });
  }

  async navigateToFlightStatus(): Promise<void> {
    await this.steps.run('Open flight status', async () => {
      await this.ui.click(this.locators.flightStatusNavigationLink, 'flight status navigation');
      await this.verifyNavigationPage(/flight\s*status/i, 'flight status');
      await this.captureScreenshot('flight-status');
    });
  }

  async moveCarousel(sectionHeading: string, direction: 'next' | 'previous'): Promise<void> {
    await this.steps.run(`${direction === 'next' ? 'Advance' : 'Go back'} the ${sectionHeading} carousel`, async () => {
      const control =
        direction === 'next'
          ? this.locators.carouselNextButton(sectionHeading)
          : this.locators.carouselPreviousButton(sectionHeading);
      await this.ui.click(control, `${direction} ${sectionHeading} carousel`);
    });
  }

  async dismissCookieDialogIfVisible(): Promise<void> {
    await this.steps.run('Dismiss the cookie consent dialog if shown', async () => {
      if (await this.locators.cookieDialog.isVisible()) {
        await this.ui.click(this.locators.rejectCookiesButton, 'reject cookies');
        await this.locators.cookieDialog.waitFor({ state: 'hidden' });
      }
    });
  }

  private async selectAirport(
    input: typeof this.locators.originInput,
    query: string,
    optionMatch: string,
    field?: 'origin' | 'destination',
  ): Promise<string> {
    return this.steps.run('Match and select the requested airport', async () => {
      const trimmedQuery = query.trim();
      if (!trimmedQuery) {
        throw new TypeError('Airport search text cannot be empty.');
      }

      const options = this.locators.airportOptions;
      const normalizedMatch = optionMatch.replace(/\s+/g, ' ').toLocaleLowerCase();
      const indexOfMatch = (texts: string[]) =>
        texts.findIndex((text) => text.replace(/\s+/g, ' ').toLocaleLowerCase().includes(normalizedMatch));
      let optionTexts = await this.searchAirportSuggestions(input, trimmedQuery, field);
      let optionIndex = indexOfMatch(optionTexts);
      // The airport lookup service can answer slowly or with a partial list: read the list again, then search again, before giving up.
      for (let attempt = 0; optionIndex < 0 && attempt < 3; attempt += 1) {
        await this.page.waitForTimeout(1_500);
        optionTexts = attempt === 0
          ? await options.allInnerTexts()
          : await this.searchAirportSuggestions(input, trimmedQuery, field);
        optionIndex = indexOfMatch(optionTexts);
      }
      if (optionIndex < 0) {
        throw new Error(`Could not find an airport suggestion matching "${optionMatch}".`);
      }

      if (!(await options.nth(optionIndex).isEnabled())) {
        throw new RangeError(`Airport suggestion "${optionMatch}" is not active for booking.`);
      }

      for (let index = 0; index <= optionIndex; index += 1) {
        await this.ui.press(input, 'ArrowDown', 'airport suggestion');
      }
      if ((await options.nth(optionIndex).getAttribute('aria-selected')) !== 'true') {
        throw new Error(`Could not select the airport suggestion matching "${optionMatch}".`);
      }

      await this.ui.press(input, 'Enter', 'select airport suggestion');
      if (!(await input.inputValue()).toLocaleLowerCase().includes(trimmedQuery.toLocaleLowerCase())) {
        throw new Error(`The airport field did not select "${trimmedQuery}".`);
      }
      return input.inputValue();
    });
  }

  private async searchAirportSuggestions(
    input: typeof this.locators.originInput,
    query: string,
    field?: 'origin' | 'destination',
  ): Promise<string[]> {
    return this.steps.run(`Search for ${field ?? 'airport'} suggestions`, async () => {
      const trimmedQuery = query.trim();
      if (!trimmedQuery) {
        throw new TypeError('Airport search text cannot be empty.');
      }

      await this.prepareAirportInput(input, field);
      await this.ui.fill(input, trimmedQuery, `search ${field ?? 'airport'} suggestions`);
      await this.locators.airportOptions.first().waitFor({ state: 'visible' });
      return this.locators.airportOptions.allInnerTexts();
    });
  }

  private async prepareAirportInput(
    input: typeof this.locators.originInput,
    field?: 'origin' | 'destination',
  ): Promise<void> {
    await this.steps.run(`Open the ${field ?? 'airport'} input`, async () => {
      if (await input.isVisible()) {
        return;
      }

      if (!field) {
        await input.waitFor({ state: 'visible' });
        return;
      }

      await this.ui.click(this.locators.airportSummaryTab(field), `${field} airport summary`);
      await input.waitFor({ state: 'visible' });
    });
  }

  private async getYoungAdultCount(): Promise<number> {
    return this.steps.run('Read the young adult passenger count', async () => {
      const input = this.locators.passengerCountInput('Young Adults');
      if (!(await input.count())) {
        return 0;
      }

      const count = Number(await input.inputValue());
      if (!Number.isInteger(count) || count < 0) {
        throw new Error('Could not read the current Young Adults count.');
      }
      return count;
    });
  }

  private async verifyNavigationPage(title: RegExp, pageName: string): Promise<void> {
    await this.steps.run(`Verify the ${pageName} page is displayed`, async () => {
      const heading = this.page.getByRole('heading', { level: 1 }).first();
      await heading.waitFor({ state: 'visible' });
      const headingText = (await heading.innerText()).replace(/\s+/g, ' ').trim();
      if (!title.test(headingText)) {
        throw new Error(
          `Expected the ${pageName} page heading, but found "${headingText || 'no heading text'}".`,
        );
      }
    });
  }

  private async openTravelCalendar(): Promise<void> {
    await this.steps.run('Open the travel date calendar', async () => {
      if (!(await this.locators.calendarMonthButtons.first().isVisible())) {
        await this.ui.click(this.locators.travelDateTab, 'travel date calendar');
      }
      await this.locators.calendarMonthButtons.first().waitFor({ state: 'visible' });
    });
  }

  private async selectCalendarDate(travelDate: TravelDate): Promise<void> {
    await this.steps.run(`Select travel date ${travelDate}`, async () => {
      const date = await this.resolveTravelDate(travelDate);
      const monthOrdinal = date.getUTCFullYear() * 12 + date.getUTCMonth();
      const monthHeaders = this.locators.calendarMonthButtons;
      let monthIndex = -1;

      for (let attempt = 0; attempt < 24; attempt += 1) {
        const headerCount = await monthHeaders.count();
        if (headerCount === 0) {
          throw new Error('The Etihad travel calendar is not available.');
        }

        const visibleMonths: Array<{ index: number; ordinal: number }> = [];
        for (let index = 0; index < headerCount; index += 1) {
          const header = monthHeaders.nth(index);
          const headerText = (await header.innerText()).replace(/\s+/g, '');
          const match = /^([A-Za-z]{3})(\d{4})$/.exec(headerText);
          if (!match) {
            throw new Error(`Could not determine the calendar month from "${headerText}".`);
          }

          const monthNumber = MONTHS.indexOf(match[1]);
          if (monthNumber < 0) {
            throw new Error(`Unsupported calendar month "${match[1]}".`);
          }

          const ordinal = Number(match[2]) * 12 + monthNumber;
          visibleMonths.push({ index, ordinal });
          if (ordinal === monthOrdinal) {
            const indexAttribute = await header.getAttribute('data-index');
            if (indexAttribute === null || !/^\d+$/.test(indexAttribute)) {
              throw new Error('Could not determine the selected calendar month index.');
            }
            monthIndex = Number(indexAttribute);
            break;
          }
        }

        if (monthIndex >= 0) {
          break;
        }

        if (monthOrdinal < visibleMonths[0].ordinal) {
          const previousPage = this.locators.previousCalendarPageButton;
          if (!(await previousPage.isEnabled())) {
            throw new RangeError(`The Etihad calendar cannot select ${date}.`);
          }
          await this.ui.click(previousPage, 'previous calendar month');
        } else {
          const nextPage = this.locators.nextCalendarPageButton;
          if (!(await nextPage.isEnabled())) {
            throw new RangeError(`The Etihad calendar cannot select ${date}.`);
          }
          await this.ui.click(nextPage, 'next calendar month');
        }
      }

      if (monthIndex < 0) {
        throw new RangeError(`The Etihad calendar did not display ${date}.`);
      }

      const day = this.locators.calendarDay(monthIndex, date.getUTCDate());
      await day.waitFor({ state: 'visible' });
      await this.ui.click(day, `calendar day ${date.getUTCDate()}`);
    });
  }

  private async resolveTravelDate(travelDate: TravelDate): Promise<Date> {
    return this.steps.run('Resolve the requested travel date', async () => {
      const value =
        typeof travelDate === 'number' ? await DateUtils.getDate(travelDate) : travelDate;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        throw new TypeError(
          'Travel dates must be a day offset from today or use YYYY-MM-DD format.',
        );
      }

      const date = new Date(`${value}T00:00:00.000Z`);
      if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
        throw new TypeError(`Invalid travel date: "${value}".`);
      }

      const today = new Date();
      today.setUTCHours(0, 0, 0, 0);
      if (date < today) {
        throw new RangeError(`Travel date "${value}" must not be in the past.`);
      }

      return date;
    });
  }
  async enterTripReference(reference: string): Promise<void> { await this.steps.run('Enter the trip reference or ticket number', async () => { await this.ui.fill(this.locators.tripReferenceInput, reference, 'trip reference or ticket number'); }); }

  async enterManageLastName(lastName: string): Promise<void> { await this.steps.run('Enter the last name', async () => { await this.ui.fill(this.locators.manageLastNameInput, lastName, 'last name'); }); }

  async searchManageBooking(): Promise<void> { await this.steps.run('Search for the booking', async () => { await this.ui.click(this.locators.manageSearchButton, 'Search button'); }); }
  /** Finds a booking made earlier in the same test: its reference plus the primary guest's last name from the synthetic profile. */
  async searchForCreatedBooking(reference: string): Promise<void> {
    await this.steps.run('Search for the newly created booking', async () => {
      const guests = await selectSyntheticGuestInformation({ adults: 1, children: 0, infants: 0, infantsWithSeat: 0 });
      await this.enterTripReference(reference);
      await this.enterManageLastName(guests.travelers[0].lastName);
      await this.searchManageBooking();
    });
  }

  /** Opens a booking that an earlier test case created (see data/created-bookings.ts). PPE only: those bookings are created with the test card. */
  async searchForMostRecentCreatedBooking(): Promise<void> {
    await this.steps.run('Search for the most recent booking created by an earlier test case', async () => {
      const booking = mostRecentCreatedBooking(this.page.url());
      await this.enterTripReference(booking.reference);
      await this.enterManageLastName(booking.lastName);
      await this.searchManageBooking();
    });
  }

  /** The Manage trip page lists its extras under "Enhance your travel experience"; only click an Extras tab when that section is not already showing. */
  async openTripExtras(): Promise<void> {
    await this.steps.run('Open the Extras section of the trip', async () => {
      const heading = this.page.getByRole('heading', { name: 'Enhance your travel experience' });
      const shown = () => heading.waitFor({ state: 'visible', timeout: 45000 }).then(() => true, () => false);
      if (await shown()) return;
      // The extras section sometimes does not render on the first load of the Manage trip page: reload once before looking for an Extras tab.
      await this.page.reload();
      if (await shown()) return;
      await this.ui.click(this.locators.tripExtrasSection, 'Extras section of the trip');
    });
  }



  /** The Manage trip page shows its extras under "Enhance your travel experience". */
  async verifyPostBookingExtrasDisplayed(): Promise<void> {
    await this.steps.run('Verify the post-booking Extras section is displayed', async () => {
      await this.page.getByRole('heading', { name: 'Enhance your travel experience' }).waitFor({ state: 'visible', timeout: 45000 });
    });
  }

  /** A booking without a lounge is offered Lounge Access in post-booking Extras. */
  async verifyPostBookingLoungeOffered(): Promise<void> {
    await this.steps.run('Verify Lounge Access is offered in the post-booking Extras', async () => {
      const section = this.page.getByRole('region', { name: 'Combined Smart Recommendations' });
      await section.getByRole('heading', { name: 'Enhance your travel experience' }).waitFor({ state: 'visible', timeout: 45000 });
      await section.getByRole('heading', { name: /lounge/i }).first().waitFor({ state: 'visible', timeout: 15000 });
    });
  }

  /** The passenger section of the Manage trip page lists the services on the booking once it is opened. */
  private async openPassengerServices(): Promise<void> {
    await this.page.getByText('Booking reference').first().waitFor({ state: 'visible', timeout: 60000 });
    const lounge = this.page.getByText('Business Lounge', { exact: true });
    if (await lounge.first().isVisible().catch(() => false)) return;
    await this.page.getByRole('button', { name: /Mr |Mrs |Ms |Adult/ }).first().click();
    await this.page.getByText('Add loyalty programme number').first().waitFor({ state: 'visible', timeout: 15000 });
  }

  /** After a lounge purchase the passenger section lists "Business Lounge" for the sector. The page shows no separate status word: being listed there is how the site shows it as bought. */
  async verifyPurchasedLoungeListed(): Promise<void> {
    await this.steps.run('Verify the booking lists the purchased lounge service', async () => {
      await this.openPassengerServices();
      await this.page.getByText('Business Lounge', { exact: true }).first().waitFor({ state: 'visible', timeout: 30000 });
    });
  }

  /** One lounge purchase per sector: exactly one "Business Lounge" entry, and the Add tile is not offered again. */
  async verifyNoDuplicateLoungePurchase(): Promise<void> {
    await this.steps.run('Verify no duplicate lounge purchase was created', async () => {
      await this.openPassengerServices();
      const entries = await this.page.getByText('Business Lounge', { exact: true }).count();
      if (entries !== 1) throw new Error(`Expected exactly one lounge purchase on this single-sector booking, found ${entries}.`);
      if (await this.page.getByRole('button', { name: 'Add Business lounge', exact: true }).isVisible().catch(() => false)) {
        throw new Error('The Business lounge Add tile is still offered after the lounge was purchased.');
      }
    });
  }

  /** A booking that already includes a lounge is not offered Lounge Access again in post-booking Extras. */
  async verifyPostBookingLoungeNotOffered(): Promise<void> {
    await this.steps.run('Verify Lounge Access is not offered in the post-booking Extras', async () => {
      const section = this.page.getByRole('region', { name: 'Combined Smart Recommendations' });
      await section.getByRole('heading', { name: 'Enhance your travel experience' }).waitFor({ state: 'visible', timeout: 45000 });
      const lounge = section.getByRole('heading', { name: /lounge/i });
      if ((await lounge.count()) > 0) {
        throw new Error('Lounge Access is offered in post-booking Extras even though the booking already has a lounge.');
      }
    });
  }
}
