# Projeto coca — Guidelines

## Components

The design system exports these components — import them from `@ws-workspace-01m9nsj842fh3v99fagp137n7r/ed5b4148-7c30-4403-8283-3df03f3f4698` and compose them before building anything from scratch:

`CatalogBanner`, `ComodatoDownload`, `ComodatoManager`, `CustomerArea`, `HomeImageManager`, `HomePhotoCarousel`, `LeadsMonitor`, `ProductCard`, `ProductsManager`, `RegistrationLogin`, `StoreAccessGate`, `StoreCodesManager`, `StoreOrdersManager`, `StorePaymentsManager`

Per-component details (import stanzas, props, variants, examples) live in `.lovable/rules/libraries/{slug}/components.md` — on disk, not auto-loaded. Read that file or the component source when the name alone isn't enough.

## Theme Files

The design system's theme is delivered through the following files. The author's original source files carry the full wiring the design system needs — variable declarations, framework-specific directives, provider objects, etc. — and are the canonical import target.

- `@ws-workspace-01m9nsj842fh3v99fagp137n7r/ed5b4148-7c30-4403-8283-3df03f3f4698/styles.css` (source — preferred import)
- `@ws-workspace-01m9nsj842fh3v99fagp137n7r/ed5b4148-7c30-4403-8283-3df03f3f4698/dist/tokens.css` (auto-generated flat list of CSS custom properties — a raw-values fallback only; does NOT carry framework-specific wiring that the source files above provide)

