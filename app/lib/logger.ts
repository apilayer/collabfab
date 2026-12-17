export const DEVTOOL_NAME = "real-time-tracker";

export interface ApiLogEntry {
  devtool: string;
  action: string;
  url: string;
  status: number | null;
  error: string | null;
  timestamp: string;
}

const SENSITIVE_PARAMS = new Set([
  "access_key",
  "apikey",
  "api_key",
  "key",
  "token",
  "secret",
  "auth",
]);

/** Redacts secret query params while preserving full protocol, host, path, and safe params. */
export function sanitizeUrl(raw: string): string {
  try {
    const base =
      typeof window !== "undefined" && window.location?.origin
        ? window.location.origin
        : "http://localhost";
    const isRelative = !/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(raw);
    const parsed = new URL(raw, base);
    for (const param of [...parsed.searchParams.keys()]) {
      if (SENSITIVE_PARAMS.has(param.toLowerCase())) {
        parsed.searchParams.set(param, "***");
      }
    }
    if (isRelative && typeof window === "undefined") {
      return `${parsed.pathname}${parsed.search}`;
    }
    return parsed.toString();
  } catch {
    return raw.replace(
      /([?&](?:access_key|apikey|api_key|key|token|secret)=)[^&]*/gi,
      "$1***"
    );
  }
}

/** Resolves the full incoming URL behind proxies (x-forwarded-proto / x-forwarded-host + basePath + path). */
export function getFullRequestUrl(
  request: Request & {
    nextUrl?: { basePath?: string; pathname?: string; search?: string };
  }
): string {
  const proto =
    request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() ||
    (() => {
      try {
        return new URL(request.url).protocol.replace(/:$/, "");
      } catch {
        return "http";
      }
    })();
  const host =
    request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() ||
    request.headers.get("host") ||
    (() => {
      try {
        return new URL(request.url).host;
      } catch {
        return "localhost";
      }
    })();

  if (request.nextUrl?.pathname) {
    const bp = request.nextUrl.basePath ?? "";
    const fullPath = `${bp}${request.nextUrl.pathname}${request.nextUrl.search ?? ""}`;
    return sanitizeUrl(`${proto}://${host}${fullPath}`);
  }
  try {
    const u = new URL(request.url);
    return sanitizeUrl(`${proto}://${host}${u.pathname}${u.search}`);
  } catch {
    return sanitizeUrl(request.url);
  }
}

export function logApiEvent(entry: {
  action: string;
  url: string;
  status: number | null;
  error?: unknown;
}): void {
  const errorMessage =
    entry.error == null
      ? null
      : entry.error instanceof Error
        ? entry.error.message
        : typeof entry.error === "string"
          ? entry.error
          : JSON.stringify(entry.error);

  const payload: ApiLogEntry = {
    devtool: DEVTOOL_NAME,
    action: entry.action,
    url: sanitizeUrl(entry.url),
    status: entry.status,
    error: errorMessage,
    timestamp: new Date().toISOString(),
  };

  const line = `[devtool:${DEVTOOL_NAME}] ${JSON.stringify(payload)}`;
  if (payload.status === null || payload.status >= 400 || payload.error) {
    console.error(line);
  } else {
    console.info(line);
  }
}

async function readErrorSnippet(res: Response): Promise<string | null> {
  if (res.ok) return null;
  try {
    const text = (await res.clone().text()).trim();
    if (!text) return `HTTP ${res.status} ${res.statusText}`.trim();
    try {
      const parsed = JSON.parse(text) as {
        error?: string | { info?: string; message?: string; type?: string };
        message?: string;
      };
      if (typeof parsed.error === "string") return parsed.error;
      if (parsed.error && typeof parsed.error === "object") {
        return (
          parsed.error.info ||
          parsed.error.message ||
          parsed.error.type ||
          text.slice(0, 240)
        );
      }
      if (typeof parsed.message === "string") return parsed.message;
    } catch {
      // Non-JSON body (e.g. HTML 404 page from reverse proxy or Next.js)
    }
    return text.replace(/\s+/g, " ").slice(0, 240);
  } catch {
    return `HTTP ${res.status} ${res.statusText}`.trim();
  }
}

/** Drop-in fetch wrapper that logs devtool name, action, full URL, status code, and any error. */
export async function loggedFetch(
  action: string,
  input: string | URL | Request,
  init?: RequestInit
): Promise<Response> {
  const rawUrl =
    typeof input === "string"
      ? input
      : input instanceof URL
        ? input.toString()
        : input.url;

  try {
    const res = await fetch(input, init);
    const error = await readErrorSnippet(res);
    logApiEvent({
      action,
      url: rawUrl,
      status: res.status,
      error,
    });
    return res;
  } catch (err) {
    logApiEvent({
      action,
      url: rawUrl,
      status: null,
      error: err,
    });
    throw err;
  }
}

/** Wraps a Next.js Route Handler to log incoming API requests, full URL, status code, and any error. */
export function withApiLogging<
  Req extends Request & {
    nextUrl?: { basePath?: string; pathname?: string; search?: string };
  },
  Args extends unknown[],
>(
  action: string,
  handler: (request: Req, ...args: Args) => Promise<Response> | Response
): (request: Req, ...args: Args) => Promise<Response> {
  return async (request: Req, ...args: Args) => {
    const fullUrl = getFullRequestUrl(request);
    try {
      const res = await handler(request, ...args);
      const error = await readErrorSnippet(res);
      logApiEvent({
        action,
        url: fullUrl,
        status: res.status,
        error,
      });
      return res;
    } catch (err) {
      logApiEvent({
        action,
        url: fullUrl,
        status: 500,
        error: err,
      });
      throw err;
    }
  };
}
