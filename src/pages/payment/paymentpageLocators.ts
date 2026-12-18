import type { Locator, Page } from '@playwright/test';

export class PaymentPageLocators {
  constructor(private readonly page: Page) {}

  get cardNumberField(): Locator {
    return this.page.locator('input#cardNumber');
  }

  get cardholderNameField(): Locator {
    return this.page.locator('input#cardholderName');
  }

  get expiryMonthField(): Locator {
    return this.page.locator('input#expiryMonth');
  }

  get expiryYearField(): Locator {
    return this.page.locator('input#expiryYear');
  }

  get securityCodeField(): Locator {
    return this.page.locator('input#cvv');
  }

  get emailField(): Locator {
    return this.page.getByRole('combobox', { name: 'Email address' });
  }

  get billingCountryField(): Locator {
    return this.page.locator('#billing-address-cont-addressPresentercountryCode');
  }

  get termsCheckbox(): Locator {
    return this.page.getByRole('checkbox', {
      name: 'By clicking this box, I agree to the terms and conditions and fare rules',
    });
  }

  get payNowButton(): Locator {
    return this.page.getByRole('button', { name: 'Pay now', exact: true });
  }

  get heading(): Locator {
    // A new booking shows "How would you like to pay?"; a purchase on an existing booking shows a "Payment" heading instead.
    return this.page
      .getByText('How would you like to pay?', { exact: true })
      .or(this.page.getByRole('heading', { name: 'Payment', exact: true, level: 1 }))
      .first();
  }
  get purchaseSuccessMessage(): Locator { return this.page.getByText(/payment for the additional service.*successful|purchase.*(success|complete)|successfully purchased/i).first(); }
  /** The total the payment page asks for: labelled "To Pay" on a purchase for an existing booking and "Total:" on a new booking. */
  get amountToPay(): Locator { return this.page.getByText(/^(To Pay|Total:?)$/i).locator("xpath=following::*[starts-with(normalize-space(.), 'AED') or starts-with(normalize-space(.), 'USD')][1]").last(); }

}
