# Publishing on GitHub

## 1. Check the project

```bash
npm install
npm run check
```

## 2. Create the repository

If you downloaded the project as a ZIP file, start its Git history first:

```bash
git init -b main
git add .
git commit -m "Initial release"
```

Then create the repository in one of two ways.

**With the GitHub CLI**

```bash
gh auth login
gh repo create b2b-content-os --public --source=. --remote=origin --push
```

**On the website**

1. Open <https://github.com/new>, name the repository `b2b-content-os` and make it public.
2. Do not add a README, licence or `.gitignore`. They are already here.
3. Push the project:

```bash
git remote add origin https://github.com/YOUR-USERNAME/b2b-content-os.git
git push -u origin main
```

## 3. Add your details

Replace the original owner, `slavabeliaieva-hash`, with your username in the README and in `.github/ISSUE_TEMPLATE/config.yml`:

```bash
grep -rl "slavabeliaieva-hash" README.md .github
```

You may also put your own name in `LICENSE`.

## 4. Set up the repository page

- **About** (gear icon): add a description, and topics such as `b2b`, `content-marketing`, `linkedin`, `react`, `typescript`.
- **Settings → General → Features**: turn on Discussions if you want a place for questions.
- **Settings → Advanced Security**: turn on private vulnerability reporting. `SECURITY.md` refers to it.
- **Settings → Rules**: protect `main` and require the CI check.
- **Settings → Pages**: follow [Deployment](deployment.md#github-pages) for a free live demo, then add its address to the About section.

## 5. Publish the first release

```bash
git tag v0.1.0
git push origin v0.1.0
gh release create v0.1.0 --title "v0.1.0" --notes "First public version. See CHANGELOG.md."
```

## 6. Invite contributors

Open three to five small issues labelled `good first issue`. One for each missing industry is a good start.
