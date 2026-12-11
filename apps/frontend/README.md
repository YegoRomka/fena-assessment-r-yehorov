# Frontend

React (Vite) app of the shop: HeroUI v3, Tailwind CSS v4, React Router, TanStack Query, Zustand, i18next, openapi-fetch.

This file is the source of truth for how the frontend is built. Update it when a rule changes.

## Commands

Run from the repository root:

```
pnpm dev:frontend                            # dev server on http://localhost:5173, proxies /api to API_URL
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
    layout/             the layout route around every page
      components/       header, tab bar and their parts
    routing/            route guards (`CustomerRoute`: guests go to the shop)
  pages/{page}/         one folder per route
    {page}-page.tsx
    use-{page}-page.ts
    use-{page}-page.data.ts   queries and mutations of the page (`use…Data` hooks)
    use-{page}-page.styles.ts
    {page}.types.ts     view models and props shapes built by the page hook
    {page}.constants.ts
    helpers/            pure functions of the page, one per file (mapping API data to view models, parsing URL params)
    components/         components used only by this page
      {component}/
        {component}.tsx
        use-{component}.styles.ts
  modules/{module}/     domain code shared by pages (products, customers, basket, orders, payments)
    {module}.api.ts     raw API methods of the module and its query keys (`{module}QueryKeys`)
    {module}.store.ts   client state (Zustand)
    components/         domain components used by two or more pages, one folder each
    helpers/
  ui/                   UI kit: wrappers over HeroUI and own components; knows nothing about the domain
  common/
    api/                HTTP client, API errors, generated API types
    i18n/               i18next setup and locales
    routing/            route paths (`PATHS`), routing constants
    styles/             Tailwind entry, HeroUI styles, color schemes
    theme/              color scheme selection
    hooks/              generic React hooks (`useDebouncedValue`)
    helpers/
    constants/          values shared across the app (`MS_PER_SECOND`, `MS_PER_MINUTE`)
```

- Imports go `pages → modules → ui, common`. `ui` and `common` never import from `modules` or `pages`; modules never import from pages.
- A component used by one page lives in that page's `components/`. Once a second page needs it, it moves to a module (domain component) or to `ui/` (no domain knowledge).
- Between top-level folders, import through the aliases from `package.json#imports`: `#app/*`, `#pages/*`, `#modules/*`, `#ui/*`, `#common/*`. Inside a folder, use `./`. Never use `../` across top-level folders.
- Always write the file extension in imports (`.ts`, `.tsx`); TypeScript does not resolve subpath imports without it.
- File names are kebab-case.

## Components and logic

- A `.tsx` file contains only markup. Logic is state, queries and mutations, handlers, derived values and conditions beyond simple rendering.
- The logic of a page lives in one hook, `use-{page}-page.ts`. It builds everything the page shows and passes data and handlers down to the components as props. Do not spread the page's business logic over component hooks.
- A component gets its own hook (`use-{component}.ts`) only when it cannot do without one: a self-contained component used outside a page (for example the region select in the header) or a `ui/` wrapper that adapts HeroUI's API. Pure functions (mapping, filters, sorting) go to `helpers/` of the page, or of the module when several pages use them; the page hook keeps only hooks, state and handlers.
- Every component has its own folder: `components/{component}/` with `{component}.tsx`, `use-{component}.styles.ts` and, if needed, `use-{component}.ts`. A component used only by one `ui/` component may stay in that component's folder (for example `ui/select/select-item.tsx`).
- Keep JSX shallow: at most 3 levels of nested elements in a component, 5 in an exceptional case. Extract a part into its own component when it gets deeper.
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
- Classes live in a styles file next to the component, named like a hook: `use-{page}-page.styles.ts` for a page, `use-{component}.styles.ts` for a component. A `.tsx` file has no class strings.
- A styles file exports `useStyles`, a `tv` recipe (tailwind-variants): `slots` name the parts of the component, `variants` change classes by parameters. Import `tv` from `#common/styles/tv.ts`, never from `tailwind-variants` directly.

  ```ts
  export const useStyles = tv({
    slots: { root: 'grid grid-cols-2 gap-3', item: 'flex' },
    variants: { isFetching: { true: { root: 'opacity-70' } } },
  });
  ```

  The component calls `const styles = useStyles({ isFetching })` and passes `className={styles.root()}`. A `className` from props is merged with `styles.root({ class: className })`.

- `#common/styles/tv.ts` teaches the class merger our own tokens (text sizes, radius, spacing, container). Add a new token there too: otherwise the merger takes, for example, `text-hero` for a color and drops it next to `text-heading`.
- Sizes are in rem: 1rem = 16px, spacing unit 0.25rem (`p-4` = 1rem). Use the Tailwind scale; add a token in `common/styles/app.css` for a value that repeats and is not on the scale.
- Colors are semantic tokens, never named after a hue: `background`, `foreground`, `muted`, `surface`, `surface-secondary`, `surface-tertiary`, `accent`, `border`, `focus`, `danger`, `warning`, `success` (each with `-soft` and `-foreground`), plus our own `heading`, `highlight`, `media-overlay`, `info`, `disabled`, `tile-1` … `tile-4`.
- HeroUI theme variables are reused; our own tokens are declared in `common/styles/app.css` (`@theme inline`) and get their values from the color scheme.
- A color scheme is a file in `common/styles/themes/{name}.css` with a `[data-theme="{name}"]` block that sets every variable, plus an entry in `common/theme/themes.ts`. The selected scheme is stored by `common/theme/theme.store.ts` and applied to `<html data-theme>`. Only `light` exists.
- Fonts are system fonts: `font-sans` (Arial) and `font-serif` (Georgia). Text sizes beyond the Tailwind scale: `text-eyebrow`, `text-section`, `text-section-accent`, `text-hero`, `text-hero-mobile`, `text-hero-accent`, `text-hero-accent-mobile`.

## Buttons and actions

One placement of actions across the app:

- A message, prompt, empty or error state is a `MessagePanel` (`ui/message-panel`): title, text, then the action below the text, aligned to the start. Do not build a separate panel with its own layout; do not center or right-align its action.
- In a side column (basket and order summaries) and in a form, actions are full width and stacked, the main one first.
- A confirmation dialog (`ui/confirm-dialog`) keeps the HeroUI footer: cancel, then the confirming action, aligned to the end.
- The main action is `primary`. Other actions of a summary are `outline` on the surface background (`bg-surface`), so they stay visible on a grey panel; hover and press tint the background the same way, like the primary button does: `surface-tertiary`, darker than the panel, for a neutral one; cancel order is a filled `danger` button of the same size as the pay buttons; refund is `outline` in the danger color and tints to `danger-soft` on hover and press. Both ask for confirmation. All actions of a summary have the same size (`lg`). Secondary actions, the order statement and cancel order, go below a divider.
- A link that leads somewhere as the main action of a panel looks like a primary button (`buttonVariants({ variant: 'primary' })`), with the default size; a retry or reset is `secondary`.

## Responsive layout

- The minimum supported width is 440 px (`min-w-viewport-min` on `body`). On a narrower screen a script in `index.html` sets the viewport to 440 px, so the phone scales the page down instead of scrolling it sideways. Layouts must not break at 440 px.
- Mobile first: classes without a prefix are for phones; `md:` (48rem) changes grids and spacing, `lg:` (64rem) switches to the desktop layout. Mockups are 390 px and 1440 px wide; check both.
- Every page renders inside `AppLayout` (`app/layout/`), which owns `<main>`. A page does not render `<main>` itself.
- Desktop (`lg` and up): header with the shop name, Shop and Orders links, country and currency selects, Basket and the account button at the right edge. Mobile: header with the shop name, country and currency selects and the account button, plus a tab bar at the bottom with Shop, Basket and Orders. No burger menu.
- Page content goes inside `page-container` (max width `max-w-page`, 85rem, with side padding). A full-bleed section, such as a banner on mobile, leaves it out.
- Heights of fixed bars are tokens: `h-header`, `h-header-desktop`, `h-tab-bar`. The layout reserves space under the tab bar with `pb-tab-bar`, including the iPhone safe area (`viewport-fit=cover` in `index.html`); `pb-safe` adds only the safe area.
- Responsive behaviour is CSS only (breakpoint prefixes). Do not read the window size in JavaScript unless the component tree itself must differ.
- Active navigation links are styled through `aria-[current=page]:`, which `NavLink` sets.
- Route paths come from `PATHS` in `common/routing/paths.ts`; never write a path as a string literal.

## Images

- Static images live in `public/images/` and are referenced by absolute path (`/images/...`). The API has no product images: every product shows `PRODUCT_IMAGE_PLACEHOLDER_URL` (`modules/products/products.constants.ts`).
- Decorative images have empty `alt`; images below the fold use `loading="lazy"`.

## Icons

- Icons are our own SVG components in `ui/icons/icons.tsx`, drawn on the `Icon` base (`ui/icons/icon.tsx`): 24×24 view box, `currentColor` stroke 1.5, round caps and joins, `size-5` by default, hidden from assistive technology. A button with only an icon needs `aria-label`.
- Add a new icon to `icons.tsx` in the same style. Do not copy icons from third-party sets: their licences need attribution.

## Texts

- Every text shown to the user comes from i18next: `src/common/i18n/locales/{language}/{namespace}.json`. Only `en` exists.
- Namespaces: `common`, `errors` (one message per API `ErrorCode`; the type check fails if a code is missing), `payment-providers` (`pay`: button labels, `name`: provider names, per provider id; an unknown provider is shown by its id).
- Keys are typed: a missing key fails the type check.
- Money is formatted with `formatMoney` (`common/helpers/format-money.ts`) from minor units; never format amounts by hand.

## API

- `src/common/api/http-client.ts` is a typed `openapi-fetch` client. It adds the `X-Customer-Email` header from the source set with `setCustomerEmailSource`, and throws `ApiError` (HTTP status and `ErrorCode`) for every error response.
- Two layers, so that one backend method can be used in several places with different queries:
  - `{module}.api.ts`: the raw backend methods, one exported function each, named after the operation (`getProductList`). A method takes the request parameters and returns the response body (`requireData`); no React, no TanStack Query. The same file holds the query key factory `{module}QueryKeys`: keys built from a common root, so that a group can be invalidated at once.
  - `use-{page}-page.data.ts`: `use…Data` hooks of a page (for example `useProductListData`). They call `useQuery` or `useMutation` with a key from `{module}QueryKeys` and an API method, and add what the page needs: parameters from stores, `placeholderData`, `select`, invalidation. The page hook uses them; components never do.
- Requests are not retried on 4xx.
- API types are generated from the backend's OpenAPI document into `src/common/api/schema.ts`, which is committed. After a backend API change, start the API with `API_DEV_ENDPOINTS_ENABLED=true` (so that dev endpoints are included), run `pnpm --filter @orders/frontend api:types` (it reads the OpenAPI document from `API_URL`) and commit the result. Never edit `schema.ts` by hand.
