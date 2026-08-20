export const LOCALES = ["en", "it"];
export const DEFAULT_LOCALE = "en";
const STORAGE_KEY = "lab-lang";

export function detectLocale() {
  const fromUrl = new URLSearchParams(location.search).get("lang");
  if (LOCALES.includes(fromUrl)) return fromUrl;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (LOCALES.includes(stored)) return stored;
  } catch {
    /* private mode */
  }
  return DEFAULT_LOCALE;
}

export function persistLocale(locale) {
  try {
    localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    /* ignore */
  }
  const url = new URL(location.href);
  if (locale === DEFAULT_LOCALE) url.searchParams.delete("lang");
  else url.searchParams.set("lang", locale);
  history.replaceState(null, "", url);
}

export async function loadMessages(locale) {
  const res = await fetch(`i18n/${locale}.json`);
  if (!res.ok) throw new Error(`Missing i18n/${locale}.json`);
  return res.json();
}

export function get(messages, path) {
  return path.split(".").reduce((acc, key) => acc?.[key], messages);
}

export function interpolate(str, vars = {}) {
  return String(str ?? "").replace(/\{(\w+)\}/g, (_, key) => vars[key] ?? "");
}

/** String, or { en, it } object. Falls back to English, then any value. */
export function pick(value, locale) {
  if (value == null) return "";
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (typeof value === "object") {
    return (
      value[locale] ??
      value[DEFAULT_LOCALE] ??
      value.en ??
      value.it ??
      Object.values(value)[0] ??
      ""
    );
  }
  return String(value);
}

export function applyStatic(messages, vars = {}) {
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const value = get(messages, el.dataset.i18n);
    if (value == null) return;
    el.textContent = interpolate(value, vars);
  });
  document.querySelectorAll("[data-i18n-html]").forEach((el) => {
    const value = get(messages, el.dataset.i18nHtml);
    if (value == null) return;
    el.innerHTML = interpolate(value, vars);
  });
  document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
    const value = get(messages, el.dataset.i18nAria);
    if (value == null) return;
    el.setAttribute("aria-label", interpolate(value, vars));
  });
}
