import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { CreateProductRequest } from '../../models/inventory/create-product-request';
import { Product } from '../../models/inventory/product';
import { StockEntryRequest } from '../../models/inventory/stock-entry-request';

@Injectable({ providedIn: 'root' })
export class Products {
  private readonly http = inject(HttpClient);

  list(): Observable<Product[]> {
    return this.http.get<Product[]>('/api/inventory/products');
  }

  create(request: CreateProductRequest): Observable<Product> {
    return this.http.post<Product>('/api/inventory/products', request);
  }

  addStock(productId: number, request: StockEntryRequest): Observable<Product> {
    return this.http.post<Product>(`/api/inventory/products/${productId}/stock-entries`, request);
  }
}
