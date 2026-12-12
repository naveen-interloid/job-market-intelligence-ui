function getCredentialedApiBaseUrl(
  configuredUrl: string | undefined,
  variableName: string,
): string {
  const value = configuredUrl?.trim();
  if (!value) {
    throw new Error(`${variableName} is not configured.`);
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch (error) {
    throw new Error(`${variableName} must be an absolute URL.`, {
      cause: error,
    });
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error(`${variableName} must use HTTP or HTTPS.`);
  }

  if (url.username || url.password || url.search || url.hash) {
    throw new Error(
      `${variableName} must not contain credentials, a query, or a fragment.`,
    );
  }

  const isLoopback = ["localhost", "127.0.0.1", "::1", "[::1]"].includes(
    url.hostname.toLowerCase(),
  );
  if (url.protocol !== "https:" && !isLoopback) {
    throw new Error(`${variableName} must use HTTPS outside local development.`);
  }

  return url.toString().replace(/\/+$/, "");
}

export function getApiBaseUrl(): string {
  return getCredentialedApiBaseUrl(
    import.meta.env.VITE_API_BASE_URL,
    "VITE_API_BASE_URL",
  );
}

export function getPrefectApiBaseUrl(): string {
  return getCredentialedApiBaseUrl(
    import.meta.env.VITE_PREFECT_API_BASE_URL,
    "VITE_PREFECT_API_BASE_URL",
  );
}
