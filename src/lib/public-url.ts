const PUBLISHED_ORIGIN = "https://coca-cola-empresa.lovable.app";

export function getPublicOrigin() {
  if (typeof window === "undefined") return PUBLISHED_ORIGIN;

  const host = window.location.hostname;
  const isDevelopment = host === "localhost" || host === "127.0.0.1";
  const isPreview = host.startsWith("id-preview--") || host.endsWith("lovableproject.com");

  return isDevelopment || isPreview ? PUBLISHED_ORIGIN : window.location.origin;
}

export function getTenantPublicUrl(code: string) {
  return `${getPublicOrigin()}/u/${code}`;
}

export function getCustomerPanelUrl() {
  return `${getPublicOrigin()}/painel`;
}