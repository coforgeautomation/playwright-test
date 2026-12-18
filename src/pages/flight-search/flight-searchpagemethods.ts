import { expect, type Locator, type Page } from "@playwright/test";
import { BasePage } from "../../core/base-page";
import {
  FlightSearchPageLocators,
  type FareFamily,
} from "./flight-searchpageLocators";
import { DateUtils } from "../../utils/date.utils";
import type { CabinClass, PassengerCategory } from "../../models/flightSearchCriteria";

export type AirportField = "origin" | "destination";
export type JourneyType = "oneWay" | "roundTrip" | "multiCity";
export type PassengerGroup = PassengerCategory;
export type PassengerDirection = "increase" | "decrease";

export type FlightSearchOutcome =
  | { status: "results"; flightCount: number }
  | { status: "no-flights"; message: string; availableDates: string[] }
  | { status: "business-error"; message: string }
  | { status: "service-error"; message: string };

export class FlightSearchPageMethods extends BasePage {
  readonly locators: FlightSearchPageLocators;

  constructor(page: Page) {
    super(page, "Flight search");
    this.locators = new FlightSearchPageLocators(page);
  }

  get origin(): Locator {
    return this.locators.origin;
  }

  get destination(): Locator {
    return this.locators.destination;
  }

  get searchButton(): Locator {
    return this.locators.searchButton;
  }

  get guestsCabinTile(): Locator {
    return this.locators.guestsCabinTile;
  }

  async waitUntilReady(url: string): Promise<void> {
    await this.steps.run("Wait for the flight search form", async () => {
      await expect(this.page).toHaveURL(url);
      await expect(this.locators.searchPanel).toHaveCount(1);
      await expect(this.locators.origin).toHaveCount(1);
      await expect(this.locators.destination).toHaveCount(1);
    });
  }

  async fillAirport(field: AirportField, value: string, leg = 1): Promise<void> {
    await this.steps.run(`Enter ${field} airport${leg > 1 ? ` for leg ${leg}` : ""}`, async () => {
      const airport = this.locators.airportFieldForLeg(field, leg);
      await this.ui.press(airport, "Control+A", `${field} airport`);
      await this.ui.press(airport, "Backspace", `${field} airport`);
      await this.ui.type(airport, value, `${field} airport`);
    });
  }

  async waitForAirportSuggestions(expectedText: string): Promise<void> {
    await this.steps.run("Wait for airport suggestions", async () => {
      await this.ui.waitFor(this.page.getByRole("listbox"), "visible", "airport suggestions");
      await expect(this.page.getByRole("option").filter({ hasText: expectedText }))
        .not.toHaveCount(0);
    });
  }

  async selectFirstAirportSuggestion(field: AirportField, leg = 1): Promise<void> {
    await this.steps.run(`Select first ${field} suggestion`, async () => {
      const airport = this.locators.airportFieldForLeg(field, leg);
      await this.ui.press(airport, "ArrowDown", `${field} airport`);
      await this.ui.press(airport, "Enter", `${field} airport`);
    });
  }

  async selectAirportSuggestion(field: AirportField, expectedText: string, leg = 1): Promise<void> {
    await this.steps.run(`Select ${field} suggestion`, async () => {
      await this.waitForAirportSuggestions(expectedText);
      const suggestion = this.page.getByRole("option").filter({ hasText: expectedText });
      await expect(suggestion).toHaveCount(1);
      await this.ui.click(suggestion, `${field} airport suggestion`);
      await expect(this.locators.airportFieldForLeg(field, leg)).not.toHaveValue("");
    });
  }

  async selectJourneyType(type: JourneyType): Promise<void> {
    await this.steps.run(`Select ${type} journey`, async () => {
      const journeyType = this.locators.journeyType(type);
      await this.ui.click(journeyType, `${type} journey`);
      await expect(journeyType).toHaveAttribute("aria-selected", "true");
    });
  }

  journeyTypeLocator(type: JourneyType): Locator {
    return this.locators.journeyType(type);
  }

  async openTravelDates(): Promise<void> {
    await this.steps.run("Open travel dates", async () => {
      const calendar = this.page.locator(".mbsc-calendar:visible, .fsp-calendar:visible").first();
      if (!await this.ui.isVisible(calendar, "travel-date calendar visibility")) {
        await this.ui.click(this.locators.travelDates, "travel dates");
      }
      await this.ui.waitFor(calendar, "visible", "travel-date calendar");
    });
  }

  async selectTravelDate(value: string): Promise<void> {
    await this.steps.run(`Select travel date ${value}`, async () => {
      const date = new Date(`${value}T00:00:00.000Z`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(date.getTime())
          || date.toISOString().slice(0, 10) !== value) {
        throw new Error(`Invalid travel date '${value}'; expected YYYY-MM-DD`);
      }

      await this.openTravelDates();
      const calendar = this.page.locator(".mbsc-calendar:visible").first();
      if (!await this.ui.isVisible(calendar, "Mobiscroll calendar visibility")) {
        throw new Error(`Unsupported rendered date-picker markup for ${value}`);
      }
      const monthButtons = calendar.locator(".mbsc-calendar-header .mbsc-calendar-button");
      const monthLabels = await Promise.all(
        Array.from({ length: await monthButtons.count() }, (_, index) =>
          monthButtons.nth(index).innerText().then(label => label.replace(/\s+/g, " ").trim()),
        ),
      );
      const monthLabel = new Intl.DateTimeFormat("en", { month: "short", timeZone: "UTC" }).format(date)
        + ` ${date.getUTCFullYear()}`;
      const monthIndex = monthLabels.indexOf(monthLabel);
      if (monthIndex < 0) {
        throw new Error(`Travel date ${value} is outside the visible calendar months: ${monthLabels.join(", ")}`);
      }
      const activeMonths = calendar.locator(".mbsc-calendar-table-active");
      await expect(activeMonths).toHaveCount(monthLabels.length);
      const cell = activeMonths.nth(monthIndex)
        .getByText(String(date.getUTCDate()), { exact: true })
        .locator("xpath=ancestor::div[contains(concat(' ', normalize-space(@class), ' '), ' mbsc-calendar-cell ')]");
      await expect(cell).toHaveCount(1);
      await expect(cell).not.toHaveClass(/mbsc-disabled|mbsc-calendar-day-outer/);
      await this.ui.click(cell, `travel date ${value}`);
    });
  }

  async expectGuestsCabinPanelHidden(): Promise<void> {
    await this.steps.run("Verify guests and cabin panel is hidden", async () => {
      await expect(this.page.getByRole("radio", { name: /^(Economy|Business|First)$/ }))
        .toHaveCount(0);
    });
  }

  async openGuestsCabin(): Promise<void> {
    await this.steps.run("Open guests and cabin options", async () => {
      const economy = this.cabinOption("Economy");
      if (await this.ui.isVisible(economy, "Economy cabin visibility")) return;
      await this.ui.click(this.locators.guestsCabinTile, "guests and cabin");
      await this.ui.waitFor(economy, "visible", "cabin options");
    });
  }

  async selectCabin(cabin: CabinClass): Promise<void> {
    await this.steps.run(`Select ${cabin} cabin`, async () => {
      await this.openGuestsCabin();
      await this.ui.click(this.page.getByRole("tab", { name: cabin, exact: true }), `${cabin} cabin`);
      await expect(this.cabinOption(cabin)).toBeChecked();
    });
  }

  async changePassengerCount(group: PassengerGroup, direction: PassengerDirection): Promise<void> {
    await this.steps.run(`${direction} ${group} count`, async () => {
      await this.openGuestsCabin();
      await this.ui.click(this.passengerControl(group, direction), `${direction} ${group}`);
    });
  }

  cabinOption(cabin: CabinClass): Locator {
    return this.locators.cabinOption(cabin);
  }

  passengerCount(group: PassengerGroup): Locator {
    return this.locators.passengerCount(group);
  }

  passengerControl(group: PassengerGroup, direction: PassengerDirection): Locator {
    return this.locators.passengerControl(group, direction);
  }

  airportFieldForLeg(field: AirportField, leg = 1): Locator {
    return this.locators.airportFieldForLeg(field, leg);
  }

  async submitSearch(): Promise<void> {
    await this.steps.run("Submit flight search", async () => {
      await expect(this.locators.searchButton).toBeEnabled();
      await this.ui.click(this.locators.searchButton, "search flights");
    });
  }

  async openFlightDetails(flightNumber: string): Promise<void> {
    await this.steps.run(
      `Open details for flight ${flightNumber}`,
      async () => {
        await this.ui.click(
          this.locators.flightDetailsButton(flightNumber),
          `flight ${flightNumber} details`,
        );
        await this.locators.flightDetailsDialog.waitFor({ state: "visible" });
      },
    );
  }

  async openNextDayDepartureFlightDetails(flightNumber: string): Promise<void> {
    await this.steps.run(
      `Open next-day details for flight ${flightNumber}`,
      async () => {
        await this.ui.click(
          this.locators.nextDayDepartureFlightDetailsButton(flightNumber),
          `next-day flight ${flightNumber} details`,
        );
        await this.locators.flightDetailsDialog.waitFor({ state: "visible" });
      },
    );
  }

  async closeFlightDetails(): Promise<void> {
    await this.steps.run("Close the flight details dialog", async () => {
      await this.ui.click(
        this.locators.closeFlightDetailsButton,
        "close flight details",
      );
      await this.locators.flightDetailsDialog.waitFor({ state: "hidden" });
    });
  }

  async openFareFamilies(flightNumber: string, cabin?: CabinClass): Promise<void> {
    await this.steps.run(
      `Open fare options for flight ${flightNumber}`,
      async () => {
        await this.ui.click(
          this.locators.flightFareButton(flightNumber, cabin),
          `flight ${flightNumber} fares`,
        );
        await this.locators.fareCards.first().waitFor({ state: "visible" });
        await this.captureScreenshot('fare-selection');
      },
    );
  }

  async openNextDayDepartureFareFamilies(flightNumber: string): Promise<void> {
    await this.steps.run(
      `Open next-day fare options for flight ${flightNumber}`,
      async () => {
        await this.ui.click(
          this.locators.nextDayDepartureFlightFareButton(flightNumber),
          `next-day flight ${flightNumber} fares`,
        );
        await this.locators.fareCards.first().waitFor({ state: "visible" });
        await this.captureScreenshot('fare-selection');
      },
    );
  }

  async selectFareFamily(fareFamily: FareFamily): Promise<void> {
    await this.steps.run(`Select the ${fareFamily} fare`, async () => {
      const continueButton = this.locators.fareActionButton(fareFamily);
      await continueButton.waitFor({ state: "visible" });

      if (!(await continueButton.isEnabled())) {
        throw new Error(
          `${fareFamily} fare is not available for the selected flight.`,
        );
      }

      await this.ui.click(continueButton, `continue with ${fareFamily} fare`);
      await this.acceptMixedCabinNoticeIfShown();
      await this.confirmNoCheckedBagsIfShown();
    });
  }

  /** Some itineraries mix cabins (for example an Economy leg on a Business fare); the notice must be accepted to continue. */
  async acceptMixedCabinNoticeIfShown(): Promise<void> {
    await this.steps.run("Accept the mixed cabin notice when it is shown", async () => {
      const notice = this.page.getByRole("dialog").filter({
        has: this.page.getByRole("heading", { name: "This is a mixed cabin" }),
      });
      try {
        await notice.waitFor({ state: "visible", timeout: 5000 });
      } catch {
        return;
      }
      await this.ui.click(notice.getByRole("button", { name: "Accept", exact: true }), "accept mixed cabin notice");
      await notice.waitFor({ state: "hidden" });
    });
  }

  /** Fares without checked baggage (for example Basic) ask for confirmation right after the fare is chosen. */
  async confirmNoCheckedBagsIfShown(): Promise<void> {
    await this.steps.run("Confirm there are no checked bags when asked", async () => {
      const notice = this.page.getByRole("dialog").filter({
        has: this.page.getByRole("heading", { name: "No bags to check in?" }),
      });
      try {
        await notice.waitFor({ state: "visible", timeout: 4000 });
      } catch {
        return;
      }
      await this.ui.click(notice.getByRole("button", { name: "Continue", exact: true }), "confirm no checked bags");
      await notice.waitFor({ state: "hidden" });
    });
  }

  async chooseFareForFlight(
    flightNumber: string,
    fareFamily: FareFamily,
    cabin?: CabinClass,
  ): Promise<void> {
    await this.steps.run(
      `Choose the ${fareFamily} fare for flight ${flightNumber}`,
      async () => {
        await this.openFareFamilies(flightNumber, cabin);
        await this.selectFareFamily(fareFamily);
      },
    );
  }

  async chooseFareForFirstAvailableFlight(
    fareFamily: FareFamily,
    cabin?: CabinClass,
  ): Promise<void> {
    await this.steps.run(
      `Choose the ${fareFamily} fare for the first available flight`,
      async () => {
        await this.locators.flightCards.first().waitFor({ state: "visible" });
        // The fare list sometimes does not open on the first click (the card is not ready yet); open it again, up to three times.
        for (let attempt = 1; attempt <= 3; attempt += 1) {
          await this.ui.click(
            this.locators.flightFareButtonAt(0, cabin),
            "first available flight fares",
          );
          const opened = await this.locators.fareCards.first()
            .waitFor({ state: "visible", timeout: 8000 })
            .then(() => true, () => false);
          if (opened) break;
          if (attempt === 3) await this.locators.fareCards.first().waitFor({ state: "visible" });
        }
        await this.captureScreenshot("fare-selection");
        await this.selectFareFamily(fareFamily);
      },
    );
  }

  async isRecommendedFlightSelectionPage(): Promise<boolean> {
    return this.steps.run('Check for the recommended-flight selection page', () =>
      this.locators.recommendedFlightSelectionHeading.isVisible(),
    );
  }

  async chooseFareForRecommendedFlights(
    fareFamily: FareFamily,
    expectedFlightCount: number,
  ): Promise<void> {
    await this.steps.run(
      `Continue with the recommended flights and ${fareFamily} fare`,
      async () => {
        const flightGroups = this.locators.recommendedFlightGroups;
        const flightCount = await flightGroups.count();
        if (flightCount !== expectedFlightCount) {
          throw new Error(
            `Expected ${expectedFlightCount} recommended flights, found ${flightCount}.`,
          );
        }

        for (let index = 0; index < flightCount; index += 1) {
          const radios = flightGroups.nth(index).getByRole('radio');
          if ((await radios.count()) !== 1 || !(await radios.first().isChecked())) {
            throw new Error(`Recommended flight ${index + 1} is not selected.`);
          }
        }

        const fareFamilies = await this.locators.recommendedFareFamilyNames.allTextContents();
        if (
          fareFamilies.length !== expectedFlightCount ||
          fareFamilies.some((selectedFare) => selectedFare.trim() !== fareFamily)
        ) {
          throw new Error(
            `Expected ${fareFamily} for all ${expectedFlightCount} flights; the page selected ${fareFamilies.join(', ') || 'no fare families'}.`,
          );
        }

        await this.ui.click(
          this.locators.recommendedFlightsContinueButton,
          'continue with recommended flights',
        );
      },
    );
  }

  async showMoreFlights(): Promise<void> {
    await this.steps.run("Show more flight results", async () => {
      const button = this.locators.showMoreFlightsButton;
      await button.waitFor({ state: "visible" });
      await this.ui.click(button, "show more flights");
    });
  }

  async openFilters(): Promise<void> {
    await this.steps.run("Open flight filters and sorting", async () => {
      await this.ui.click(this.locators.filterSortButton, "flight filters");
    });
  }

  async chooseCurrency(): Promise<void> {
    await this.steps.run("Open the flight currency selector", async () => {
      await this.ui.click(this.locators.currencyButton, "currency selector");
    });
  }

  async modifySearch(): Promise<void> {
    await this.steps.run("Modify the flight search", async () => {
      await this.ui.click(this.locators.modifySearchButton, "modify search");
    });
  }

  async selectDepartureDay(dateLabel: string): Promise<void> {
    await this.steps.run(`Select departure date ${dateLabel}`, async () => {
      // The date strip labels each day like "Fare starting from AED 875 available on Tuesday 12 Jan 2027", so an ISO date (2027-01-12) is turned into "12 Jan 2027".
      const iso = dateLabel.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      const label = iso ? `${iso[3]} ${months[Number(iso[2]) - 1]} ${iso[1]}` : dateLabel;
      const dateButton = this.locators.departureDayButton(label).first();
      await dateButton.waitFor({ state: "visible", timeout: 30000 });
      // The day that is already selected needs no click.
      if ((await dateButton.getAttribute("aria-label"))?.startsWith("Selected")) return;

      if (!(await dateButton.isEnabled())) {
        throw new Error(`No flight is available for ${dateLabel}.`);
      }

      await this.ui.click(dateButton, `departure day ${dateLabel}`);
    });
  }

  async scrollToNextDayDepartures(): Promise<void> {
    await this.steps.run("Scroll to next-day departures", async () => {
      await this.ui.scrollIntoView(
        this.locators.nextDayDepartureSection,
        "next-day departures",
      );
    });
  }

  async selectNextDayBusinessFlights(): Promise<void> {
    await this.steps.run("Select next-day business flights", async () => {
      await this.ui.click(
        this.locators.nextDayBusinesFlights,
        "next-day business flights",
      );
    });
  }

  async getFlightCardCount(): Promise<number> {
    return this.steps.run("Count available flight results", async () =>
      (await this.locators.recommendedFlightSelectionHeading.isVisible())
        ? this.locators.recommendedFlightGroups.count()
        : this.locators.flightCards.count(),
    );
  }

  async getFlightResultSummaries(): Promise<string[]> {
    return this.steps.run("Read flight result summaries", async () =>
      (await this.locators.flightCards.allInnerTexts()).map((text) =>
        text.replace(/\s+/g, " ").trim(),
      ),
    );
  }

  async getNextDayDepartureFlightSummaries(): Promise<string[]> {
    return this.steps.run("Read next-day departure summaries", async () =>
      (await this.locators.nextDayDepartureFlightCards.allInnerTexts()).map(
        (text) => text.replace(/\s+/g, " ").trim(),
      ),
    );
  }

  async getFlightSummary(flightNumber: string): Promise<string> {
    return this.steps.run(
      `Read the summary for flight ${flightNumber}`,
      async () => {
        const card = this.locators.flightCard(flightNumber);
        await card.waitFor({ state: "visible" });
        return (await card.innerText()).replace(/\s+/g, " ").trim();
      },
    );
  }

  async getFareFamilyNames(): Promise<string[]> {
    return this.steps.run("Read available fare family names", () =>
      this.locators.fareCards
        .getByText(/^(Value|Comfort|Deluxe)$/)
        .allTextContents(),
    );
  }

  async getFareSummary(fareFamily: FareFamily): Promise<string> {
    return this.steps.run(`Read the ${fareFamily} fare summary`, async () => {
      const card = this.locators.fareCard(fareFamily);
      await card.waitFor({ state: "visible" });
      return (await card.innerText()).replace(/\s+/g, " ").trim();
    });
  }

  private stopoverPopupHandled = false;

  /** Routes via Abu Dhabi show a promotional "Stop, Stay, and Experience More" popup over the results; it is dismissed with Skip so it never hides the page. */
  private async dismissStopoverPopupWhenShown(): Promise<void> {
    if (this.stopoverPopupHandled) return;
    this.stopoverPopupHandled = true;
    const popup = this.page.getByRole("dialog").filter({ hasText: /Stop, Stay, and Experience More/i });
    const fallback = this.page.getByText("Stop, Stay, and Experience More", { exact: true });
    const target = popup.or(fallback).first();
    await this.page.addLocatorHandler(target, async () => {
      // The popup's Skip is not exposed as a button role, so it is found by its visible text, inside the popup when it is a dialog.
      const inPopup = popup.getByText("Skip", { exact: true });
      const skip = (await inPopup.count()) > 0 ? inPopup.first() : this.page.getByText("Skip", { exact: true }).last();
      // A short timeout and no throw: a slow click must never hang the whole search wait.
      await skip.click({ timeout: 5_000 }).catch(() => undefined);
    }, { times: 3 });
  }

  async waitForSearchOutcome(timeout = 60_000): Promise<FlightSearchOutcome> {
    await this.dismissStopoverPopupWhenShown();
    return this.steps.run(
      "Wait for a terminal flight search result",
      async () => {
        const outcomePromises: Array<Promise<FlightSearchOutcome>> = [
          this.locators.flightCards
            .first()
            .waitFor({ state: "visible", timeout })
            .then(async () => ({
              status: "results" as const,
              flightCount: await this.getFlightCardCount(),
            })),
          this.locators.recommendedFlightSelectionHeading
            .waitFor({ state: "visible", timeout })
            .then(async () => ({
              status: "results" as const,
              flightCount: await this.getFlightCardCount(),
            })),
          this.locators.noFlightsAvailableMessage
            .waitFor({ state: "visible", timeout })
            .then(async () => ({
              status: "no-flights" as const,
              message: (await this.locators.noFlightsAvailableMessage.innerText()).trim(),
              availableDates: [],
            })),
          this.locators.noFlightsAvailableHeading
            .waitFor({ state: "visible", timeout })
            .then(async () => ({
              status: "no-flights" as const,
              message: (await this.locators.noFlightsAvailableHeading.innerText()).trim(),
              availableDates: await this.getAvailableFlightDates(),
            })),
          this.locators.serviceUnavailableMessage
            .waitFor({ state: "visible", timeout })
            .then(async () => ({
              status: "service-error" as const,
              message: (
                await this.locators.serviceUnavailableMessage.innerText()
              ).trim(),
            })),
          this.locators.businessErrorMessages
            .first()
            .waitFor({ state: "visible", timeout })
            .then(async () => {
              const message = (
                await this.locators.businessErrorMessages.first().innerText()
              ).trim();
              return /service unavailable|temporarily unavailable|unexpected error|network error/i.test(
                message,
              )
                ? { status: "service-error" as const, message }
                : { status: "business-error" as const, message };
            }),
        ];

        try {
          const outcome = await Promise.any(outcomePromises);
          if (
            outcome.status === 'results' &&
            (await this.locators.autoAdjustedNoFlightsMessage.isVisible())
          ) {
            const message = (
              await this.locators.autoAdjustedNoFlightsMessage.innerText()
            ).trim();
            await this.captureScreenshot('flight-results');
            return {
              status: 'no-flights',
              message,
              availableDates: await this.getAvailableDateOptions(),
            };
          }
          await this.captureScreenshot('flight-results');
          return outcome;
        } catch (error) {
          if (error instanceof AggregateError) {
            throw new Error(
              "Flight search did not reach a terminal outcome before the timeout.",
              {
                cause: error,
              },
            );
          }
          throw error;
        }
      },
    );
  }

  private async getAvailableFlightDates(): Promise<string[]> {
    const dates: string[] = [];
    const messages = this.locators.noFlightsAvailableMessages;
    await messages.first().waitFor({ state: "visible", timeout: 5_000 });
    const messageCount = await messages.count();
    for (let index = 0; index < messageCount; index += 1) {
      const card = messages.nth(index).locator('xpath=..');
      const buttons = this.locators.availableFlightDateButtons(card);
      await buttons.first().waitFor({ state: "visible", timeout: 5_000 });
      for (const button of await buttons.all()) {
        const accessibilityLabel = await button.ariaSnapshot();
        const date = /available on ([^"\n]+)/i.exec(accessibilityLabel)?.[1]?.trim();
        if (date && !dates.includes(date)) {
          dates.push(date);
        }
      }
    }
    return dates;
  }

  private async getAvailableDateOptions(): Promise<string[]> {
    const dates: string[] = [];
    const buttons = this.page.getByRole('button', {
      name: /available on/i,
    });
    for (const button of await buttons.all()) {
      if (!(await button.isEnabled())) {
        continue;
      }
      const accessibilityLabel = await button.ariaSnapshot();
      const date = /available on ([A-Za-z]+ \d{1,2} [A-Za-z]+ \d{4})/i
        .exec(accessibilityLabel)?.[1]
        ?.trim();
      if (date && !dates.includes(date)) {
        dates.push(date);
      }
    }
    return dates;
  }

  async verifyNextDayDepartureFlightTime(): Promise<void> {
    await this.steps.run(
      "Verify next-day departure times are between 00:00 and 03:00",
      async () => {
        const flights = await this.locators.nextDayFlightsTime.count();
        for (let index = 0; index < flights; index++) {
          const departureTime = (
            await this.locators.nextDayFlightsTime.nth(index).textContent()
          )?.trim();
          if (!departureTime) {
            throw new Error(
              "Could not read the next-day flight departure time.",
            );
          }
          const totalMinutes = await DateUtils.getTimeInMinutes(departureTime);
          const startMinutes = 0; // 00:00
          const endMinutes = 3 * 60;
          expect(totalMinutes).toBeGreaterThanOrEqual(startMinutes);
          expect(totalMinutes).toBeLessThanOrEqual(endMinutes);
        }
      },
    );
  }

  async verifyFlightSearchResult(outcome: FlightSearchOutcome) {
    await this.steps.run("Verify Flight Search Results Displayed", async () => {
      expect(outcome.status).toBe("results");
    });
  }

  async verifyNextDayDepartureSectionVisible() {
    await this.steps.run(
      "Verify Next Day Departure Section Visible",
      async () => {
        await this.scrollToNextDayDepartures();
        await expect(this.locators.nextDayDepartureSection).toBeVisible();
      },
    );
  }
}

