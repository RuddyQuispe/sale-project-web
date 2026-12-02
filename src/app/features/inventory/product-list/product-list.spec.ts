import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';

import { Product } from '../../../models/inventory/product';
import { ProductList } from './product-list';

const COFFEE: Product = { id: 1, sku: 'SKU-001', name: 'Coffee 500g', price: 12.5, stock: 10 };

describe('ProductList', () => {
  let fixture: ComponentFixture<ProductList>;
  let http: HttpTestingController;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        // Dialogs report their result only after the closing animation
        { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ProductList);
    http.expectOne('/api/inventory/products').flush([COFFEE]);
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  function rows(): string[] {
    return Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('tr.mat-mdc-row')).map((row) =>
      Array.from(row.querySelectorAll('td'))
        .map((cell) => cell.textContent!.trim())
        .join(' '),
    );
  }

  function clickButton(text: string): void {
    const button = Array.from(document.querySelectorAll('button')).find((b) => b.textContent!.trim() === text);
    expect(button, `button "${text}"`).toBeDefined();
    button!.click();
  }

  function type(name: string, value: string): void {
    const input = document.querySelector<HTMLInputElement>(`.cdk-overlay-container input[name="${name}"]`)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur'));
  }

  function submitDialog(): void {
    document.querySelector('.cdk-overlay-container form')!.dispatchEvent(new Event('submit'));
  }

  it('lists the products with their price and stock', () => {
    expect(rows()).toEqual(['SKU-001 Coffee 500g 12.50 10 Add stock']);
  });

  it('adds the registered product to the table', async () => {
    clickButton('New product');
    await fixture.whenStable();
    type('sku', 'sku-002');
    type('name', 'Tea 100g');
    type('price', '4');
    submitDialog();

    const request = http.expectOne('/api/inventory/products');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ sku: 'sku-002', name: 'Tea 100g', price: 4 });
    request.flush({ id: 2, sku: 'SKU-002', name: 'Tea 100g', price: 4, stock: 0 });
    await fixture.whenStable();

    expect(rows()).toEqual(['SKU-001 Coffee 500g 12.50 10 Add stock', 'SKU-002 Tea 100g 4.00 0 Add stock']);
  });

  it('shows a repeated SKU on the SKU field and keeps the dialog open', async () => {
    clickButton('New product');
    await fixture.whenStable();
    type('sku', 'SKU-001');
    type('name', 'Another coffee');
    type('price', '9.90');
    submitDialog();

    http.expectOne('/api/inventory/products').flush(
      { status: 409, detail: 'SKU already registered', code: 'INVENTORY_DUPLICATE_SKU' },
      { status: 409, statusText: 'Conflict' },
    );
    await fixture.whenStable();

    expect(document.querySelector('.cdk-overlay-container mat-error')?.textContent).toContain('SKU already exists');
    expect(rows()).toHaveLength(1);
  });

  it('does not call the API while the product is invalid', async () => {
    clickButton('New product');
    await fixture.whenStable();
    type('sku', 'SKU-002');
    type('name', 'Tea 100g');
    type('price', '1.999');
    submitDialog();
    type('price', '0');
    submitDialog();

    http.expectNone((request) => request.method === 'POST');
  });

  it('updates the stock of the row with the answer of the API', async () => {
    clickButton('Add stock');
    await fixture.whenStable();
    type('quantity', '5');
    submitDialog();

    const request = http.expectOne('/api/inventory/products/1/stock-entries');
    expect(request.request.body).toEqual({ quantity: 5 });
    request.flush({ ...COFFEE, stock: 15 });
    await fixture.whenStable();

    expect(rows()).toEqual(['SKU-001 Coffee 500g 12.50 15 Add stock']);
  });

  it('does not send a quantity out of range', async () => {
    clickButton('Add stock');
    await fixture.whenStable();
    type('quantity', '0');
    submitDialog();
    type('quantity', '1000001');
    submitDialog();

    http.expectNone((request) => request.method === 'POST');
  });
});
