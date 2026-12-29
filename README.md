# Quests

A to-do list that works like a video game quest log: main quests, side quests, and one tracked quest.
One Expo codebase for the browser and iPhone.

## Run it

Needs [Node.js](https://nodejs.org) 22 or later.

```sh
npm install
npm run web      # opens in the browser
npm start        # shows a QR code for the Expo Go app on iPhone
```

`npm run typecheck` checks types. `npm run build:web` writes the website to `dist/`.

## Where things are

- `src/app` – screens: the log, a single quest on phones, and settings
- `src/components` – the pieces those screens are made of
- `src/quests` – quest data, actions, and `storage.ts`, the only file that knows where quests are saved
- `src/theme.ts` – colors and fonts

## Publishing

Every push to `main` builds the website and publishes it to GitHub Pages (`.github/workflows/pages.yml`).
This needs Settings > Pages > Source set to **GitHub Actions** once.
`experiments.baseUrl` in `app.json` must match the repository name.

## Data

Quests are saved on the device for now. Trello sync comes later.

Never commit credentials. `.env` files are ignored by git.
