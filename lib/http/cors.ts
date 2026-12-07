const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

function getAllowedOrigins(): string[] {
  const raw = process.env.CORS_ALLOWED_ORIGINS ?? "*";
  return raw
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function buildCorsHeaders(request?: Request): Headers {
  const headers = new Headers();
  const allowed = getAllowedOrigins();
  const origin = request?.headers.get("origin");

  if (allowed.length === 0 || allowed.includes("*")) {
    headers.set("Access-Control-Allow-Origin", "*");
  } else if (origin && allowed.includes(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Vary", "Origin");
  }

  headers.set("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
  headers.set("Access-Control-Allow-Headers", "*");
  return headers;
}

export function jsonWithCors<T>(
  data: T,
  init?: ResponseInit,
  request?: Request
): Response {
  const headers = buildCorsHeaders(request);
  if (init?.headers) {
    new Headers(init.headers).forEach((value, key) => {
      headers.set(key, value);
    });
  }
  headers.set("Content-Type", "application/json; charset=utf-8");

  return new Response(JSON.stringify(data), {
    ...init,
    headers,
  });
}

export function emptyWithCors(
  status: number,
  request?: Request,
  extraHeaders?: HeadersInit
): Response {
  const headers = buildCorsHeaders(request);
  if (extraHeaders) {
    new Headers(extraHeaders).forEach((value, key) => {
      headers.set(key, value);
    });
  }
  return new Response(null, { status, headers });
}

export function optionsResponse(request: Request): Response {
  return emptyWithCors(204, request);
}
