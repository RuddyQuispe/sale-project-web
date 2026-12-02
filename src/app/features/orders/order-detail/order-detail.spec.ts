import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { rowsOf } from '../../../../testing/dom';
import { COFFEE, TEA } from '../../../../testing/inventory';
import { OrderDetail } from './order-detail';

describe('OrderDetail', () => {
  it('shows the prices charged in the order, not the current ones', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: 'orders/:id', component: OrderDetail }]), provideHttpClient(), provideHttpClientTesting()],
    });
    const harness = await RouterTestingHarness.create('/orders/9');
    const http = TestBed.inject(HttpTestingController);

    http.expectOne('/api/orders/9').flush({
      id: 9,
      createdAt: '2026-12-01T10:30:00',
      total: 57.5,
      details: [
        { productId: 1, quantity: 3, unitPrice: 12.5 },
        { productId: 2, quantity: 5, unitPrice: 4 },
      ],
    });
    http.expectOne('/api/inventory/products').flush([{ ...COFFEE, price: 99 }, TEA]);
    await harness.fixture.whenStable();
    const page = harness.routeNativeElement as HTMLElement;

    expect(rowsOf(page)).toEqual(['SKU-001 Coffee 500g 3 12.50 37.50', 'SKU-002 Tea 100g 5 4.00 20.00']);
    expect(page.querySelector('.total')?.textContent).toContain('57.50');
  });
});
