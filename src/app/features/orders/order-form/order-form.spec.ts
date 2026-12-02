import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { provideRouter, Router } from '@angular/router';

import { clickButton, rowsOf } from '../../../../testing/dom';
import { COFFEE, TEA } from '../../../../testing/inventory';
import { OrderForm } from './order-form';

describe('OrderForm', () => {
  let fixture: ComponentFixture<OrderForm>;
  let http: HttpTestingController;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(OrderForm);
    http.expectOne('/api/inventory/products').flush([COFFEE, TEA]);
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  function page(): HTMLElement {
    return fixture.nativeElement as HTMLElement;
  }

  async function openProducts(): Promise<HTMLElement[]> {
    page().querySelector<HTMLElement>('.mat-mdc-select-trigger')!.click();
    await fixture.whenStable();
    return Array.from(document.querySelectorAll<HTMLElement>('mat-option'));
  }

  async function addLine(productName: string, quantity: string): Promise<void> {
    const options = await openProducts();
    options.find((option) => option.textContent!.includes(productName))!.click();
    const input = page().querySelector<HTMLInputElement>('input[name="quantity"]')!;
    input.value = quantity;
    input.dispatchEvent(new Event('input'));
    clickButton('Add line');
    await fixture.whenStable();
  }

  it('creates the order with its lines and opens it', async () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    await addLine('Coffee 500g', '3');
    await addLine('Tea 100g', '5');

    expect(rowsOf(page())).toEqual(['SKU-001 Coffee 500g 12.50 3 37.50 delete', 'SKU-002 Tea 100g 4.00 5 20.00 delete']);
    expect(page().querySelector('.total')?.textContent).toContain('57.50');

    clickButton('Confirm order');
    const request = http.expectOne('/api/orders');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      items: [
        { productId: 1, quantity: 3 },
        { productId: 2, quantity: 5 },
      ],
    });
    request.flush({ id: 9, createdAt: '2026-12-01T10:30:00', total: 57.5, details: [] });
    await fixture.whenStable();

    expect(navigate).toHaveBeenCalledWith(['/orders', 9]);
  });

  it('does not offer a product that is already in the order', async () => {
    await addLine('Coffee 500g', '3');

    const options = await openProducts();
    const coffee = options.find((option) => option.textContent!.includes('Coffee 500g'))!;
    const tea = options.find((option) => option.textContent!.includes('Tea 100g'))!;

    expect(coffee.getAttribute('aria-disabled')).toBe('true');
    expect(tea.getAttribute('aria-disabled')).toBe('false');
  });

  it('names the product without stock and shows the stock left', async () => {
    await addLine('Coffee 500g', '3');
    await addLine('Tea 100g', '5');

    clickButton('Confirm order');
    http.expectOne('/api/orders').flush(
      { status: 409, detail: 'Insufficient stock for product 2', code: 'INVENTORY_INSUFFICIENT_STOCK' },
      { status: 409, statusText: 'Conflict' },
    );
    http.expectOne('/api/inventory/products').flush([COFFEE, { ...TEA, stock: 2 }]);
    await fixture.whenStable();

    expect(document.querySelector('.cdk-overlay-container')?.textContent).toContain('Not enough stock for Tea 100g');
    const options = await openProducts();
    expect(options.find((option) => option.textContent!.includes('Tea 100g'))!.textContent).toContain('stock 2');
    expect(rowsOf(page())).toHaveLength(2);
  });

  it('cannot be confirmed without lines', () => {
    const confirm = Array.from(page().querySelectorAll('button')).find((b) => b.textContent!.trim() === 'Confirm order')!;

    expect(confirm.disabled).toBe(true);
  });

  it('does not add a line with an invalid quantity', async () => {
    await addLine('Coffee 500g', '0');

    expect(rowsOf(page())).toEqual(['Add at least one product.']);
  });
});
