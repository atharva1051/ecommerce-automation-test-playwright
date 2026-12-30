import { test, expect } from '@playwright/test';
import * as allure from 'allure-js-commons';

const DEMO_USER = {
  email: 'candidate@voltcraft.demo',
  password: 'Volt123!',
};

const PROMO_CODE = 'SAVE10';

const EXPECTED_SUMMARY = {
  subtotal: '$508.98',
  discount: '-$50.90',
  shipping: 'Free',
  tax: '$36.65',
  total: '$494.73',
};

const SHIPPING = {
  fullName: 'Test Buyer',
  address: '123 MG Road, Indiranagar',
  city: 'Bengaluru',
  postalCode: '560038',
  country: 'India',
};

const DEMO_CARD = {
  number: '4242 4242 4242 4242',
  expiry: '12/28',
  cvv: '123',
};

test.describe('VoltCraft E-Commerce', () => {
  test.afterEach(async ({ page }, testInfo) => {
    if (page.isClosed()) return;
    const isSuccess = testInfo.status === testInfo.expectedStatus;
    const label = isSuccess ? 'Success Screenshot' : 'Failure Evidence Screenshot';
    const screenshot = await page.screenshot({ fullPage: true });
    await allure.attachment(label, screenshot, 'image/png');
  });

  test('Happy flow with promo code SAVE10', async ({ page }) => {
    await allure.epic('VoltCraft Store');
    await allure.feature('Checkout');
    await allure.story('Happy flow with promo code');
    await allure.severity('critical');
    await allure.tags('smoke', 'e2e', 'happy-path');
    await allure.description(
      'End-to-end purchase flow: sign in, filter/search products, update cart quantity, apply SAVE10 promo code, verify summary totals, place order with demo card, confirm order persists in order history across reload, and sign out.'
    );

    let orderId = '';

    await allure.step('Sign in as demo candidate', async () => {
      await page.goto('#catalog');
      await expect(page.getByTestId('catalog-view')).toBeVisible();

      await page.getByTestId('nav-login').click();
      await expect(page.getByTestId('login-view')).toBeVisible();

      await page.getByTestId('login-email').fill(DEMO_USER.email);
      await page.getByTestId('login-password').fill(DEMO_USER.password);
      await page.getByTestId('login-submit').click();

      await expect(page.getByTestId('catalog-view')).toBeVisible();
      await expect(page.getByTestId('user-email')).toHaveText(DEMO_USER.email);
    });

    await allure.step('Filter Audio and search MechKey to add products', async () => {
      await page.getByTestId('filter-audio').click();
      await expect(page.getByTestId('product-card-aerobuds-pro')).toBeVisible();
      await page.getByTestId('add-to-cart-aerobuds-pro').click();
      await expect(page.getByTestId('cart-count')).toHaveText('1');

      await page.getByTestId('filter-all').click();
      await page.getByTestId('search-input').fill('MechKey');
      await expect(page.getByTestId('product-card-mechkey-75')).toBeVisible();
      await page.getByTestId('add-to-cart-mechkey-75').click();
      await expect(page.getByTestId('cart-count')).toHaveText('2');
    });

    await allure.step('Update cart quantity, apply SAVE10, and verify order summary', async () => {
      await page.getByTestId('nav-cart').click();
      await expect(page.getByTestId('cart-view')).toBeVisible();

      await page.getByTestId('qty-inc-aerobuds-pro').click();
      await expect(page.getByTestId('qty-val-aerobuds-pro')).toHaveText('2');
      await expect(page.getByTestId('cart-count')).toHaveText('3');

      await page.getByTestId('promo-input').fill(PROMO_CODE);
      await page.getByTestId('apply-promo').click();
      await expect(page.getByTestId('promo-feedback')).toContainText(`Applied ${PROMO_CODE}`);

      await expect(page.getByTestId('summary-subtotal')).toHaveText(EXPECTED_SUMMARY.subtotal);
      await expect(page.getByTestId('summary-discount')).toHaveText(EXPECTED_SUMMARY.discount);
      await expect(page.getByTestId('summary-shipping')).toHaveText(EXPECTED_SUMMARY.shipping);
      await expect(page.getByTestId('summary-tax')).toHaveText(EXPECTED_SUMMARY.tax);
      await expect(page.getByTestId('summary-total')).toHaveText(EXPECTED_SUMMARY.total);
    });

    await allure.step('Complete checkout with demo card and verify confirmation', async () => {
      await page.getByTestId('checkout-btn').click();
      await expect(page.getByTestId('checkout-view')).toBeVisible();

      await page.getByTestId('checkout-name').fill(SHIPPING.fullName);
      await expect(page.getByTestId('checkout-email')).toHaveValue(DEMO_USER.email);
      await page.getByTestId('checkout-address').fill(SHIPPING.address);
      await page.getByTestId('checkout-city').fill(SHIPPING.city);
      await page.getByTestId('checkout-postal').fill(SHIPPING.postalCode);
      await page.getByTestId('checkout-country').selectOption(SHIPPING.country);

      await expect(page.getByTestId('payment-card')).toBeChecked();
      await page.getByTestId('checkout-card-number').fill(DEMO_CARD.number);
      await page.getByTestId('checkout-card-expiry').fill(DEMO_CARD.expiry);
      await page.getByTestId('checkout-card-cvv').fill(DEMO_CARD.cvv);

      await page.getByTestId('place-order-btn').click();

      await expect(page.getByTestId('confirmation-view')).toBeVisible();
      await expect(page.getByTestId('confirmation-heading')).toHaveText('Order Placed Successfully!');
      await expect(page.getByTestId('order-total')).toHaveText(EXPECTED_SUMMARY.total);

      const orderIdText = (await page.getByTestId('order-id').textContent())?.trim() ?? '';
      expect(orderIdText).toMatch(/^VC-\d{4}-\d{5}$/);
      orderId = orderIdText;
      await allure.parameter('Order ID', orderId);

      const screenshot = await page.screenshot({ fullPage: true });
      await allure.attachment('Order Confirmation', screenshot, 'image/png');
    });

    await allure.step('Verify order appears in Order History and persists after reload', async () => {
      await page.getByTestId('view-orders-btn').click();
      await expect(page.getByTestId('orders-view')).toBeVisible();

      const orderCard = page.getByTestId(`order-card-${orderId}`);
      await expect(orderCard).toBeVisible();
      await expect(orderCard).toContainText(orderId);
      await expect(orderCard).toContainText('Confirmed');
      await expect(orderCard).toContainText(EXPECTED_SUMMARY.total);

      await page.reload();
      await expect(page.getByTestId('orders-view')).toBeVisible();
      await expect(orderCard).toBeVisible();
      await expect(orderCard).toContainText(EXPECTED_SUMMARY.total);
    });

    await allure.step('Sign out', async () => {
      await page.getByTestId('logout-btn').click();
      await expect(page.getByTestId('nav-login')).toBeVisible();
    });
  });

  test('Invalid promo code assertion failure (evidence demo)', async ({ page }) => {
    await allure.epic('VoltCraft Store');
    await allure.feature('Cart & Promotions');
    await allure.story('Invalid promo code handling');
    await allure.severity('normal');
    await allure.tags('negative', 'evidence-demo');
    await allure.description(
      'Demonstrates Allure v3 failure reporting with screenshot evidence by applying an invalid promo code and asserting it was applied.'
    );

    await allure.step('Add AeroBuds Pro to cart and open cart', async () => {
      await page.goto('#catalog');
      await expect(page.getByTestId('catalog-view')).toBeVisible();
      await page.getByTestId('add-to-cart-aerobuds-pro').click();
      await expect(page.getByTestId('cart-count')).toHaveText('1');

      await page.getByTestId('nav-cart').click();
      await expect(page.getByTestId('cart-view')).toBeVisible();
    });

    await allure.step('Apply invalid promo code INVALID20 and expect applied message', async () => {
      const invalidCode = 'INVALID20';
      await page.getByTestId('promo-input').fill(invalidCode);
      await page.getByTestId('apply-promo').click();
      await allure.parameter('Promo Code', invalidCode);

      // Intentional assertion failure so Allure captures failure screenshot evidence
      await expect(page.getByTestId('promo-feedback')).toContainText(`Applied ${invalidCode}`, {
        timeout: 3000,
      });
    });
  });
});
