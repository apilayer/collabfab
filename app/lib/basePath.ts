/**
 * The sub-path this app is served from, e.g. "/devtools/global-rates".
 *
 * Read from NEXT_PUBLIC_BASE_PATH rather than hardcoded, so `npm run dev` serves at the root and the deploy
 * location changes without a code edit. Next wants "" for the root and rejects a trailing slash, so both the
 * unset case and a stray "/" normalise to "".
 *
 * Next applies basePath to routing and next/link only. Plain fetch() calls, <img src> and <a href> are not
 * rewritten, so prefix those with BASE_PATH yourself.
 *
 * Must be set at build time: Next inlines it into the client bundle, so changing it needs a rebuild.
 */
export const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH ?? "/").replace(/\/+$/, "");
