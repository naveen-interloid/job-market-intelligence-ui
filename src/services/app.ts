import type { ApiRequestOptions } from "../types/auth";
import { getApiBaseUrl } from "../config/env";

export class ApiError extends Error {
  readonly status: number;
  readonly payload: unknown;

  constructor(
    message: string,
    status: number,
    payload: unknown,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.payload = payload;
  }
}

async function parseResponse(response: Response): Promise<unknown> {
  if (response.status === 204) return undefined;

  const responseText = await response.text();
  if (!responseText) return undefined;

  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("application/json") || contentType.includes("+json")) {
    try {
      return JSON.parse(responseText) as unknown;
    } catch (error) {
      throw new Error("The API returned invalid JSON.", { cause: error });
    }
  }

  return responseText;
}

export async function apiRequest<T = unknown>(
  endpoint: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  if (/^[a-z][a-z\d+.-]*:/i.test(endpoint) || endpoint.startsWith("//")) {
    throw new Error("API endpoint must be a relative path.");
  }

  const baseUrl = new URL(`${getApiBaseUrl()}/`);
  const url = new URL(endpoint.replace(/^\/+/, ""), baseUrl);
  if (url.origin !== baseUrl.origin || !url.pathname.startsWith(baseUrl.pathname)) {
    throw new Error("API endpoint must stay within the configured API base URL.");
  }

  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");
  if (
    options.body != null &&
    !headers.has("Content-Type") &&
    !(typeof FormData !== "undefined" && options.body instanceof FormData)
  ) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(url, {
    ...options,
    credentials: "include",
    headers,
  });
  const data = await parseResponse(response);

  if (!response.ok) {
    const detail =
      typeof data === "object" &&
      data !== null &&
      "detail" in data &&
      typeof data.detail === "string"
        ? data.detail
        : typeof data === "string"
          ? data
          : `API request failed with status ${response.status}.`;
    throw new ApiError(detail, response.status, data);
  }

  return data as T;
}
