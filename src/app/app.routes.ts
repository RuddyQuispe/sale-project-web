import { Routes } from '@angular/router';

import { authGuard } from './core/auth/auth.guard';
import { Login } from './features/auth/login/login';
import { Home } from './features/home/home';
import { Shell } from './layout/shell/shell';

export const routes: Routes = [
  { path: 'login', component: Login },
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
    ],
  },
  { path: '**', redirectTo: '' },
];
