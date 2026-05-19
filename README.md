# Whisper Wall

Anonymous whisper board built with Vite + Firebase Firestore.

## Free public deployment

1. Create a Firebase project on the free Spark plan.
2. Enable Firestore Database.
3. Copy the web app config values into a local `.env` file using `.env.example` as the template.
4. Push this repo to a public GitHub repository.
5. In GitHub, enable Pages and set the source to GitHub Actions.
6. Push to `main`; the workflow in `.github/workflows/deploy.yml` builds and deploys the site.

## Local development

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Notes

- Keep `.env` out of Git. Only commit `.env.example`.
- Firestore security rules should be reviewed before opening the site publicly.