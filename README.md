# Lab — experiment site (GitHub Pages)

Static site, no build, for programming and software experiments.

English is the default language; Italian is available from the EN/IT switch (saved in `localStorage`, shareable as `?lang=it`).

Each project can have:

- link to a web page / demo
- links to files or a repo on GitHub
- GIF, image, MP4/WebM, YouTube or Vimeo preview

## Anteprima locale

Da questa cartella:

```bash
python3 -m http.server 8080
```

Apri `http://localhost:8080`. (`fetch` di `projects.json` non funziona aprendo il file `index.html` direttamente.)

## Pubblicare su GitHub Pages

1. Crea un repository e fai push di questi file sul branch `main`.
2. Su GitHub: **Settings → Pages → Build and deployment**.
3. Source: **Deploy from a branch**, branch `main`, cartella `/ (root)`.
4. Dopo 1–2 minuti il sito sarà su `https://<utente>.github.io/<repo>/`.

Se il sito è in un repo di progetto (non `utente.github.io`), i path relativi già usati nel codice funzionano.

## Add an experiment

Edit [`data/projects.json`](data/projects.json). Translatable fields accept a string (same in every language) or `{ "en": "...", "it": "..." }`. Missing `it` falls back to `en`.

```json
{
  "id": "EXP-004",
  "title": { "en": "Title", "it": "Titolo" },
  "summary": { "en": "Short card text", "it": "Testo breve in card" },
  "description": { "en": "Longer detail text", "it": "Testo lungo nel dettaglio" },
  "tags": ["python", "cli"],
  "date": "2026-08",
  "status": "wip",
  "links": {
    "demo": "https://...",
    "repo": "https://github.com/user/repo"
  },
  "files": [
    {
      "label": "script.py",
      "kind": { "en": "python", "it": "python" },
      "url": "https://github.com/user/repo/blob/main/script.py"
    }
  ],
  "media": {
    "type": "gif",
    "src": "assets/previews/demo.gif",
    "poster": "assets/previews/demo.jpg",
    "alt": { "en": "Preview", "it": "Anteprima" }
  }
}
```

`status`: `wip` | `done` | `archived`.

`media.type` (optional if the URL is recognizable): `gif` | `image` | `video` | `youtube` | `vimeo`.

Put previews in `assets/previews/`. For large files, prefer GitHub Releases / raw URLs, not the Pages repo.

## Chrome copy (nav, hero, buttons)

Edit [`i18n/en.json`](i18n/en.json) and [`i18n/it.json`](i18n/it.json). Keep the same keys in both files. In HTML, mark strings with `data-i18n="hero.lede"`.

## Courses and certificates

Page: [`courses.html`](courses.html). Linked from the Info section as **Courses I've taken** / **I corsi che ho seguito**.

Edit [`data/courses.json`](data/courses.json). Group by issuer (Coursera, Udemy, a company, …). Each issuer can have a logo (`png`, `jpg`, or `svg`) in [`assets/basics/`](assets/basics/).

```json
{
  "id": "coursera",
  "name": "Coursera",
  "logo": "assets/basics/logo-coursera.svg",
  "url": "https://www.coursera.org",
  "items": [
    {
      "id": "CRS-004",
      "kind": "course",
      "title": { "en": "Title", "it": "Titolo" },
      "summary": { "en": "Short note", "it": "Nota breve" },
      "date": "2026-08",
      "credentialUrl": "https://...",
      "skills": ["python"]
    }
  ]
}
```

`kind`: `course` | `certificate` | `specialization`. Leave `logo`, `url`, or `credentialUrl` empty if you do not have them yet.

## Site identity

Name and GitHub profile: [`js/config.js`](js/config.js). Hero/tagline live in the i18n files.
