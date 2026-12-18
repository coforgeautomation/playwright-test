import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type {
  GuestContactDetails,
  GuestGender,
  GuestTitle,
  TravelerDetails,
} from '../models/bookingDetails';
import type { PassengerCounts } from '../models/flightSearchCriteria';

type SyntheticTraveler = TravelerDetails & { dateOfBirth: string };

interface SyntheticPassengerDataset {
  passengers: {
    adults: SyntheticTraveler[];
    children: SyntheticTraveler[];
    infants: SyntheticTraveler[];
    youngAdults: SyntheticTraveler[];
  };
  contact: GuestContactDetails;
}

export interface SelectedSyntheticGuestInformation {
  travelers: SyntheticTraveler[];
  visibleDateOfBirths: string[];
  additionalDateOfBirths: string[];
  contact: GuestContactDetails;
}

const syntheticPassengerFile = path.join(__dirname, 'synthetic-passengers.json');

export async function selectSyntheticGuestInformation(
  counts: PassengerCounts,
): Promise<SelectedSyntheticGuestInformation> {
  const source = await readFile(syntheticPassengerFile, 'utf8');
  const parsed: unknown = JSON.parse(source);
  const dataset = parseDataset(parsed);
  const adults = selectPassengers(dataset.passengers.adults, counts.adults, 'adults');
  const children = selectPassengers(dataset.passengers.children, counts.children, 'children');
  validatePassengerCount(counts.infants, 'infants without a seat');
  validatePassengerCount(counts.infantsWithSeat, 'infants with a seat');
  const selectedInfants = selectPassengers(
    dataset.passengers.infants,
    counts.infants + counts.infantsWithSeat,
    'infants with or without a seat',
  );
  const infants = selectedInfants.slice(0, counts.infants);
  const infantsWithSeat = selectedInfants.slice(counts.infants);
  const youngAdults = selectPassengers(
    dataset.passengers.youngAdults,
    counts.youngAdults ?? 0,
    'young adults',
  );
  const travelers = [...adults, ...children, ...infants, ...infantsWithSeat, ...youngAdults];
  const primaryGuest = `${adults[0]?.firstName ?? ''} ${adults[0]?.lastName ?? ''}`.trim();

  if (!primaryGuest || dataset.contact.primaryGuest !== primaryGuest) {
    throw new Error('Synthetic contact details must identify the first selected adult as primary guest.');
  }

  return {
    travelers,
    visibleDateOfBirths: [...children, ...infants, ...infantsWithSeat, ...youngAdults].map(
      (traveler) => traveler.dateOfBirth,
    ),
    additionalDateOfBirths: adults.map(
      (traveler) => traveler.dateOfBirth,
    ),
    contact: dataset.contact,
  };
}

function selectPassengers(
  available: SyntheticTraveler[],
  count: number,
  category: string,
): SyntheticTraveler[] {
  validatePassengerCount(count, category);
  if (count > available.length) {
    throw new RangeError(
      `Synthetic passenger data has ${available.length} ${category}; ${count} were requested.`,
    );
  }
  return available.slice(0, count);
}

function validatePassengerCount(count: number, category: string): void {
  if (!Number.isInteger(count) || count < 0) {
    throw new TypeError(`The requested ${category} count must be a non-negative integer.`);
  }
}

function parseDataset(value: unknown): SyntheticPassengerDataset {
  if (!isRecord(value) || !isRecord(value.passengers)) {
    throw new Error(`Synthetic passenger data '${syntheticPassengerFile}' has an invalid structure.`);
  }

  const passengers = {
    adults: parseTravelers(value.passengers.adults, 'adults'),
    children: parseTravelers(value.passengers.children, 'children'),
    infants: parseTravelers(value.passengers.infants, 'infants'),
    youngAdults: parseTravelers(value.passengers.youngAdults, 'young adults'),
  };
  const total = Object.values(passengers).reduce((sum, group) => sum + group.length, 0);
  const expectedCapacities: Array<[keyof typeof passengers, number]> = [
    ['adults', 9],
    ['children', 8],
    ['infants', 9],
    ['youngAdults', 8],
  ];
  for (const [category, expected] of expectedCapacities) {
    const actual = passengers[category].length;
    if (actual !== expected) {
      throw new Error(`Synthetic passenger data must contain ${expected} ${category}; found ${actual}.`);
    }
  }
  if (total !== 34) {
    throw new Error(`Synthetic passenger data must contain exactly 34 unique travelers; found ${total}.`);
  }
  const names = Object.values(passengers).flat().map(
    (traveler) => `${traveler.firstName} ${traveler.lastName}`,
  );
  if (new Set(names).size !== names.length) {
    throw new Error('Synthetic passenger data must use a unique name for every traveler.');
  }

  if (!isRecord(value.contact)) {
    throw new Error(`Synthetic passenger data '${syntheticPassengerFile}' is missing contact details.`);
  }
  const contact: GuestContactDetails = {
    primaryGuest: requiredString(value.contact.primaryGuest, 'contact.primaryGuest'),
    countryName: requiredString(value.contact.countryName, 'contact.countryName'),
    dialCode: requiredString(value.contact.dialCode, 'contact.dialCode'),
    phoneNumber: requiredString(value.contact.phoneNumber, 'contact.phoneNumber'),
    email: requiredString(value.contact.email, 'contact.email'),
  };

  return { passengers, contact };
}

function parseTravelers(value: unknown, category: string): SyntheticTraveler[] {
  if (!Array.isArray(value)) {
    throw new Error(`Synthetic passenger data must include a ${category} list.`);
  }

  return value.map((entry, index) => {
    if (!isRecord(entry)) {
      throw new Error(`Synthetic ${category} entry ${index + 1} is invalid.`);
    }

    const title = entry.title;
    const gender = entry.gender;
    if (!isGuestTitle(title) || !isGuestGender(gender)) {
      throw new Error(`Synthetic ${category} entry ${index + 1} has an invalid title or gender.`);
    }
    const dateOfBirth = requiredString(entry.dateOfBirth, `${category}[${index}].dateOfBirth`);
    if (!isDate(dateOfBirth)) {
      throw new Error(`Synthetic ${category} entry ${index + 1} has an invalid date of birth.`);
    }

    return {
      firstName: requiredString(entry.firstName, `${category}[${index}].firstName`),
      lastName: requiredString(entry.lastName, `${category}[${index}].lastName`),
      title,
      gender,
      dateOfBirth,
    };
  });
}

function isGuestTitle(value: unknown): value is GuestTitle {
  return [
    'Mr', 'Mstr', 'Mrs', 'Ms', 'Miss', 'He', 'HH', 'HRH', 'Dr', 'N/A', 'Prof',
    'Sheikh', 'Sheikha', 'Sir',
  ].some((title) => title === value);
}

function isGuestGender(value: unknown): value is GuestGender {
  return value === 'Male' || value === 'Female';
}

function requiredString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`Synthetic passenger data field '${field}' must be a non-empty string.`);
  }
  return value;
}

function isDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
