import assert from 'node:assert/strict';
import { test } from 'node:test';
import { requestedBookingScenarios } from './booking-scenarios';
import { selectSyntheticGuestInformation } from './synthetic-passenger-data';

test('selects matching synthetic details for an 11-passenger booking', async () => {
  const details = await selectSyntheticGuestInformation({
    adults: 4,
    children: 3,
    infants: 2,
    infantsWithSeat: 2,
    youngAdults: 0,
  });

  assert.equal(details.travelers.length, 11);
  assert.equal(details.visibleDateOfBirths.length, 7);
  assert.equal(details.additionalDateOfBirths.length, 4);
  assert.equal(details.contact.primaryGuest, `${details.travelers[0].firstName} ${details.travelers[0].lastName}`);
  assert.equal(details.contact.email, 'uat.synthetic@example.invalid');
});

test('uses the same infant records for with-seat and without-seat categories', async () => {
  const details = await selectSyntheticGuestInformation({
    adults: 4,
    children: 0,
    infants: 5,
    infantsWithSeat: 4,
    youngAdults: 0,
  });

  const selectedInfants = details.travelers.slice(4);
  assert.equal(selectedInfants.length, 9);
  assert.equal(new Set(selectedInfants.map((traveler) => traveler.firstName)).size, 9);
  assert.equal(details.visibleDateOfBirths.length, 9);
  assert.equal(details.additionalDateOfBirths.length, 4);
});

test('rejects passenger counts above each category capacity', async () => {
  const overLimitRequests = [
    {
      counts: { adults: 10, children: 0, infants: 0, infantsWithSeat: 0, youngAdults: 0 },
      error: /Synthetic passenger data has 9 adults; 10 were requested/,
    },
    {
      counts: { adults: 1, children: 9, infants: 0, infantsWithSeat: 0, youngAdults: 0 },
      error: /Synthetic passenger data has 8 children; 9 were requested/,
    },
    {
      counts: { adults: 1, children: 0, infants: 0, infantsWithSeat: 0, youngAdults: 9 },
      error: /Synthetic passenger data has 8 young adults; 9 were requested/,
    },
    {
      counts: { adults: 9, children: 0, infants: 5, infantsWithSeat: 5, youngAdults: 0 },
      error: /Synthetic passenger data has 9 infants with or without a seat; 10 were requested/,
    },
  ];

  for (const request of overLimitRequests) {
    await assert.rejects(selectSyntheticGuestInformation(request.counts), request.error);
  }
});

test('covers passenger counts from every configured booking scenario', async () => {
  for (const scenario of requestedBookingScenarios) {
    const details = await selectSyntheticGuestInformation(scenario.search.passengers);
    const expectedCount = Object.values(scenario.search.passengers)
      .filter((count): count is number => typeof count === 'number')
      .reduce((sum, count) => sum + count, 0);
    assert.equal(details.travelers.length, expectedCount, scenario.name);
  }
});
