/// <reference types="vite-plugin-pwa/client" />
import { registerSW } from "virtual:pwa-register";

const previewSuffixes = [".lovable.app", ".gpt-eng.com", ".gptengineer.run"];

const isLovablePreview = (hostname: string) =>
  previewSuffixes.some((suffix) => {
    if (!hostname.endsWith(suffix)) return false;
    const label = hostname.slice(0, -suffix.length);
    return /^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/.test(label);
  });

const isProjectDevHost = (hostname: string) =>
  /^project--[a-z0-9-]+-dev\.(?:lovable\.app|gpt-eng\.com|gptengineer\.run)$/.test(hostname);

const isLovableManagedPreviewDomain = (hostname: string) =>
  hostname === "lovableproject.com" ||
  hostname.endsWith(".lovableproject.com") ||
  hostname === "lovableproject-dev.com" ||
  hostname.endsWith(".lovableproject-dev.com") ||
  hostname === "beta.lovable.dev" ||
  hostname.endsWith(".beta.lovable.dev");

const isAuditrWorker = (registration: ServiceWorkerRegistration) => {
  const workers = [registration.active, registration.waiting, registration.installing];
  return workers.some((worker) => {
    if (!worker) return false;
    try {
      const script = new URL(worker.scriptURL);
      return script.origin === window.location.origin && script.pathname === "/sw.js";
    } catch {
      return false;
    }
  });
};

const unregisterAuditrWorkers = async () => {
  try {
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.all(
      registrations
        .filter(isAuditrWorker)
        .map((registration) => registration.unregister()),
    );
  } catch {
    // A denied or unavailable service-worker API should not interrupt app startup.
  }
};

export const registerAuditrServiceWorker = () => {
  if (!("serviceWorker" in navigator)) return;

  const hostname = window.location.hostname.toLowerCase();
  const isRefusedContext =
    !import.meta.env.PROD ||
    window.self !== window.top ||
    isLovablePreview(hostname) ||
    isProjectDevHost(hostname) ||
    isLovableManagedPreviewDomain(hostname) ||
    new URLSearchParams(window.location.search).get("sw") === "off";

  if (isRefusedContext) {
    void unregisterAuditrWorkers();
    return;
  }

  registerSW({ immediate: true });
};