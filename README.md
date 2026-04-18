# OctoQR

A static QR code generator that deploys to GitHub Pages.

Generate QR codes for:

- **URLs / arbitrary text** (any address — not limited to `gh.io` links)
- **Wi-Fi networks** (SSID, password, security type, hidden flag)
- **Virtual business cards** (vCard 3.0 — name, org, phone, email, etc.)

Pick the GitHub-green or black-and-white theme, choose your size, and download
as PNG, SVG, JPEG or WEBP.

## Run locally

It's a plain static site — no build step.

```sh
# any static server works, e.g.:
python3 -m http.server 8080
# then open http://localhost:8080
```

## Deploy to GitHub Pages

This repo ships with `.github/workflows/deploy.yml` which publishes the site
to GitHub Pages on every push to `main`.

1. Push the repository to GitHub.
2. In **Settings → Pages**, set **Source** to **GitHub Actions**.
3. Push to `main`; the workflow will deploy and print the live URL.

## Credits

- QR rendering: [`qr-code-styling`](https://github.com/kozakdenys/qr-code-styling)
