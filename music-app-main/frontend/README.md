# Santan Frontend

A React and TypeScript frontend for the Music App API. It lives in a separate folder from the backend and follows the component and feature organization used in the existing AuthPlatform project.

## Source layout

- `src/components/common` contains reusable interface elements.
- `src/components/forms` contains authentication and profile forms.
- `src/components/layout` contains the sidebar and top navigation.
- `src/components/music` contains reusable song cards and tables.
- `src/features` contains domain types for accounts and music.
- `src/pages` contains the listener, musician, and admin screens.
- `src/services` contains the backend API client.
- `src/styles` contains the shared visual styles.

## Run it

1. Start the backend from `../backend` with `npm run dev` (or use `npm run dev:backend` from the monorepo root).
2. In this folder, run `npm install`.
3. Run `npm run dev` and open the Vite URL shown in the terminal (usually `http://localhost:5173`).

The frontend calls `http://localhost:7070/api` by default to match the backend's current `PORT`. To use another backend URL, set `VITE_API_URL` in a local `.env` file, for example `VITE_API_URL=http://localhost:4000/api`.

## Features

- Browse and search the public catalog, filter by genre, listen, and download tracks.
- Register as a listener or musician and manage your profile.
- Upload songs and manage a musician catalog.
- View stream totals.
- Use the admin screens to manage all songs, suspended songs, account roles, and account status.
