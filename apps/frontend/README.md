# Frontend

React (Vite) app of the shop: HeroUI v3, Tailwind CSS v4, React Router, TanStack Query, Zustand, i18next, openapi-fetch.

This file is the source of truth for how the frontend is built. Update it when a rule changes.

## Commands

Run from the repository root:

```
pnpm dev:web                                 # dev server on http://localhost:5173, proxies /api to API_URL
pnpm --filter @orders/frontend build         # type check and production build
pnpm --filter @orders/frontend api:types     # regenerate API types (see below)
pnpm lint                                    # ESLint for the whole repository
```

`@orders/shared` is consumed from its build output; `pnpm build` (or `pnpm --filter @orders/shared build`) must have run once.

## Environment

- Vite and the scripts read the `.env` file in the repository root (`envDir` in `vite.config.ts`), like the other apps.
- `API_URL` is required by the dev server and by `api:types`; `vite build` does not need it. In production the frontend is static files that call the relative `/api`; the web server or ingress routes it to the API.
- Only variables prefixed with `VITE_` reach the browser bundle. There are none yet; never give such a variable a secret.

## Folder structure

```
src/
  main.tsx
  app/                  app shell: providers, router
    layout/             header, tab bar and the layout route around every page
  pages/{page}/         one folder per route
    {page}-page.tsx
    use-{page}-page.ts
    components/         components used only by this page
  modules/{module}/     domain code shared by pages (products, customers, basket, orders, payments)
    {module}.api.ts     queries and mutations
    {module}.store.ts   client state (Zustand)
    components/         domain components used by two or more pages
    helpers/
  ui/                   UI kit: wrappers over HeroUI and own components; knows nothing about the domain
  common/
    api/                HTTP client, API errors, generated API types
    i18n/               i18next setup and locales
    routing/            route paths (`PATHS`)
    styles/             Tailwind entry, HeroUI styles, color schemes
    theme/              color scheme selection
    helpers/
```

- Imports go `pages → modules → ui, common`. `ui` and `common` never import from `modules` or `pages`; modules never import from pages.
- A component used by one page lives in that page's `components/`. Once a second page needs it, it moves to a module (domain component) or to `ui/` (no domain knowledge).
- Between top-level folders, import through the aliases from `package.json#imports`: `#app/*`, `#pages/*`, `#modules/*`, `#ui/*`, `#common/*`. Inside a folder, use `./`. Never use `../` across top-level folders.
- Always write the file extension in imports (`.ts`, `.tsx`); TypeScript does not resolve subpath imports without it.
- File names are kebab-case.

## Components and logic

- A `.tsx` file contains only markup. Logic goes into a hook next to it: `use-{page}-page.ts` for a page, `use-{component}.ts` for a component. Logic is state, queries and mutations, handlers, derived values and conditions beyond simple rendering.
- Translating with `t` from `useTranslation` is markup and may stay in `.tsx`.
- Pages are loaded lazily: register a page in `app/router.ts` with `lazy`, never with a static import.

## HeroUI

- Only `ui/` imports from `@heroui/react` (enforced by ESLint). Pages and modules use the components of `ui/`.
- HeroUI styles are not loaded as a whole (the full stylesheet is about 480 kB). When a component of `ui/` starts using a HeroUI component, add that component's stylesheet to `src/common/styles/heroui-components.css`:

  ```css
  @import '@heroui/styles/components/{component}.css' layer(components);
  ```

  Some HeroUI components are built from others (for example a field uses `label`, `description` and `field-error`): add their stylesheets too. Shared components go first, in the order of `node_modules/@heroui/styles/dist/components/index.css`.

- A missing stylesheet does not fail the build: the component renders unstyled. Check a new component in the browser.

## Styles and theme

- All styles are Tailwind classes. No CSS modules, no inline `style` except for values computed at runtime.
- Sizes are in rem: 1rem = 16px, spacing unit 0.25rem (`p-4` = 1rem). Use the Tailwind scale; add a token in `common/styles/app.css` for a value that repeats and is not on the scale.
- Colors are semantic tokens, never named after a hue: `background`, `foreground`, `muted`, `surface`, `surface-secondary`, `surface-tertiary`, `accent`, `border`, `focus`, `danger`, `warning`, `success` (each with `-soft` and `-foreground`), plus our own `heading`, `highlight`, `media-overlay`, `info`, `disabled`, `tile-1` … `tile-4`.
- HeroUI theme variables are reused; our own tokens are declared in `common/styles/app.css` (`@theme inline`) and get their values from the color scheme.
- A color scheme is a file in `common/styles/themes/{name}.css` with a `[data-theme="{name}"]` block that sets every variable, plus an entry in `common/theme/themes.ts`. The selected scheme is stored by `common/theme/theme.store.ts` and applied to `<html data-theme>`. Only `light` exists.
- Fonts are system fonts: `font-sans` (Arial) and `font-serif` (Georgia). Text sizes beyond the Tailwind scale: `text-eyebrow`, `text-section`, `text-section-accent`, `text-hero`, `text-hero-mobile`, `text-hero-accent`, `text-hero-accent-mobile`.

## Responsive layout

- Mobile first: classes without a prefix are for phones; `md:` (48rem) changes grids and spacing, `lg:` (64rem) switches to the desktop layout. Mockups are 390 px and 1440 px wide; check both.
- Every page renders inside `AppLayout` (`app/layout/`), which owns `<main>`. A page does not render `<main>` itself.
- Desktop (`lg` and up): header with the shop name, Shop and Orders links, account button and Basket. Mobile: header with the shop name and account button, plus a tab bar at the bottom with Shop, Basket and Orders. No burger menu.
- Page content goes inside `page-container` (max width `max-w-page`, 85rem, with side padding). A full-bleed section, such as a banner on mobile, leaves it out.
- Heights of fixed bars are tokens: `h-header`, `h-header-desktop`, `h-tab-bar`. The layout reserves space under the tab bar with `pb-tab-bar`, including the iPhone safe area (`viewport-fit=cover` in `index.html`); `pb-safe` adds only the safe area.
- Responsive behaviour is CSS only (breakpoint prefixes). Do not read the window size in JavaScript unless the component tree itself must differ.
- Active navigation links are styled through `aria-[current=page]:`, which `NavLink` sets.
- Route paths come from `PATHS` in `common/routing/paths.ts`; never write a path as a string literal.

## Icons

- Icons are our own SVG components in `ui/icons/icons.tsx`, drawn on the `Icon` base (`ui/icons/icon.tsx`): 24×24 view box, `currentColor` stroke 1.5, round caps and joins, `size-5` by default, hidden from assistive technology. A button with only an icon needs `aria-label`.
- Add a new icon to `icons.tsx` in the same style. Do not copy icons from third-party sets: their licences need attribution.

## Texts

- Every text shown to the user comes from i18next: `src/common/i18n/locales/{language}/{namespace}.json`. Only `en` exists.
- Namespaces: `common`, `errors` (one message per API `ErrorCode`; the type check fails if a code is missing), `payment-providers` (button labels per provider id).
- Keys are typed: a missing key fails the type check.

## API

- `src/common/api/http-client.ts` is a typed `openapi-fetch` client. It adds the `X-Customer-Email` header from the source set with `setCustomerEmailSource`, and throws `ApiError` (HTTP status and `ErrorCode`) for every error response.
- Queries and mutations are written in the `{module}.api.ts` files of modules, with TanStack Query. Requests are not retried on 4xx.
- API types are generated from the backend's OpenAPI document into `src/common/api/schema.ts`, which is committed. After a backend API change, start the API with `API_DEV_ENDPOINTS_ENABLED=true` (so that dev endpoints are included), run `pnpm --filter @orders/frontend api:types` (it reads the OpenAPI document from `API_URL`) and commit the result. Never edit `schema.ts` by hand.
