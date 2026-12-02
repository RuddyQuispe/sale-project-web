import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

import { detailOf } from '../../../core/http/problem';
import { Product } from '../../../models/inventory/product';
import { Order } from '../../../models/orders/order';
import { Products } from '../../inventory/products';
import { Orders } from '../orders';

@Component({
  selector: 'app-order-detail',
  imports: [DatePipe, DecimalPipe, MatButtonModule, MatTableModule, RouterLink],
  templateUrl: './order-detail.html',
  styleUrl: '../orders.scss',
})
export class OrderDetail {
  private readonly snackBar = inject(MatSnackBar);

  protected readonly order = signal<Order | null>(null);
  private readonly productsById = signal(new Map<number, Product>());
  protected readonly columns = ['sku', 'name', 'quantity', 'unitPrice', 'subtotal'];

  /** The order API only knows product ids; names come from the inventory. */
  protected readonly lines = computed(() =>
    (this.order()?.details ?? []).map((detail) => ({
      ...detail,
      product: this.productsById().get(detail.productId),
      subtotal: detail.unitPrice * detail.quantity,
    })),
  );

  constructor() {
    const id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));
    forkJoin([inject(Orders).find(id), inject(Products).list()]).subscribe({
      next: ([order, products]) => {
        this.productsById.set(new Map(products.map((product) => [product.id, product])));
        this.order.set(order);
      },
      error: (error: HttpErrorResponse) => this.snackBar.open(detailOf(error), 'Close'),
    });
  }
}
