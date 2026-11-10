# Quaggan Wheel of Fortune

> Underwater-themed giveaway wheel for Guild Wars 2 communities.

Spin a luminous underwater wheel, loaded with names and in-game items, to pick winners for your giveaways. Built as a small GW2 companion app with a cozy quaggan vibe.

## Demo

![Quaggan Wheel of Fortune demo](docs/qwof_demo2.gif)

## Features

- Animated “Wheel of Fortune” with smooth spin and winner reveal
- Fully underwater-themed UI (rays, seaweed, bubbles, ambient fog)
- Names panel for adding/removing participants on the fly
- Items panel powered by GW2 item data
- Login & registration with token-based auth
- Hover-to-reveal password fields + confirm-password validation
- Fish Kit by @nachat_dayo, CC0

## Getting Started

Clone the repo and install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm start
```

Then open http://localhost:3000 in your browser.

## Project Structure (high level)

- `src/components` – Wheel, panels, auth forms, and UI pieces
- `src/context` – Auth context and helpers
- `src/services` – API facades (GW2, NexusMods, QWOF backend)
- `src/styles/underwater_bg.css` – All the underwater magic
- `data/` – Sample guild, user, and item JSON data

## Scripts

- `npm start` – Run the app in development mode
- `npm test` – Run tests in watch mode
- `npm run build` – Create a production build

This project was originally bootstrapped with [Create React App](https://github.com/facebook/create-react-app).

## Notes

- The app expects certain JSON data under `data/` for guilds/items/users.
- Auth integration assumes a QWOF backend via the `apiFacade` service.

If you’re hacking on this, feel free to tweak the wheel, add new prize sources, or extend the account system.
