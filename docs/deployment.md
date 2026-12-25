# Deployment

`npm run build` creates a static site in `dist/`. It needs no server, database or environment variables.

## GitHub Pages

The repository includes a workflow for this.

1. On GitHub, open **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.
3. Open **Actions → Deploy to GitHub Pages** and choose **Run workflow**.

The site appears at `https://YOUR-USERNAME.github.io/b2b-content-os/`. To deploy again later, run the workflow again or publish a GitHub release.

## Netlify, Vercel or Cloudflare Pages

Import the repository and use:

| Setting | Value |
| --- | --- |
| Build command | `npm run build` |
| Output directory | `dist` |
| Node version | 22 |

Redirect rules are not needed.

## Your own server

Copy the contents of `dist/` to any folder served by nginx, Apache or similar. Subfolders work too. Opening `index.html` directly from the disk does not work, because browsers block scripts there. Use `npm run preview` to test a build.

## Good to know

Data belongs to one browser and one web address. If you move the site to another address, users need to download a backup from the old one and restore it on the new one.
