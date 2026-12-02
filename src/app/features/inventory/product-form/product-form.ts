import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';

import { detailOf } from '../../../core/http/problem';
import { Product } from '../../../models/inventory/product';
import { Products } from '../products';

/** Same limits as the API: up to 10 integer digits and 2 decimals. */
const PRICE = /^\d{1,10}(\.\d{1,2})?$/;

@Component({
  selector: 'app-product-form',
  imports: [ReactiveFormsModule, MatButtonModule, MatDialogModule, MatFormFieldModule, MatInputModule],
  templateUrl: './product-form.html',
})
export class ProductForm {
  private readonly products = inject(Products);
  private readonly dialog = inject<MatDialogRef<ProductForm, Product>>(MatDialogRef);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly form = inject(NonNullableFormBuilder).group({
    sku: ['', [Validators.required, Validators.maxLength(50)]],
    name: ['', [Validators.required, Validators.maxLength(150)]],
    price: ['', [Validators.required, Validators.pattern(PRICE), Validators.min(0.01)]],
  });
  protected readonly sending = signal(false);

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.sending.set(true);
    const { sku, name, price } = this.form.getRawValue();
    this.products.create({ sku, name, price: Number(price) }).subscribe({
      next: (product) => this.dialog.close(product),
      error: (error: HttpErrorResponse) => {
        this.sending.set(false);
        if (error.error?.code === 'INVENTORY_DUPLICATE_SKU') {
          this.form.controls.sku.setErrors({ duplicate: true });
          this.form.controls.sku.markAsTouched();
        } else {
          this.snackBar.open(detailOf(error), 'Close');
        }
      },
    });
  }
}
