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

const grid = document.querySelector("#project-grid");
const filtersEl = document.querySelector("#filters");
const emptyState = document.querySelector("#empty-state");
const modal = document.querySelector("#project-modal");
const countEl = document.querySelector("#experiment-count");
const langSwitch = document.querySelector("#lang-switch");

document.querySelector("[data-site-name]").textContent = vars.name;
document.querySelector("[data-github-profile]").href = site.github ?? "#";

let locale = detectLocale();
let messages = {};
let projects = [];
let activeTag = "__all__";
let openProjectId = null;

function t(path, extra = {}) {
  return interpolate(get(messages, path) ?? path, { ...vars, ...extra });
}

function youtubeId(url) {
  const match = url.match(/(?:youtu\.be\/|v=|embed\/)([A-Za-z0-9_-]{6,})/);
  return match ? match[1] : null;
}

function vimeoId(url) {
  const match = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  return match ? match[1] : null;
}

function mediaKind(media) {
  if (!media?.src) return null;
  if (media.type) return media.type;
  const src = media.src.toLowerCase();
  if (src.includes("youtube") || src.includes("youtu.be")) return "youtube";
  if (src.includes("vimeo")) return "vimeo";
  if (/\.(gif|webp)$/.test(src)) return "gif";
  if (/\.(mp4|webm|ogg)$/.test(src)) return "video";
  return "image";
}

function renderMedia(target, media, { autoplay = false } = {}) {
  target.innerHTML = "";
  const kind = mediaKind(media);
  if (!kind) {
    target.innerHTML = `<div class="media-empty">${t("modal.noPreview")}</div>`;
    return;
  }

  if (kind === "youtube") {
    const id = youtubeId(media.src);
    target.innerHTML = `<iframe src="https://www.youtube.com/embed/${id}" title="${t("modal.preview")}" allowfullscreen></iframe>`;
    return;
  }
  if (kind === "vimeo") {
    const id = vimeoId(media.src);
    target.innerHTML = `<iframe src="https://player.vimeo.com/video/${id}" title="${t("modal.preview")}" allowfullscreen></iframe>`;
    return;
  }
  if (kind === "video") {
    const video = document.createElement("video");
    video.src = media.src;
    video.controls = true;
    video.playsInline = true;
    video.preload = "metadata";
    if (media.poster) video.poster = media.poster;
    if (autoplay) {
      video.muted = true;
      video.loop = true;
      video.autoplay = true;
    }
    target.append(video);
    return;
  }

  const img = document.createElement("img");
  img.src = media.src;
  img.alt = pick(media.alt, locale) || t("modal.preview");
  target.append(img);
}

function uniqueTags(items) {
  return ["__all__", ...new Set(items.flatMap((item) => item.tags ?? []))];
}

function renderLangSwitch() {
  langSwitch.innerHTML = LOCALES.map(
    (code) => `
      <button type="button" data-lang="${code}" aria-pressed="${code === locale}">
        ${code.toUpperCase()}
      </button>`
  ).join("");
}

function renderFilters() {
  const tags = uniqueTags(projects);
  filtersEl.setAttribute("aria-label", t("lab.filters"));
  filtersEl.innerHTML = tags
    .map((tag) => {
      const label = tag === "__all__" ? t("lab.all") : tag;
      return `
        <button class="filter" type="button" data-tag="${tag}" aria-pressed="${tag === activeTag}">
          ${label}
        </button>`;
    })
    .join("");
}

function visibleProjects() {
  if (activeTag === "__all__") return projects;
  return projects.filter((item) => (item.tags ?? []).includes(activeTag));
}

function thumbSrc(item) {
  const media = item.media;
  if (!media?.src) return null;
  if (media.poster) return media.poster;
  const kind = mediaKind(media);
  if (kind === "youtube") {
    const id = youtubeId(media.src);
    return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : null;
  }
  if (kind === "vimeo") return null;
  return media.src;
}

function renderCards() {
  const items = visibleProjects();
  emptyState.hidden = items.length > 0;
  emptyState.textContent = t("lab.empty");
  grid.innerHTML = items
    .map((item) => {
      const src = thumbSrc(item);
      const status = item.status ?? "";
      const statusText = status ? t(`status.${status}`) : "";
      return `
        <button id="${item.id}" class="card" type="button" data-id="${item.id}">
          <div class="thumb">
            ${src ? `<img src="${src}" alt="">` : `<div class="thumb-fallback">◈</div>`}
          </div>
          <div class="card-body">
            <div class="card-meta">
              <span class="exp-id">${item.id}</span>
              <span class="status ${status}">${statusText}</span>
            </div>
            <h3>${pick(item.title, locale)}</h3>
            <p>${pick(item.summary, locale)}</p>
            <div class="tag-row">${(item.tags ?? []).map((tag) => `<span class="tag">${tag}</span>`).join("")}</div>
          </div>
        </button>`;
    })
    .join("");
}

function syncHashTarget() {
  const hash = window.location.hash.replace(/^#/, "");
  if (!hash) return;

  const target = document.getElementById(hash) ?? document.querySelector(`[data-id="${CSS.escape(hash)}"]`);
  if (!target) return;

  requestAnimationFrame(() => {
    target.scrollIntoView({ behavior: "smooth", block: "start" });
    if (target.matches("[data-id]")) {
      openProject(target.dataset.id);
    }
  });
}

function renderCount() {
  const n = projects.length;
  countEl.textContent = t(n === 1 ? "hero.countOne" : "hero.countMany", { n });
}

function applyChrome() {
  document.documentElement.lang = locale;
  document.title = t("meta.title");
  const desc = document.querySelector('meta[name="description"]');
  if (desc) desc.setAttribute("content", t("meta.description"));
  applyStatic(messages, vars);
  renderLangSwitch();
  renderCount();
  renderFilters();
  renderCards();
  syncHashTarget();
  if (openProjectId && modal.open) openProject(openProjectId);
}

function openProject(id) {
  const item = projects.find((project) => project.id === id);
  if (!item) return;
  openProjectId = id;

  document.querySelector("#modal-id").textContent = `${item.id} · ${item.date ?? ""}`;
  document.querySelector("#modal-title").textContent = pick(item.title, locale);
  document.querySelector("#modal-desc").textContent =
    pick(item.description, locale) || pick(item.summary, locale);
  document.querySelector("#modal-tags").innerHTML = (item.tags ?? [])
    .map((tag) => `<span class="tag">${tag}</span>`)
    .join("");

  renderMedia(document.querySelector("#modal-media"), item.media, { autoplay: true });

  const actions = [];
  if (item.links?.demo) {
    actions.push(
      `<a class="btn primary" href="${item.links.demo}" target="_blank" rel="noopener noreferrer">${t("modal.openPage")}</a>`
    );
  }
  if (item.links?.repo) {
    actions.push(
      `<a class="btn" href="${item.links.repo}" target="_blank" rel="noopener noreferrer">${t("modal.repository")}</a>`
    );
  }
  document.querySelector("#modal-actions").innerHTML = actions.join("");

  const files = item.files ?? [];
  document.querySelector("#modal-files").innerHTML = files.length
    ? files
        .map(
          (file) => `
          <a href="${file.url}" target="_blank" rel="noopener noreferrer">
            <strong>${pick(file.label, locale)}</strong>
            <span>${pick(file.kind, locale) || t("modal.fileFallback")}</span>
          </a>`
        )
        .join("")
    : "";

  if (!modal.open) modal.showModal();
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

filtersEl.addEventListener("click", (event) => {
  const button = event.target.closest("[data-tag]");
  if (!button) return;
  activeTag = button.dataset.tag;
  renderFilters();
  renderCards();
  syncHashTarget();
});

window.addEventListener("hashchange", syncHashTarget);

grid.addEventListener("click", (event) => {
  const card = event.target.closest("[data-id]");
  if (!card) return;
  openProject(card.dataset.id);
});

modal.querySelector("[data-close]").addEventListener("click", () => modal.close());
modal.addEventListener("click", (event) => {
  if (event.target === modal) modal.close();
});
modal.addEventListener("close", () => {
  openProjectId = null;
  document.querySelector("#modal-media").innerHTML = "";
});

const [loadedMessages, data] = await Promise.all([
  loadMessages(locale),
  fetch("data/projects.json").then((res) => {
    if (!res.ok) throw new Error("Cannot read data/projects.json");
    return res.json();
  }),
]);

messages = loadedMessages;
projects = data.projects ?? [];
persistLocale(locale);
applyChrome();
