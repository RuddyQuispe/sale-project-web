# Angular frontend
Repo: `sale-project-web` (sibling of `sale-project-api`) · Delivery: ask-on-risk · Runner: `ng test` (Vitest), `ng build`
Rules: no commit without user confirmation; English artifacts; Angular Material.

## Specs
- S1 F1 Base: Angular 21 project (standalone, strict, zoneless, routing, SCSS, no SSR, Vitest), Angular Material, dev proxy `/api` → `http://localhost:8080`, `provideHttpClient(withFetch())` with relative URLs, shell layout (toolbar + `<router-outlet>`) and an empty home page.
- S2 F2 Session: login, access token in memory, Bearer interceptor, silent refresh on 401, route guard, logout.
- S3 F3 Inventory: list and register products, add stock.
- S4 F4 Orders: build an order with n products, total, list orders, show stock errors (409).
- S5 F5 Password recovery: request link, open it, scan authenticator QR, change password, show recovery codes once.

## Tasks
- [x] T1 S1 base project — inline (Risk: none)
- [ ] T2 S2 session — inline (Risk: item 2, security), branch `feat/session`
- [ ] T3 S3 inventory — inline (Risk: none), branch `feat/inventory` (from `feat/session`)
- [ ] T4 S4 orders — inline (Risk: none), branch `feat/orders` (from `feat/inventory`)
- [ ] T5 S5 password recovery

## Log
- L1 (2026-12-01) "no, backend ya esta funcional hasta aqu creo, vayamos por frontend, con angular, es posible?"
- L2 (2026-12-01) "bien vayamos por f1: el proyecto sera: sale-project-web"; UI library: "material".
- L3 (2026-12-01) T1: scaffold with `ng new` (`--commit=false`) + `ng add @angular/material` (21.2.14, azure theme). RED: route test failing (no shell/home). GREEN: `Shell` (toolbar + outlet) with `Home` as child route, `provideHttpClient(withFetch())`, `proxy.conf.json` wired in `angular.json` serve options. `ng test` 1/1, `ng build` ok. Proxy: `ng serve` forwards `/api` to 8080 (ECONNREFUSED with the backend down); the 401-from-Spring check is pending until the backend runs. Empty `core/` and `models/` folders not created (git does not track empty folders; they come with F2).
- L4 (2026-12-01) T2 plan: access token in memory, refresh token only in the HttpOnly cookie; `Session` service (signals), functional interceptor (Bearer outside `/api/auth/*`, 401 → one shared refresh → one retry, refresh failure → clear + `/login`), guard with `returnUrl`, silent refresh in `provideAppInitializer` (reload keeps the session), Material login form (401 detail, 429 `Retry-After`), username + Logout in the toolbar. Concurrent 401s share one refresh because the backend revokes every session when a rotated token is reused. User: "procede".
- L5 (2026-12-01) T2 RED: specs did not compile (no `Session`, interceptor, guard, login). GREEN: `models/auth` (User, TokenResponse, LoginRequest), `core/auth` (Session, authInterceptor, authGuard), `features/auth/login`, shell with username + Logout, `/login` route outside the guarded shell, app initializer silent refresh. `ng test` 14/14, `ng build` ok. Mutation: without `shareReplay` the two "single refresh" tests fail. `returnUrl` accepts only in-app paths (`/x`, not `//host`). Not verified against the running backend (it was down).
- L6 (2026-12-02) T2 delivered as PR #1 (`feat/session` → `main`, 546 lines, size:exception). User: "procede con F3". T3 plan: `/products` page with mat-table, New product dialog (validations as the API: required, SKU ≤50, name ≤150, price >0 with ≤2 decimals), Add stock dialog (1..1,000,000), row updated from the API answer, 409 `INVENTORY_DUPLICATE_SKU` on the SKU field, other errors in a snackbar, price with 2 decimals and no currency. User: "procede".
- L7 (2026-12-02) T3 RED: product-list spec did not compile. GREEN: `models/inventory`, `Products` service, `ProductList` (mat-table, empty row), `ProductForm` and `StockEntryForm` dialogs, `core/http/problem.ts` (`detailOf`), Products link, `/products` lazy-loaded (`loadComponent`) so the initial bundle stays under the 500 kB budget (625 → 486 kB). Test needs `MATERIAL_ANIMATIONS` disabled: `afterClosed` emits after the closing animation. `ng test` 20/20, `ng build` ok without warnings. Mutation: without `Validators.min(0.01)` the "invalid product" test fails.
- L8 (2026-12-02) T3 committed `4dac1b8`. User: "si f4". T4 plan: `/orders` list (number, date, items, total), `/orders/new` (product select with stock, quantity, add line, products already added disabled, 1..50 lines, estimated total, Confirm → detail), `/orders/:id` (charged unit prices, server total), product names joined from `GET /api/inventory/products`, 409 `INVENTORY_INSUFFICIENT_STOCK` → "Not enough stock for <name>" + products reloaded, other errors in a snackbar, lazy routes, Orders link. Observation (backend, not changed): `createdAt` uses `LocalDateTime.now()` (server zone, no offset). User: "procede".
- L9 (2026-12-02) T4 RED: order specs did not compile. GREEN: `models/orders`, `Orders` service, `OrderList`, `OrderForm`, `OrderDetail` (names joined from the inventory with `forkJoin`), lazy `/orders`, `/orders/new`, `/orders/:id`, Orders link; shared test helpers `src/testing/dom.ts` and `src/testing/inventory.ts` (product-list spec now uses them). The 409 message takes the product id from the end of the API `detail`. Bundle: the new lazy chunks pushed the initial bundle to 516 kB; `/login` is now lazy too → 399 kB, no warnings. `ng test` 27/27, `ng build` ok. Mutation: without `[disabled]="inOrder(...)"` the "already in the order" test fails.
