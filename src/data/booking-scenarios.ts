import type { FlightSearchCriteria } from '../models/flightSearchCriteria';
import type { FareFamily } from '../pages/flight-search/flight-searchpageLocators';

export interface RequestedBookingScenario {
  name: string;
  search: FlightSearchCriteria;
  fareFamily: FareFamily;
  followUp: string[];
  seatSelectionRequired?: boolean;
  baggageRequired?: boolean;
  addAllAvailableAncillaries?: boolean;
}

export const requestedBookingScenarios: RequestedBookingScenario[] = [
  {
    name: 'Multi-city Business Value: Kolkata to Abu Dhabi to London to Abu Dhabi',
    search: {
      tripType: 'Multi-city',
      segments: [
        {
          origin: { query: 'Kolkata', optionMatch: 'CCU' },
          destination: { query: 'Abu Dhabi', optionMatch: 'AUH' },
          departureDate: '2026-12-04',
        },
        {
          origin: { query: 'Abu Dhabi', optionMatch: 'AUH' },
          destination: { query: 'London', optionMatch: 'Heathrow Airport' },
          departureDate: '2026-12-12',
        },
        {
          origin: { query: 'London', optionMatch: 'Heathrow Airport' },
          destination: { query: 'Abu Dhabi', optionMatch: 'AUH' },
          departureDate: '2026-12-18',
        },
      ],
      passengers: {
        adults: 4,
        children: 3,
        infants: 0,
        infantsWithSeat: 2,
      },
      cabin: 'Business',
    },
    fareFamily: 'Value',
    followUp: [
      'Select a fare for each requested flight',
      'Enter and verify guest details',
      'Continue through seat selection',
      'Select baggage for the requested flights',
      'Review available extras and lounge options',
      'Verify the payment page without submitting payment',
    ],
  },
  {
    name: 'Round trip Economy Comfort: Abu Dhabi to London',
    search: {
      tripType: 'Round trip',
      origin: { query: 'Abu Dhabi', optionMatch: 'AUH' },
      destination: { query: 'London', optionMatch: 'Heathrow Airport' },
      departureDate: '2026-12-12',
      returnDate: '2026-12-17',
      passengers: {
        adults: 4,
        children: 3,
        infants: 0,
        infantsWithSeat: 0,
      },
      cabin: 'Economy',
    },
    fareFamily: 'Comfort',
    followUp: [
      'Select a fare for each requested flight',
      'Enter and verify guest details',
      'Continue through seat selection',
      'Select baggage for the requested flights',
      'Review available extras and lounge options',
      'Verify the payment page without submitting payment',
    ],
  },
  {
    name: 'One-way Economy: London to Abu Dhabi',
    search: {
      tripType: 'One way',
      origin: { query: 'London', optionMatch: 'Heathrow Airport' },
      destination: { query: 'Abu Dhabi', optionMatch: 'AUH' },
      departureDate: '2026-12-24',
      passengers: {
        adults: 5,
        children: 3,
        infants: 0,
        infantsWithSeat: 0,
      },
      cabin: 'Economy',
    },
    fareFamily: 'Value',
    followUp: [
      'Select a seat for every traveler',
      'Add baggage for the selected travelers',
      'Add every available ancillary',
      'Continue to the payment page without submitting payment',
    ],
    seatSelectionRequired: true,
    baggageRequired: true,
    addAllAvailableAncillaries: true,
  },
  {
    name: 'One-way Economy Value: Kolkata to Abu Dhabi (Nov 30 departure)',
    search: {
      tripType: 'One way',
      origin: { query: 'Kolkata', optionMatch: 'CCU' },
      destination: { query: 'Abu Dhabi', optionMatch: 'AUH' },
      departureDate: '2026-11-30',
      passengers: {
        adults: 4,
        children: 3,
        infants: 2,
        infantsWithSeat: 2,
      },
      cabin: 'Economy',
    },
    fareFamily: 'Value',
    followUp: [
      'Select the Economy Value fare',
      'Enter and verify guest details',
      'Continue through seat selection',
      'Select baggage for the requested flight',
      'Add every available ancillary',
      'Continue to the payment page without submitting payment',
    ],
    addAllAvailableAncillaries: true,
  },
  {
    name: 'Round trip Business Value: Kolkata to Abu Dhabi (Dec 5 departure)',
    search: {
      tripType: 'Round trip',
      origin: { query: 'Kolkata', optionMatch: 'CCU' },
      destination: { query: 'Abu Dhabi', optionMatch: 'AUH' },
      departureDate: '2026-12-05',
      returnDate: '2026-12-12',
      passengers: {
        adults: 4,
        children: 3,
        infants: 2,
        infantsWithSeat: 2,
      },
      cabin: 'Business',
    },
    fareFamily: 'Value',
    followUp: [
      'Select a fare for each requested flight',
      'Enter and verify guest details',
      'Continue through seat selection',
      'Select baggage for the requested flights',
      'Review available extras and lounge options',
      'Verify the payment page without submitting payment',
    ],
  },
];
