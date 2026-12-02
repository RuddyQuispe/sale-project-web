import { DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';

import { detailOf } from '../../../core/http/problem';
import { Product } from '../../../models/inventory/product';
import { ProductForm } from '../product-form/product-form';
import { Products } from '../products';
import { StockEntryForm } from '../stock-entry-form/stock-entry-form';

@Component({
  selector: 'app-product-list',
  imports: [DecimalPipe, MatButtonModule, MatTableModule],
  templateUrl: './product-list.html',
  styleUrl: './product-list.scss',
})
export class ProductList {
  private readonly products = inject(Products);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly rows = signal<Product[]>([]);
  protected readonly columns = ['sku', 'name', 'price', 'stock', 'actions'];

  constructor() {
    this.products.list().subscribe({
      next: (products) => this.rows.set(products),
      error: (error: HttpErrorResponse) => this.snackBar.open(detailOf(error), 'Close'),
    });
  }

  protected newProduct(): void {
    this.dialog
      .open<ProductForm, void, Product>(ProductForm)
      .afterClosed()
      .subscribe((product) => {
        if (product !== undefined) {
          this.rows.update((rows) => [...rows, product]);
        }
      });
  }

  protected addStock(product: Product): void {
    this.dialog
      .open<StockEntryForm, Product, Product>(StockEntryForm, { data: product })
      .afterClosed()
      .subscribe((updated) => {
        if (updated !== undefined) {
          this.rows.update((rows) => rows.map((row) => (row.id === updated.id ? updated : row)));
        }
      });
  }
}
