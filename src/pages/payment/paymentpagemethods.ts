import type { Locator, Page } from '@playwright/test';
import { BasePage } from '../../core/base-page';
import type { PaymentCardDetails } from '../../models/bookingDetails';
import { PaymentPageLocators } from './paymentpageLocators';
import { testPaymentCard } from '../../data/payment-card';
import { rememberCreatedBooking } from '../../data/created-bookings';
import { selectSyntheticGuestInformation } from '../../data/synthetic-passenger-data';

export class PaymentPageMethods extends BasePage {
  readonly locators: PaymentPageLocators;
  private bookingReference: string | undefined;
  private quotedAmount: string | undefined;

  /** The reference of the booking this test created. Throws when no booking was created earlier in the test. */
  get createdBookingReference(): string {
    if (!this.bookingReference) throw new Error('No booking has been created in this test yet, so there is no booking reference to use.');
    return this.bookingReference;
  }

  constructor(page: Page) {
    super(page, 'Payment');
    this.locators = new PaymentPageLocators(page);
  }

  async verifyPageLoaded(): Promise<void> {
    await this.steps.run('Verify the payment page is displayed', async () => {
      await this.locators.heading.waitFor({ state: 'visible', timeout: 60000 });
      await this.captureScreenshot('payment');
    });
  }

  async fillCardDetails(card: PaymentCardDetails): Promise<void> {
    await this.steps.run('Enter payment card details', async () => {
      // The card fields are masked inputs, so type into them like a customer; every field is checked after typing.
      await this.fillAllCardFields(card);

      if (card.billingCountry) {
        await this.ui.click(this.locators.billingCountryField, 'billing country field');
        await this.locators.billingCountryField.pressSequentially(card.billingCountry, { delay: 60 });
        await this.ui.click(
          this.page.getByRole('option').filter({ hasText: card.billingCountry }).first(),
          'billing country option',
        );
      }
    });
  }

  /** Types one value and confirms the field kept it; retypes up to three times (the form can clear or drop characters). */
  private async setField(field: Locator, value: string, digitsOnly = false): Promise<void> {
    const same = (text: string) => (digitsOnly ? text.replace(/\D/g, '') === value.replace(/\D/g, '') : text.trim() === value);
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      await field.click();
      await this.page.keyboard.press('Control+A');
      await this.page.keyboard.press('Backspace');
      await field.pressSequentially(value, { delay: 80 });
      await this.page.waitForTimeout(250);
      if (same(await field.inputValue())) return;
    }
    throw new Error('A payment form field did not keep the value typed into it.');
  }

  /** Fills number, name, expiry and security code, then goes round again: the form can re-render and clear earlier fields. */
  private async fillAllCardFields(card: PaymentCardDetails): Promise<void> {
    const fields = async () => [
      [await this.hostedField('Card number', this.locators.cardNumberField), card.cardNumber, true],
      [this.locators.cardholderNameField, card.cardholderName, false],
      [this.locators.expiryMonthField, card.expiryMonth, true],
      [this.locators.expiryYearField, card.expiryYear, true],
      [await this.hostedField('CVV / CVC', this.locators.securityCodeField), card.securityCode, true],
    ] as const;
    for (let pass = 1; pass <= 2; pass += 1) {
      for (const [field, value, digitsOnly] of await fields()) {
        const current = await field.inputValue().catch(() => '');
        const keeps = digitsOnly ? current.replace(/\D/g, '') === value.replace(/\D/g, '') : current.trim() === value;
        if (pass === 1 || !keeps) await this.setField(field, value, digitsOnly);
      }
    }
  }

  /**
   * The PPE payment page can render the card number and CVV as hosted fields inside an iframe that follows the field's
   * label. Use the hosted input when that iframe is present, otherwise the plain input.
   */
  private async hostedField(label: string, direct: Locator): Promise<Locator> {
    const frame = this.page.locator(`xpath=//*[starts-with(normalize-space(text()), "${label}")]/following::iframe[1]`);
    // The hosted iframe loads a moment after the form; wait for whichever layout this page uses.
    await frame.or(direct).first().waitFor({ state: 'attached', timeout: 20000 }).catch(() => undefined);
    if ((await frame.count()) > 0) return frame.contentFrame().locator('input:not([aria-hidden])').first();
    return direct;
  }

  /** Number of digits currently typed into the card number field (used to confirm the form accepted it). */
  async cardNumberDigits(): Promise<number> {
    const field = await this.hostedField('Card number', this.locators.cardNumberField);
    return (await field.inputValue()).replace(/\D/g, '').length;
  }

  /**
   * Pays with the test card and waits for the confirmation page, then remembers the booking reference it shows.
   * This creates a real booking on the site under test.
   */
  async completeBookingWithTestCard(): Promise<void> {
    await this.steps.run('Complete the payment to create the booking', async () => {
      await this.payWithTestCard();
      // The confirmation page shows the heading first and the reference a moment later: read the reference in one step once it is there.
      const handle = await this.page.waitForFunction(
        () => document.body.innerText.replace(/\s+/g, ' ').match(/Booking reference number:?\s*([A-Z0-9]{6})(?![A-Za-z0-9])/)?.[1] ?? null,
        undefined,
        { timeout: 150000 },
      );
      this.bookingReference = String(await handle.jsonValue());
      // Later cases (for example a post-booking purchase) open this booking from Manage Booking. The synthetic lead guest's surname is the one the booking was made with.
      const guests = await selectSyntheticGuestInformation({ adults: 1, children: 0, infants: 0, infantsWithSeat: 0 });
      rememberCreatedBooking({ reference: this.bookingReference, lastName: guests.travelers[0].lastName, siteUrl: this.page.url() });
    });
  }

  /** Fills in the test card and submits the payment. Shared by a new booking and by a purchase on an existing booking. This is a real charge on the site under test. */
  async payWithTestCard(): Promise<void> {
    await this.steps.run('Pay with the test card', async () => {
      const card = testPaymentCard(this.page.url());
      await this.fillCardDetails(card);
      await this.fillBillingAddress({ line1: '1 Test Street', zipCode: '10001', city: 'New York', state: 'New York' });
      await this.acceptTerms();
      await this.fillAllCardFields(card); // anything the form cleared while the address was entered is typed again
      if ((await this.cardNumberDigits()) !== testPaymentCard(this.page.url()).cardNumber.length) {
        throw new Error('The card number was not accepted by the payment form, so the payment was not submitted.');
      }
      // Remember the amount the page asked for, so it can be compared with what the confirmation says was charged.
      // Best effort: a page that shows the total in another form must never stop the payment itself.
      this.quotedAmount = await this.locators.amountToPay.innerText({ timeout: 5000 }).then(amountDigits, () => undefined);
      await this.submitPayment();
    });
  }

  /** The amount charged, as shown in the confirmation banner ("Total including taxes: AED 230"), must equal the amount quoted on the payment page. */
  async verifyChargedAmountMatchesQuote(): Promise<void> {
    await this.steps.run('Verify the charged amount equals the quoted amount', async () => {
      if (!this.quotedAmount) throw new Error('No amount was quoted before payment in this test, so there is nothing to compare the charge with.');
      const banner = this.page.getByText(/Total including taxes/i).first();
      await banner.waitFor({ state: 'visible', timeout: 60000 });
      const charged = amountDigits(await banner.innerText());
      if (charged !== this.quotedAmount) throw new Error(`The amount charged (${charged}) is not the amount quoted before payment (${this.quotedAmount}).`);
    });
  }

  /** Billing address fields shown after the country is chosen (US-style form: street, ZIP, city, state). */
  async fillBillingAddress(address: { line1: string; zipCode: string; city: string; state: string }): Promise<void> {
    await this.steps.run('Enter the billing address', async () => {
      const prefix = '#billing-address-cont-addressPresenter';
      for (const [id, value] of [['line1', address.line1], ['zipCode', address.zipCode], ['city', address.city]] as const) {
        const field = this.page.locator(`${prefix}${id}`);
        await field.click();
        await field.pressSequentially(value, { delay: 40 });
      }
      const state = this.page.locator(`${prefix}state, ${prefix}stateCode, [formcontrolname="state"], [formcontrolname="stateCode"]`).first();
      await state.click();
      await state.pressSequentially(address.state, { delay: 40 });
      const option = this.page.getByRole('option').filter({ hasText: address.state }).first();
      if (await option.isVisible().catch(() => false)) await option.click();
    });
  }

  async acceptTerms(): Promise<void> {
    await this.steps.run('Accept the payment terms', async () => {
      const checkbox = this.locators.termsCheckbox;
      if (!(await checkbox.isChecked())) {
        await this.ui.check(checkbox, 'payment terms');
      }
    });
  }

  /** Submits the payment. Only used to seed a PPE booking; regression cases stop before this. */
  async submitPayment(): Promise<void> {
    await this.steps.run('Submit the payment', async () => {
      await this.ui.click(this.locators.payNowButton, 'pay now');
    });
  }

  async isPayNowEnabled(): Promise<boolean> {
    return this.steps.run('Check if the Pay Now button is enabled', async () => {
      await this.verifyPageLoaded();
      return this.locators.payNowButton.isEnabled();
    });
  }
  async verifyPurchaseSuccessMessage(): Promise<void> { await this.steps.run('Verify the purchase success message is displayed', async () => { await this.locators.purchaseSuccessMessage.waitFor({ state: 'visible', timeout: 90000 }); }); }

}

/** "AED 1,230.50" -> "1230.50" so amounts written differently on two pages compare equal. */
function amountDigits(text: string): string {
  const match = text.replace(/,/g, '').match(/(\d+(?:\.\d+)?)/);
  if (!match) throw new Error(`No amount found in '${text.trim()}'.`);
  return match[1];
}
