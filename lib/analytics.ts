/**
 * Google Analytics events. Only plain action names are sent, never saved
 * place names or labels. A count of places is the most detail included.
 */
export function trackEvent(name: string, params?: Record<string, number>) {
  if (typeof window === "undefined") return;
  const gtag = (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag;
  if (typeof gtag === "function") gtag("event", name, params ?? {});
}
