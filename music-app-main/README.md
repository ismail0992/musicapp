# Santan Music App

This monorepo contains the Santan API and TypeScript frontend in one project.

## Folders

- `backend/` — Express, MongoDB, bcrypt, JWT API.
- `frontend/` — React and TypeScript web app.

## Start the apps

Install each app's dependencies once:

```powershell
npm install --prefix backend
npm install --prefix frontend
```

Open two terminals in this folder.

1. Start the API with `npm run dev:backend`.
2. Start the web app with `npm run dev:frontend`.

The backend reads its configuration from `backend/.env`. The frontend defaults to `http://localhost:7070/api` to match the backend's configured port. MongoDB must also be running at the URI configured in the backend environment.

You can also install and start each project directly from its own folder with its existing npm scripts.

## Deploy on Render

The root `render.yaml` defines the `santan-api` Node web service. Create it from the repository Blueprint and provide `MONGO_URI` and the three `CLOUDINARY_*` values in Render's environment form. Render generates the API's `JWT_SECRET`.

The existing `music-app` static site should use root directory `frontend`, build command `npm install && npm run build`, and publish directory `dist`. Set its build-time `VITE_API_URL` to `https://santan-api.onrender.com/api`, then choose **Save, rebuild, and deploy** so the compiled frontend points to the API.

Do not commit `.env` files or put backend secrets in frontend variables. `VITE_*` values are included in the browser bundle.
