# JS Spec

The source of **[portfolio.jsspec.uk](https://portfolio.jsspec.uk)**, my personal portfolio. GitHub Pages serves the site straight from this repository, so what's on `main` is what's live.

## What's on the site

The site has three modes, picked from the menu in the top-right corner like the drive modes on a car. Each mode is its own page.

| Page | What it is |
| --- | --- |
| **Eco** (`index.html`) | The main portfolio: who I am, how changes get checked before they ship, selected projects, the code I wrote myself, and contact links. |
| **Sport** (`sport.html`) | A developer workbench: how the review pipeline works, and smaller projects. |
| **Race** (`race.html`) | A personal Forza archive: a leaderboard of my recorded Matsumi Climb runs. |
| **Support** (`support.html`) | A contact form, useful links and a short FAQ. |

**The Race leaderboard** is built in the browser from a snapshot of my JS SPEC // MATSUMI board (100 runs at the moment). You can search by car, status or notes, filter by class, show only the fastest run per car, and see the gap to the overall or class leader. Clicking a build opens its details, notes and any other runs of the same car. It's a personal archive, not an official or global leaderboard.

**The Support form** doesn't send anything to a server. The site is static, so the form opens a pre-filled email draft in the visitor's own email app.

## How it's built

Plain HTML, CSS and JavaScript. No framework, no build step and no dependencies.

- `style.css` holds the base styles; `modes.css` adds the mode-specific designs and phone layouts.
- `script.js` is shared by every page. It runs the mode picker (each page sets `data-mode` on `<body>`, and the picker moves between pages), the leaderboard and the Support form.
- `leaderboard-data.js` is the leaderboard snapshot. It's generated, not edited by hand (see below).

- Selected work on the Eco page is a street of front doors. A lit lamp means the project is public, an unlit one means it's private. Each door is a plain link to its project underneath, so without JavaScript they're simply all listed; with it, one door is open at a time.
- `images/` holds the screenshots, icons and the share picture. The app screenshots are the real apps running with demo data, never live data.

**Who wrote what:** I wrote the original site by hand. The December 2026 refresh (new home and Sport pages, screenshots and phone menu) was written by Claude to my brief, and it only went live when I merged it.

## Run it locally

Clone the repo and open `index.html` in a browser. To serve it the way GitHub Pages does, run a small static server from the project folder:

```sh
python -m http.server 8000
```

Then visit <http://localhost:8000>.

## Updating the leaderboard

The board lives in [JS SPEC // MATSUMI](https://github.com/Jessplayz2021/js-spec-matsumi) now, so the site is updated from there. With this repo next to `js-spec-matsumi`, run this in the Matsumi folder:

```text
npm run export:site
```

It reads the running Matsumi app (or its runs file if it's closed), sorts and ranks every run, and rewrites `../JSspec-portfolio/leaderboard-data.js` with the same fields as before. Dates and drivetrains are left out on purpose. Then run `npm run tidy:board` in this folder: it swaps the swearing in the notes for the public version (the Matsumi board keeps the originals). Commit the changed file to publish it.

The page works everything else out from the data (run totals, class filters, gaps and the featured times), so no HTML changes are needed after an update.

The old way still works from a spreadsheet: `tools/Update-Leaderboard.ps1` reads a `.xlsx` workbook directly, and `Get-Help tools\Update-Leaderboard.ps1 -Full` lists the column headers it recognises.

## Tests

`tests/site.test.mjs` checks the leaderboard data and the page's no-JavaScript fallbacks. It needs Node.js 20 or later and nothing else (`package.json` has no dependencies, so there's nothing to install):

```text
npm test
```

It checks that every run has the expected fields, ranks run 1 to N with no gaps or repeats and follow the times, each `ms` matches its displayed `time`, no text is empty or a placeholder (empty notes are only listed as a to-do), every picture exists and has a description, GitHub links only go to repositories listed as public, every featured card on `race.html` matches a run (and its hard-coded time and class/PI match it too), every hard-coded run count in the HTML equals the number of runs, `CNAME` is `portfolio.jsspec.uk`, and the only links to the bare `jsspec.uk` are the "JS SPEC, the business" links on the home and Support pages. Run it after exporting from Matsumi and before committing.

## Deployment

The site is hosted on GitHub Pages from the root of the `main` branch. The `CNAME` file points it at the custom domain `portfolio.jsspec.uk`, with HTTPS enforced. Pushing to `main` publishes the site.

The portfolio used to live at `jsspec.uk`. That address is now the home of JS SPEC, the business: a separate site in its own repository, which also holds the redirect pages that send the portfolio's old paths (`/race.html`, `/support.html` and so on) here. The home page footer and the Support page link to it as "JS SPEC, the business: jsspec.uk".

### Moving to portfolio.jsspec.uk (go-live order)

1. **Before merging:** add the DNS record `CNAME portfolio -> jessplayz2021.github.io`. If the domain's DNS is on Cloudflare, set it to *DNS only* (grey cloud), not proxied, or GitHub can't issue the HTTPS certificate.
2. **Merge this move and the new jsspec.uk site close together.** Between the two merges `jsspec.uk` has nothing on it, so keep that gap short.
3. **After merging:** open the repo's Settings > Pages, check the custom domain shows `portfolio.jsspec.uk` with a passing DNS check, and tick **Enforce HTTPS** once the certificate is ready (it can take a few minutes, sometimes up to an hour).
4. A browser that was remembered for `/hub` and `/radar` on the old address isn't remembered on the new one: open `/hub?me` on portfolio.jsspec.uk once on each of your devices.

## Other JS Spec projects

- **JS SPEC, the business**: lives at [jsspec.uk](https://jsspec.uk).

- **[JS SPEC // TUNE](https://github.com/Jessplayz2021/js-spec-tune)**: a tuning calculator for Forza-style racing games. Live at [tune.jsspec.uk](https://tune.jsspec.uk).
- **[JS SPEC // GARAGE DRAFT](https://github.com/Jessplayz2021/js-spec-garage)**: a car-building draft game that predicts a build's Matsumi time from real runs.
- **[OneNudge](https://github.com/Jessplayz2021/OneNudge)**: message templates for apprenticeship tutors. Live at [onenudge.jsspec.uk](https://onenudge.jsspec.uk).
- **[JS SPEC // DAILY LOG](https://github.com/Jessplayz2021/js-spec-log)**: an automated, honest log of my GitHub work.
