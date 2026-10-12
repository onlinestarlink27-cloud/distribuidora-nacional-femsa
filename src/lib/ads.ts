export const ADS_ID = "AW-18500661454";
export const ADS_CONVERSION = `${ADS_ID}/jhGTCJHvn5odEM7h5vVE`;
export const CONSENT_KEY = "advertising-consent-v1";
export const CONSENT_NOTICE = "Usamos cookies de publicidade do Google Ads para medir visitas e a abertura de pedidos no WhatsApp e avaliar e otimizar anúncios. O Google recebe dados do navegador, dispositivo, endereço IP, páginas visitadas e interação com anúncios. Não enviamos nome, telefone, documento nem conteúdo do pedido para correspondência de clientes. Você pode aceitar, recusar ou alterar sua escolha em Privacidade e cookies.";
const regulated = new Set("AT BE BG HR CY CZ DK EE FI FR DE GR HU IS IE IT LV LI LT LU MT NL NO PL PT RO SK SI ES SE GB CH".split(" "));
type Choice = { accepted: boolean; at: string; noticeVersion: string; notice: string };
type RecordData = { visitor: string; current: Choice; history: Choice[] };
let region: string | null = null;
let ready = false;
let started = false;
let regionRequest: Promise<string | null> | undefined;
type AdsWindow = Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void; [key: `ga-disable-${string}`]: boolean };
const adsWindow = () => window as AdsWindow;

export function needsConsent(country: string | null) {
  return !country || !/^[A-Z]{2}$/.test(country) || country === "XX" || country === "T1" || regulated.has(country);
}
export function readConsent(): RecordData | null {
  try {
    const value = JSON.parse(localStorage.getItem(CONSENT_KEY) || "null");
    return value?.current?.noticeVersion === "1" && typeof value.current.accepted === "boolean" && Array.isArray(value.history) ? value : null;
  } catch { return null; }
}
export function advertisingAllowed(country: string | null, accepted?: boolean, optedOut = false) {
  return !optedOut && accepted !== false && (!needsConsent(country) || accepted === true);
}
function allowed() {
  const optOut = navigator.doNotTrack === "1" || (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
  return advertisingAllowed(region, readConsent()?.current.accepted, optOut);
}
function command(...args: unknown[]) { adsWindow().gtag?.(...args); }
export function syncAdvertising() {
  const w = adsWindow();
  const enabled = allowed();
  w[`ga-disable-${ADS_ID}`] = !enabled;
  if (!enabled) {
    ready = false;
    command("consent", "update", { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "denied" });
    return;
  }
  if (!started) {
    w.dataLayer = w.dataLayer || [];
    w.gtag = function () { w.dataLayer?.push(arguments); };
    command("consent", "default", { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "denied" });
    command("consent", "update", { ad_storage: "granted", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "denied" });
    command("js", new Date());
    command("config", ADS_ID, { allow_ad_personalization_signals: false });
    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${ADS_ID}`;
    document.head.appendChild(script);
    started = true;
  } else {
    command("consent", "update", { ad_storage: "granted", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "denied" });
  }
  ready = true;
}
export function saveConsent(accepted: boolean) {
  const previous = readConsent();
  const choice: Choice = { accepted, at: new Date().toISOString(), noticeVersion: "1", notice: CONSENT_NOTICE };
  const record: RecordData = { visitor: previous?.visitor || crypto.randomUUID(), current: choice, history: [...(previous?.history || []), choice] };
  try { localStorage.setItem(CONSENT_KEY, JSON.stringify(record)); }
  catch { return false; }
  syncAdvertising();
  window.dispatchEvent(new Event("advertising-choice"));
  return true;
}
export function initializeAdvertising() {
  if (!regionRequest) regionRequest = (async () => {
    try {
      const response = await fetch("/cdn-cgi/trace", { signal: AbortSignal.timeout(2000), cache: "no-store" });
      if (response.ok) region = (await response.text()).match(/^loc=([A-Z]{2})$/m)?.[1] || null;
    } catch { region = null; }
    syncAdvertising();
    return region;
  })();
  return regionRequest;
}
export function trackWhatsAppOrder(transactionId: string) {
  if (!ready || !allowed()) return false;
  command("event", "conversion", { send_to: ADS_CONVERSION, transaction_id: transactionId });
  return true;
}