import {
  LOCALES,
  applyStatic,
  detectLocale,
  get,
  interpolate,
  loadMessages,
  persistLocale,
  pick,
} from "./i18n.js";

const site = window.SITE ?? {};
const vars = {
  name: site.name ?? "Lab",
  year: String(site.year ?? new Date().getFullYear()),
};

const issuersEl = document.querySelector("#issuers");
const emptyState = document.querySelector("#empty-state");
const countEl = document.querySelector("#credential-count");
const langSwitch = document.querySelector("#lang-switch");

document.querySelector("[data-site-name]").textContent = vars.name;
document.querySelector("[data-github-profile]").href = site.github ?? "#";

let locale = detectLocale();
let messages = {};
let issuers = [];

function t(path, extra = {}) {
  return interpolate(get(messages, path) ?? path, { ...vars, ...extra });
}

function initials(name) {
  return String(name)
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0])
    .join("")
    .slice(0, 3)
    .toUpperCase();
}

function compareDateDesc(a, b) {
  return String(b.date ?? "").localeCompare(String(a.date ?? ""));
}

function allItems() {
  return issuers.flatMap((issuer) => issuer.items ?? []);
}

function logoMarkup(issuer, name) {
  if (issuer.logo) {
    return `<img src="${issuer.logo}" alt="" data-issuer-logo>`;
  }
  return `<span class="issuer-logo-fallback">${initials(name)}</span>`;
}

function renderLangSwitch() {
  langSwitch.innerHTML = LOCALES.map(
    (code) => `
      <button type="button" data-lang="${code}" aria-pressed="${code === locale}">
        ${code.toUpperCase()}
      </button>`
  ).join("");
}

function renderCount() {
  const n = allItems().length;
  countEl.textContent = t(n === 1 ? "courses.countOne" : "courses.countMany", { n });
}

function renderIssuers() {
  const visible = issuers.filter((issuer) => (issuer.items ?? []).length);
  emptyState.hidden = visible.length > 0;
  emptyState.textContent = t("courses.empty");

  issuersEl.innerHTML = visible
    .map((issuer) => {
      const name = pick(issuer.name, locale) || issuer.id;
      const items = [...(issuer.items ?? [])].sort(compareDateDesc);
      const siteLink = issuer.url
        ? `<a href="${issuer.url}" target="_blank" rel="noopener noreferrer">${t("courses.issuerSite")}</a>`
        : "";

      return `
        <article class="issuer" id="${issuer.id ?? ""}">
          <header class="issuer-head">
            <div class="issuer-logo">${logoMarkup(issuer, name)}</div>
            <div>
              <h2>${name}</h2>
              ${siteLink}
            </div>
          </header>
          <ul class="credential-list">
            ${items
              .map((item) => {
                const kindKey = item.kind ? `courses.kind.${item.kind}` : "";
                const kindLabel = kindKey ? t(kindKey) : "";
                const kind = kindLabel && kindLabel !== kindKey ? kindLabel : item.kind ?? "";
                const skills = (item.skills ?? [])
                  .map((tag) => `<span class="tag">${tag}</span>`)
                  .join("");
                const credential = item.credentialUrl
                  ? `<a class="btn primary" href="${item.credentialUrl}" target="_blank" rel="noopener noreferrer">${t("courses.credential")}</a>`
                  : "";
                const summary = pick(item.summary, locale);

                return `
                  <li class="credential">
                    <div class="credential-top">
                      <h3>${pick(item.title, locale)}</h3>
                      <div class="credential-meta">
                        ${kind ? `<span>${kind}</span>` : ""}
                        ${item.date ? `<span>${item.date}</span>` : ""}
                      </div>
                    </div>
                    ${summary ? `<p>${summary}</p>` : ""}
                    ${skills ? `<div class="tag-row">${skills}</div>` : ""}
                    ${credential ? `<div class="credential-actions">${credential}</div>` : ""}
                  </li>`;
              })
              .join("")}
          </ul>
        </article>`;
    })
    .join("");

  issuersEl.querySelectorAll("[data-issuer-logo]").forEach((img) => {
    img.addEventListener("error", () => {
      const issuer = img.closest(".issuer");
      const name = issuer?.querySelector("h2")?.textContent ?? "";
      img.replaceWith(Object.assign(document.createElement("span"), {
        className: "issuer-logo-fallback",
        textContent: initials(name),
      }));
    });
  });
}

function applyChrome() {
  document.documentElement.lang = locale;
  document.title = t("courses.meta.title");
  const desc = document.querySelector('meta[name="description"]');
  if (desc) desc.setAttribute("content", t("courses.meta.description"));
  applyStatic(messages, vars);
  renderLangSwitch();
  renderCount();
  renderIssuers();
}

async function setLocale(next) {
  if (!LOCALES.includes(next)) return;
  locale = next;
  persistLocale(locale);
  messages = await loadMessages(locale);
  applyChrome();
}

langSwitch.addEventListener("click", (event) => {
  const button = event.target.closest("[data-lang]");
  if (!button) return;
  setLocale(button.dataset.lang);
});

const [loadedMessages, data] = await Promise.all([
  loadMessages(locale),
  fetch("data/courses.json").then((res) => {
    if (!res.ok) throw new Error("Cannot read data/courses.json");
    return res.json();
  }),
]);

messages = loadedMessages;
issuers = data.issuers ?? [];
persistLocale(locale);
applyChrome();
