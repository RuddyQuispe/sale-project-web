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
- [ ] T2 S2 session
- [ ] T3 S3 inventory
- [ ] T4 S4 orders
- [ ] T5 S5 password recovery

## Log
- L1 (2026-12-01) "no, backend ya esta funcional hasta aqu creo, vayamos por frontend, con angular, es posible?"
- L2 (2026-12-01) "bien vayamos por f1: el proyecto sera: sale-project-web"; UI library: "material".
- L3 (2026-12-01) T1: scaffold with `ng new` (`--commit=false`) + `ng add @angular/material` (21.2.14, azure theme). RED: route test failing (no shell/home). GREEN: `Shell` (toolbar + outlet) with `Home` as child route, `provideHttpClient(withFetch())`, `proxy.conf.json` wired in `angular.json` serve options. `ng test` 1/1, `ng build` ok. Proxy: `ng serve` forwards `/api` to 8080 (ECONNREFUSED with the backend down); the 401-from-Spring check is pending until the backend runs. Empty `core/` and `models/` folders not created (git does not track empty folders; they come with F2).
