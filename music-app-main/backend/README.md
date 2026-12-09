# Music App Backend

The API follows the modular layout used by the `Product` project: `src/index.js` mounts routes, `src/config` connects MongoDB, `src/Controllers` contains request handlers, `src/models` defines data, and `src/middleware` handles authentication and errors. The backend code includes explanatory comments throughout.

## Start the API

1. Set `MONGO_URI`, `JWT_SECRET`, and optionally `PORT` in `.env`.
2. Run `npm install` to install the listed dependencies.
3. Run `npm run dev` during development or `npm start` to start the server.

MongoDB defaults to `mongodb://127.0.0.1:27017/musicapp`. Audio files are saved under `uploads/`, with a 25 MB limit and audio MIME type restriction.

## Authentication

Register at `POST /api/auth/register` with JSON containing `name`, `email`, and `password`. The optional `role` can be `user` or `musician`; it defaults to `user`. Public registration cannot create an admin account.

Log in at `POST /api/auth/login` with `email` and `password`. Include the returned token on protected requests as `Authorization: Bearer <token>`. To create the first administrator, promote an account in MongoDB; administrators can change roles through the API after that.

## Routes

| Method | Route | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Public | Register as a user or musician |
| POST | `/api/auth/login` | Public | Log in and receive a JWT |
| GET | `/api/user/profile` | Signed in | View your profile |
| PUT | `/api/user/profile` | Signed in | Update your name, email, or password |
| GET | `/api/user/songs` | Public | Browse active songs and artists |
| GET | `/api/user/songs/:id` | Public | View a song and artist |
| POST | `/api/user/songs/:id/stream` | User or musician | Record a stream and get the audio URL |
| GET | `/api/user/songs/streams` | User or musician | View song and total stream counts |
| GET | `/api/user/songs/:id/download` | User or musician | Download a song |
| GET | `/api/musician/songs/my-songs` | Musician | View your catalog and stream totals |
| POST | `/api/musician/songs` | Musician | Upload a song using multipart fields `title`, optional `album`, `genre`, and audio file field `audio` |
| PUT | `/api/musician/songs/:id` | Song owner | Edit `title`, `album`, or `genre` |
| DELETE | `/api/musician/songs/:id` | Song owner | Delete a song and its audio file |
| GET | `/api/admin/stats` | Admin | View song, account, and stream totals |
| GET | `/api/admin/users` | Admin | List accounts |
| GET | `/api/admin/songs` | Admin | List all songs, including suspended songs |
| PATCH | `/api/admin/users/:id` | Admin | Set a user's `role` and/or `status` (`active` or `suspended`) |
| DELETE | `/api/admin/users/:id` | Admin | Delete an account and its catalog |
| PATCH | `/api/admin/songs/:id` | Admin | Set song `status` to `active` or `suspended` |
| DELETE | `/api/admin/songs/:id` | Admin | Delete a song and its audio file |

Suspended accounts cannot sign in or use protected routes. Suspended songs are hidden from public catalogs and cannot be streamed or downloaded.
