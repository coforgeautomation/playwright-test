import type { PaymentCardDetails } from '../models/bookingDetails';

/**
 * The card used when a test must complete a booking. Values come from UAT_PAYMENT_* environment variables. Without them,
 * the publicly documented Visa test number is used, and only on the pre-production site (it can never charge a real card).
 */
export function testPaymentCard(siteUrl: string): PaymentCardDetails {
  const fromEnv = process.env.UAT_PAYMENT_CARD_NUMBER;
  if (!fromEnv && !/\bppe\b|\bppe[.-]/i.test(siteUrl)) {
    throw new Error('Completing a payment outside the pre-production site needs UAT_PAYMENT_CARD_NUMBER (and its expiry and security code) to be set.');
  }
  return {
    cardNumber: fromEnv ?? '4111111111111111',
    cardholderName: process.env.UAT_PAYMENT_CARD_NAME ?? 'UAT Synthetic',
    expiryMonth: process.env.UAT_PAYMENT_CARD_EXPIRY_MONTH ?? '12',
    expiryYear: process.env.UAT_PAYMENT_CARD_EXPIRY_YEAR ?? '30',
    securityCode: process.env.UAT_PAYMENT_CARD_CVV ?? '123',
    billingCountry: process.env.UAT_PAYMENT_BILLING_COUNTRY ?? 'United States',
  };
}
