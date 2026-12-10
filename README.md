# Discipler

Discipler is a personal web app for recording evangelism encounters, keeping conversation history, and scheduling follow-ups.

## Run locally

Use Node.js 24 and Bun for the locked dependencies.

```sh
bun install --frozen-lockfile
bun run dev
```

The app uses the existing Firebase configuration in `firebase-applet-config.json`. Google sign-in requires the app's host to be an authorized domain for that Firebase project. Google Calendar and Contacts use permissions requested during sign-in.

Run `bun run lint` to type-check and `bun run build` to create the production build.

The light and dark design tokens and reusable crook assets are in `public/brand`. The brand guide is in [docs/Brand Guidelines.pdf](docs/Brand%20Guidelines.pdf).

## Credits

- Founder — Edozie Onyeanusi
- Product developers — Edozie Onyeanusi and Max Oti Favour
- Product designer — King David Nwaeze
