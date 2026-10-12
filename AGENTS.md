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
- Resolve seeded catalog photos through CDN asset pointers in the shared product module; stable asset keys keep catalog data independent of delivery URLs.
- Store uploaded product image paths, not long-lived signed URLs; generate temporary read URLs under product-aware storage policies.
- Store manual checkout settings as one public allowlisted site_settings entry with admin-only writes; never infer payment confirmation or process money from these settings.
- Store the chosen homepage image in an allowlisted site_settings entry and resolve uploaded paths with temporary URLs through a shared helper; only the selected upload is publicly readable.
- Issue homepage photo URLs through a public edge function that derives the selected path server-side and accepts no caller-selected file; keep direct storage reads admin-only to prevent arbitrary signing or listing.
- Centralize advertising consent and tag loading in a shared module, with versioned browser choice history and cross-tab withdrawal; report conversion only at the store WhatsApp handoff because manual payment is not confirmation.
