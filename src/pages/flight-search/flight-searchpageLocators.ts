import type { Locator, Page } from "@playwright/test";
import type { CabinClass } from "../../models/flightSearchCriteria";

export type FareFamily = "Basic" | "Value" | "Comfort" | "Deluxe";

export class FlightSearchPageLocators {
  constructor(private readonly page: Page) {}

  get searchPanel() {
    return this.page.getByRole("tabpanel").filter({
      has: this.page.getByRole("button", { name: "Search", exact: true }),
    });
  }

  get origin() {
    return this.searchPanel.getByRole("combobox", { name: "Flying from", exact: true });
  }

  get destination() {
    return this.searchPanel.getByRole("combobox", { name: "Flying to", exact: true });
  }

  get searchButton() {
    return this.searchPanel.getByRole("button", { name: "Search", exact: true });
  }

  get oneWay() {
    return this.page.getByRole("tab", { name: "One way", exact: true });
  }

  get roundTrip() {
    return this.page.getByRole("tab", { name: "Round trip", exact: true });
  }

  get multiCity() {
    return this.page.getByRole("tab", { name: "Multi-city", exact: true });
  }

  get travelDates() {
    return this.searchPanel.getByRole("tab", { name: /Travel dates/ });
  }

  get guestsCabinTile() {
    return this.page.getByText("Guests and Cabin", { exact: true });
  }

  journeyType(type: "oneWay" | "roundTrip" | "multiCity") {
    if (type === "oneWay") return this.oneWay;
    if (type === "multiCity") return this.multiCity;
    return this.roundTrip;
  }

  cabinOption(cabin: string) {
    return this.page.getByRole("radio", { name: cabin, exact: true });
  }

  airportFieldForLeg(field: "origin" | "destination", leg = 1) {
    if (!Number.isInteger(leg) || leg < 1) {
      throw new Error(`Flight leg must be a positive integer; received '${leg}'`);
    }
    return this.searchPanel.getByRole("combobox", {
      name: field === "origin" ? "Flying from" : "Flying to",
      exact: true,
    }).nth(leg - 1);
  }

  passengerRow(group: string) {
    return this.page.getByText(group, { exact: true }).locator("xpath=ancestor::*[.//input][1]");
  }

  passengerCount(group: string) {
    return this.passengerRow(group).getByRole("textbox");
  }

  passengerControl(group: string, direction: "increase" | "decrease") {
    return this.passengerRow(group).getByRole("tab", {
      name: direction === "increase" ? "+" : "-",
      exact: true,
    });
  }

  get modifySearchButton() {
    return this.page.getByRole("button", { name: "Modify", exact: true });
  }

  get loginButton() {
    return this.page.getByRole("button", { name: "Log in", exact: true });
  }

  get filterSortButton() {
    return this.page.getByRole("button", { name: "Filter/Sort", exact: true });
  }

  get currencyButton() {
    return this.page.getByRole("button", {
      name: "Choose currency",
      exact: true,
    });
  }

  get showMoreFlightsButton() {
    return this.page.getByRole("button", {
      name: "Show more flights",
      exact: true,
    });
  }

  get outboundFlightHeading() {
    return this.page.getByText("Outbound flight", { exact: true });
  }

  get returnFlightHeading() {
    return this.page.getByText("Return flight", { exact: true });
  }

  get nextDayDepartureSection() {
    return this.page.getByRole("heading", { name: "Next Day Departure" });
  }

  get flightCards() {
    return this.page.locator('[id^="UpsellPremiumRow-"]');
  }

  get recommendedFlightSelectionHeading() {
    return this.page.getByText('Choose your flights', { exact: true });
  }

  get recommendedFlightGroups() {
    return this.page.getByRole('radiogroup');
  }

  get recommendedFareFamilyNames() {
    return this.page.locator('.top-section-container.recommended');
  }

  get recommendedFlightsContinueButton() {
    return this.page.locator(
  '.fare-button.recommended.tntComfortbutton'
);
  }

  get nextDayDepartureFlightCards() {
    // The heading sits beside the next-day cards, not around them, so take the flight rows that follow it. Row ids repeat across the two lists, so the ones before the heading must not be counted.
    return this.page.locator(
      'xpath=//h3[contains(@class,"next-day-flights-title")]/following::*[starts-with(@id,"UpsellPremiumRow-")]',
    );
  }

  get nextDayFlightsTime() {
    return this.page.locator(
      "//h3[contains(text(),'Next day departure')]/following::time[@id='departureTime']",
    );
  }

  get nextDayBusinesFlights() {
    return this.page.locator(
      "//h3[contains(@class,'next-day-flights-title')]/following::*[@data-testid='cabin:Business']",
    );
  }

  get nextDayEconomyFlights() {
    return this.page.locator(
      "//h3[contains(@class,'next-day-flights-title')]/following::*[@data-testid='cabin:Economy']",
    );
  }

  get searchLoadingIndicator() {
    return this.page
      .getByRole("progressbar")
      .or(this.page.locator('[aria-busy="true"]'))
      .first();
  }

  get noFlightsAvailableMessage() {
    return this.page.getByText(/^No Flights Available$/i);
  }

  get autoAdjustedNoFlightsMessage() {
    return this.page.getByText(
      /No flights available on the selected date,?\s*so we have shown you the next available date with flights/i,
    );
  }

  get noFlightsAvailableHeading() {
    return this.page.getByRole('heading', {
      name: "Flights aren't available on the selected date.",
      exact: true,
    });
  }

  get noFlightsAvailableMessages() {
    return this.page.getByText(
      /^No flights are available for \d{2} \w{3} \d{4}\. Please choose from the available dates\.$/i,
    );
  }

  availableFlightDateButtons(card: Locator) {
    return card.getByRole('button', {
      name: /^Fare starting from .* available on /,
    });
  }

  get serviceUnavailableMessage() {
    return this.page.getByText(
      /service unavailable|temporarily unavailable|An unexpected error occurred while processing your request/i,
    );
  }

  get businessErrorMessages() {
    return this.page.getByRole("alert");
  }

  get fareCards() {
    return this.page
      .getByRole("listitem")
      .filter({ hasText: /\b(?:Basic|Value|Comfort|Deluxe)\b/ })
      .or(this.page.locator(".ey-fare-card"));
  }

  get flightDetailsDialog() {
    return this.page.getByRole("dialog");
  }

  get closeFlightDetailsButton() {
    return this.flightDetailsDialog.getByRole("button", {
      name: "Close",
      exact: true,
    });
  }

  flightCard(flightNumber: string) {
    return this.flightCards.filter({
      has: this.page.getByText(flightNumber, { exact: true }),
    });
  }

  nextDayDepartureFlightCard(flightNumber: string) {
    // The page writes the flight number with a space ("EY 200"); callers may pass it with or without one.
    const compact = flightNumber.replace(/\s+/g, '');
    const spaced = new RegExp(String.raw`\b${compact.replace(/^([A-Z0-9]{2})(\d+)$/i, String.raw`$1\s?$2`)}\b`, 'i');
    // Match on the card's whole text: the carrier code and number sit in separate page elements, so a text lookup of the element itself finds nothing.
    return this.nextDayDepartureFlightCards.filter({ hasText: spaced });
  }

  flightDetailsButton(flightNumber: string) {
    return this.flightCard(flightNumber).getByRole("button", {
      name: "Details",
      exact: true,
    });
  }

  flightFareButton(flightNumber: string, cabin?: CabinClass) {
    if (cabin) {
      return this.flightCard(flightNumber)
        .locator(`[data-testid="cabin:${cabin}"]`)
        .getByRole("button", { name: "View", exact: true });
    }
    return this.flightCard(flightNumber).getByRole("button", {
      name: "View",
      exact: true,
    });
  }

  flightFareButtonAt(index: number, cabin?: CabinClass) {
    if (cabin) {
      return this.flightCards
        .nth(index)
        .locator(`[data-testid="cabin:${cabin}"]`)
        .getByRole("button", { name: "View", exact: true });
    }
    return this.flightCards.nth(index).getByRole("button", {
      name: "View",
      exact: true,
    });
  }

  returnFlightSelection(index: number) {
    return this.page.locator('.bound-card-header').filter({
  has: this.page.getByText('Return flight', { exact: true })
});
  }

  nextDayDepartureFlightDetailsButton(flightNumber: string) {
    return this.nextDayDepartureFlightCard(flightNumber).getByRole("button", {
      name: "Details",
      exact: true,
    });
  }

  nextDayDepartureFlightFareButton(flightNumber: string) {
    // Each fare button reads like "From AED 915 View" (one per cabin); the first is the Economy fares for this flight.
    return this.nextDayDepartureFlightCard(flightNumber)
      .getByRole("button", { name: /View\s*$/ })
      .first();
  }

  fareCard(fareFamily: FareFamily) {
  return this.page.locator('.ey-fare-card').filter({
    has: this.page.locator('.price-card-title-label', {
      hasText: new RegExp(`^${fareFamily}$`, 'i')
    })
  });
}

  fareActionButton(fareFamily: FareFamily) {
  return this.fareCard(fareFamily)
    .locator('a,button')
    .filter({
      hasText: /choose|continue/i
    })
    .first();
}

  departureDayButton(dateLabel: string) {
    return this.page.getByRole("button", { name: new RegExp(dateLabel, "i") });
  }
}

