export function getApiBaseUrl(): string {
  const configuredUrl = import.meta.env.VITE_API_BASE_URL?.trim();

  if (!configuredUrl) {
    throw new Error("VITE_API_BASE_URL is not configured.");
  }

  let url: URL;
  try {
    url = new URL(configuredUrl);
  } catch (error) {
    throw new Error("VITE_API_BASE_URL must be an absolute URL.", {
      cause: error,
    });
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("VITE_API_BASE_URL must use HTTP or HTTPS.");
  }

  return url.toString().replace(/\/+$/, "");
}

