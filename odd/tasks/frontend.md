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
- [ ] T3 S3 inventory
- [ ] T4 S4 orders
- [ ] T5 S5 password recovery

## Log
- L1 (2026-12-01) "no, backend ya esta funcional hasta aqu creo, vayamos por frontend, con angular, es posible?"
- L2 (2026-12-01) "bien vayamos por f1: el proyecto sera: sale-project-web"; UI library: "material".
- L3 (2026-12-01) T1: scaffold with `ng new` (`--commit=false`) + `ng add @angular/material` (21.2.14, azure theme). RED: route test failing (no shell/home). GREEN: `Shell` (toolbar + outlet) with `Home` as child route, `provideHttpClient(withFetch())`, `proxy.conf.json` wired in `angular.json` serve options. `ng test` 1/1, `ng build` ok. Proxy: `ng serve` forwards `/api` to 8080 (ECONNREFUSED with the backend down); the 401-from-Spring check is pending until the backend runs. Empty `core/` and `models/` folders not created (git does not track empty folders; they come with F2).
- L4 (2026-12-01) T2 plan: access token in memory, refresh token only in the HttpOnly cookie; `Session` service (signals), functional interceptor (Bearer outside `/api/auth/*`, 401 → one shared refresh → one retry, refresh failure → clear + `/login`), guard with `returnUrl`, silent refresh in `provideAppInitializer` (reload keeps the session), Material login form (401 detail, 429 `Retry-After`), username + Logout in the toolbar. Concurrent 401s share one refresh because the backend revokes every session when a rotated token is reused. User: "procede".
- L5 (2026-12-01) T2 RED: specs did not compile (no `Session`, interceptor, guard, login). GREEN: `models/auth` (User, TokenResponse, LoginRequest), `core/auth` (Session, authInterceptor, authGuard), `features/auth/login`, shell with username + Logout, `/login` route outside the guarded shell, app initializer silent refresh. `ng test` 14/14, `ng build` ok. Mutation: without `shareReplay` the two "single refresh" tests fail. `returnUrl` accepts only in-app paths (`/x`, not `//host`). Not verified against the running backend (it was down).
