<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep product data and image resolution in a shared products module so the storefront and admin use the same catalog.
- Attach registration facade photos through a server-generated draft capability and a validating public edge function; store only paths in leads and authorize private reads through the existing lead RLS so admin and tenant share one secure flow.
- Resolve seeded catalog photos through CDN asset pointers in the shared product module; stable asset keys keep catalog data independent of delivery URLs.
- Store uploaded product image paths, not long-lived signed URLs; generate temporary read URLs under product-aware storage policies.
- Store manual checkout settings as one public allowlisted site_settings entry with admin-only writes; never infer payment confirmation or process money from these settings.
- Mount manual payment settings in a dedicated admin navigation view, separate from catalog editing, so payment details are directly accessible.
- Store homepage photos in the existing allowlisted home_image setting as a JSON array, accepting legacy single values and an empty first value for the original photo; resolve temporary URLs through a shared helper to preserve existing selections.
- Issue homepage photo URLs through a public edge function that derives all selected paths server-side and accepts no caller-selected file; keep direct storage reads admin-only to prevent arbitrary signing or listing.
- Keep WhatsApp checkout independent of advertising integrations so removing tracking never interrupts order handoff.
- Keep catalog and homepage galleries in separate allowlisted settings, sharing the photo manager and server-selected signing helper so editing one gallery never changes the other.
- Generate store customer codes only through admin-authorized server functions; validate opaque expiring access sessions server-side before showing the store and handing off orders. Catalog data remains public, while codes and session records are private.
- Scope the homepage reference design under `home-premium`; keep the admin-selected photos in the hero and use real header, registration, catalog, customer-area and WhatsApp links instead of a static reference image.
- Scope the customer reference design under `merchant-reference` and keep existing customer loaders, order cards and validation controls so presentation changes do not alter purchase rules.
- Keep the Comodato APK in the private `apks/comodato/` namespace and an independent admin-only setting; a session-validating edge function signs only the configured file so existing app downloads remain unchanged.
- Open the supplied benefits artwork in an accessible dismissible catalog dialog, using its CDN pointer unchanged; keep promotional content separate from customer entitlement and purchase rules.
- Approve registrations through an admin-authorized idempotent RPC; expose progress only through the draft capability, and redirect approved customers to the existing code gate without bypassing comodato or purchase rules.

- Keep CPF/password tracking credentials in a separate RLS-locked table, hash passwords server-side, and issue only the existing registration capability after verification; this preserves admin authentication and store approval rules.
