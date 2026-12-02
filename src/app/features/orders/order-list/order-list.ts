import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';

import { detailOf } from '../../../core/http/problem';
import { Order } from '../../../models/orders/order';
import { Orders } from '../orders';

@Component({
  selector: 'app-order-list',
  imports: [DatePipe, DecimalPipe, MatButtonModule, MatTableModule, RouterLink],
  templateUrl: './order-list.html',
  styleUrl: '../orders.scss',
})
export class OrderList {
  private readonly orders = inject(Orders);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly rows = signal<Order[]>([]);
  protected readonly columns = ['id', 'createdAt', 'items', 'total'];

  constructor() {
    this.orders.list().subscribe({
      next: (orders) => this.rows.set(orders),
      error: (error: HttpErrorResponse) => this.snackBar.open(detailOf(error), 'Close'),
    });
  }
}
