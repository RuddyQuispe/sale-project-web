import { Routes } from '@angular/router';

import { Home } from './features/home/home';
import { Shell } from './layout/shell/shell';

export const routes: Routes = [
  {
    path: '',
    component: Shell,
    children: [{ path: '', component: Home }],
  },
];
