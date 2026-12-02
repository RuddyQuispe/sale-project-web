import { Routes } from '@angular/router';

import { authGuard } from './core/auth/auth.guard';
import { Home } from './features/home/home';
import { Shell } from './layout/shell/shell';

export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./features/auth/login/login').then((m) => m.Login) },
  {
    path: 'forgot-password',
    loadComponent: () => import('./features/auth/forgot-password/forgot-password').then((m) => m.ForgotPassword),
  },
  {
    path: 'reset-password',
    loadComponent: () => import('./features/auth/reset-password/reset-password').then((m) => m.ResetPassword),
  },
  {
    path: '',
    component: Shell,
    canActivate: [authGuard],
    children: [
      { path: '', component: Home },
      {
        path: 'products',
        loadComponent: () =>
          import('./features/inventory/product-list/product-list').then((m) => m.ProductList),
      },
      {
        path: 'orders',
        loadComponent: () => import('./features/orders/order-list/order-list').then((m) => m.OrderList),
      },
      {
        path: 'orders/new',
        loadComponent: () => import('./features/orders/order-form/order-form').then((m) => m.OrderForm),
      },
      {
        path: 'orders/:id',
        loadComponent: () => import('./features/orders/order-detail/order-detail').then((m) => m.OrderDetail),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
