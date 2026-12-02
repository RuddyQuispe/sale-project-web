import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { rowsOf } from '../../../../testing/dom';
import { OrderList } from './order-list';

describe('OrderList', () => {
  it('lists the orders with their date, number of products and total', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    const fixture = TestBed.createComponent(OrderList);
    TestBed.inject(HttpTestingController).expectOne('/api/orders').flush([
      {
        id: 9,
        createdAt: '2026-12-01T10:30:00',
        total: 57.5,
        details: [
          { productId: 1, quantity: 3, unitPrice: 12.5 },
          { productId: 2, quantity: 5, unitPrice: 4 },
        ],
      },
    ]);
    await fixture.whenStable();

    expect(rowsOf(fixture.nativeElement)).toEqual(['9 2026-12-01 10:30 2 57.50']);
  });
});
