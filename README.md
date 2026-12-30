# BitHeir Frontend

React dashboard for the BitHeir historical simulator.

## Local run

```
npm install
npm run dev
```

The local app uses `/api` and Vite proxies those requests to `http://127.0.0.1:8000`.

## Hosting

Set this environment variable on the frontend host:

```
VITE_API_BASE=https://YOUR-BACKEND-URL
```

Then build with `npm run build`. The site is a single-page app, so unknown routes should fall back to `index.html`.
