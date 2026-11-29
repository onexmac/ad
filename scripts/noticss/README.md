# Noticss editions

Two editions a day, morning and afternoon, made by `.github/workflows/noticss.yml`
(05:41 and 15:41 in Costa Rica) and committed to `main`, which deploys them.

| Step | File | What it does |
|---|---|---|
| Brief | `generate.mjs` | Three research calls side by side: the Costa Rica desk (its six front pages by web fetch, then negocios, política, economía, construcción, tecnología and buenas noticias of the country), the world desk (front pages of world politics, of business in Europe and the United States, and of technology: The Verge, Ars Technica, TechCrunch, Wired, MIT Technology Review; then geopolítica, mundo, tecnología and buenas noticias, read in their own languages), and the five figures. Outlets that refuse web fetch (El País, BBC Mundo, AP, Reuters, FT, Bloomberg, WSJ) are searched. Then the brief as structured output, all in Spanish (each note keeps its source's language, `source.lang`): 12–16 storylines of the day, 4–7 of them marked as the day's Titulares, 12–18 more for suggestions, and the figures. Default model `claude-opus-5-5`; the repository variable `NOTICSS_MODEL` changes it. |
| Tidy | `schema.mjs` | Unique ids, importance 1–3, no suggestion that repeats the day, no suggestion marked as a headline. A storyline keeps its id across editions, which is how a followed topic is found again. Schema v7 (v6 plus `headline`). |
| Photos | `shots.mjs` | Every storyline and every note gets a photo. First the share image (og:image) of its source page, checked to answer with an image and linked, not copied: the repository is public and would grow without end. Sites' generic share cards are dropped. Where there is none, a matching photo is searched for among freely licensed ones (Openverse, which gathers Wikimedia Commons, Flickr and others, then Wikimedia Commons itself) with the storyline's `imageQuery` (a few English words the brief writes), a broader version of it, its tags, and its lens's own scenes. One search serves a storyline and its notes, all different photos. Those are archive photos, credited "Archivo · author · source · licence". `--photos` (or the workflow's `photos: yes`) does the same for the editions already published, asking the model for queries where they predate `imageQuery`. |
| Sky | `weather.mjs` | Open-Meteo for Cartago (no key): temperature, rain by the hour, and the cover's five-stop sky. Null if unreachable. |
| Write | `edition.mjs` | Numbers the edition, checks it against the schema, writes `data/noticss/<date>-<slot>.json` and the manifest `data/noticss/index.ts` (the newest 14, newest first). |

Run by hand:

```bash
node scripts/noticss/edition.mjs                      # needs ANTHROPIC_API_KEY
node scripts/noticss/edition.mjs --from brief.json    # a brief written elsewhere, same shape
node scripts/noticss/edition.mjs --manifest           # rebuild the manifest only
```

Without `ANTHROPIC_API_KEY` the scheduled run changes nothing. The key goes in
the repository's Actions secrets.
