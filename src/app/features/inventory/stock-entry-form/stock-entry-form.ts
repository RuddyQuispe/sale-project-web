import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';

import { detailOf } from '../../../core/http/problem';
import { Product } from '../../../models/inventory/product';
import { Products } from '../products';

@Component({
  selector: 'app-stock-entry-form',
  imports: [ReactiveFormsModule, MatButtonModule, MatDialogModule, MatFormFieldModule, MatInputModule],
  templateUrl: './stock-entry-form.html',
})
export class StockEntryForm {
  private readonly products = inject(Products);
  private readonly dialog = inject<MatDialogRef<StockEntryForm, Product>>(MatDialogRef);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly product = inject<Product>(MAT_DIALOG_DATA);
  protected readonly form = inject(FormBuilder).group({
    quantity: [
      null as number | null,
      [Validators.required, Validators.pattern(/^\d+$/), Validators.min(1), Validators.max(1_000_000)],
    ],
  });
  protected readonly sending = signal(false);

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.sending.set(true);
    this.products.addStock(this.product.id, { quantity: this.form.getRawValue().quantity! }).subscribe({
      next: (product) => this.dialog.close(product),
      error: (error: HttpErrorResponse) => {
        this.sending.set(false);
        this.snackBar.open(detailOf(error), 'Close');
      },
    });
  }
}
