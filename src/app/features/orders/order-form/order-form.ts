import { DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { Router, RouterLink } from '@angular/router';

import { detailOf } from '../../../core/http/problem';
import { Product } from '../../../models/inventory/product';
import { Products } from '../../inventory/products';
import { Orders } from '../orders';

/** Same limit as the API. */
const MAX_LINES = 50;

interface Line {
  product: Product;
  quantity: number;
}

@Component({
  selector: 'app-order-form',
  imports: [
    DecimalPipe,
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    MatTableModule,
    RouterLink,
  ],
  templateUrl: './order-form.html',
  styleUrl: './order-form.scss',
})
export class OrderForm {
  private readonly products = inject(Products);
  private readonly orders = inject(Orders);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly catalog = signal<Product[]>([]);
  protected readonly lines = signal<Line[]>([]);
  protected readonly sending = signal(false);
  protected readonly columns = ['sku', 'name', 'price', 'quantity', 'subtotal', 'remove'];
  protected readonly full = computed(() => this.lines().length >= MAX_LINES);
  /** Estimate with the current prices; the order keeps the prices of the moment it is placed. */
  protected readonly total = computed(() =>
    this.lines().reduce((sum, line) => sum + line.product.price * line.quantity, 0),
  );

  protected readonly form = inject(FormBuilder).group({
    productId: [null as number | null, Validators.required],
    quantity: [
      null as number | null,
      [Validators.required, Validators.pattern(/^\d+$/), Validators.min(1), Validators.max(1_000_000)],
    ],
  });

  constructor() {
    this.loadCatalog();
  }

  protected inOrder(productId: number): boolean {
    return this.lines().some((line) => line.product.id === productId);
  }

  protected addLine(): void {
    if (this.form.invalid || this.full()) {
      this.form.markAllAsTouched();
      return;
    }
    const { productId, quantity } = this.form.getRawValue();
    const product = this.catalog().find((item) => item.id === productId)!;
    this.lines.update((lines) => [...lines, { product, quantity: quantity! }]);
    this.form.reset();
  }

  protected removeLine(productId: number): void {
    this.lines.update((lines) => lines.filter((line) => line.product.id !== productId));
  }

  protected confirm(): void {
    this.sending.set(true);
    const items = this.lines().map((line) => ({ productId: line.product.id, quantity: line.quantity }));
    this.orders.create({ items }).subscribe({
      next: (order) => void this.router.navigate(['/orders', order.id]),
      error: (error: HttpErrorResponse) => {
        this.sending.set(false);
        this.snackBar.open(this.messageFor(error), 'Close');
        if (error.error?.code === 'INVENTORY_INSUFFICIENT_STOCK') {
          this.loadCatalog();
        }
      },
    });
  }

  private loadCatalog(): void {
    this.products.list().subscribe({
      next: (products) => this.catalog.set(products),
      error: (error: HttpErrorResponse) => this.snackBar.open(detailOf(error), 'Close'),
    });
  }

  /** The API names the product by id only, so the name is looked up in the lines of this order. */
  private messageFor(error: HttpErrorResponse): string {
    if (error.error?.code !== 'INVENTORY_INSUFFICIENT_STOCK') {
      return detailOf(error);
    }
    const productId = Number(/(\d+)$/.exec(error.error.detail ?? '')?.[1]);
    const line = this.lines().find((item) => item.product.id === productId);
    return line === undefined ? detailOf(error) : `Not enough stock for ${line.product.name}`;
  }
}
