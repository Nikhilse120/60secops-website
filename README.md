# 60SecOps website — December 27, 2026 update

This is a full replacement source archive prepared from the supplied Dec 10 snapshot (`c0d71b43b95b6680cd15d46c9024b6701c8798a9`). Existing layout, colors, contact form, original guides, asset files, and optional Cloudflare/Resend alert behavior have been retained. No live deployment or GitHub changes have been made.

## Content and data
- Reconciled 68 public uploads (17 long-form and 51 Shorts), verified from the connected 60SecOps channel. The latest public upload at retrieval was Dec 24. The new full Windows 11 boot repair video was not present in public results, so no URL was invented.
- All 17 verified public long-form uploads have a matching article. Four new articles: NextcloudPi on Proxmox; C drive cleanup; Docker/Portainer; full Windows boot repair.
- Seven additional download sets (PDF, DOCX, TXT), bringing the total to ten. The original three are retained.
- Nextcloud article and checklist follow the actual video's captions, including timestamps, NextcloudPi Community Scripts LXC setup, local disk resize, regular users, file sharing and client sync. Remote access/NAS are not part of this demonstration.
- New Videos page supports title/topic search, format/category filters, current public titles, thumbnails and linked guides. Existing descriptions for the prior 34 entries are carried over; new entries initially have empty descriptions because the authorized upload list did not include descriptions. They are refreshed by the API workflow.
- Sitemap, robots.txt, canonical URLs, page descriptions, Open Graph and basic structured data on all 25 HTML pages. Privacy information is derived from existing site features; owner must verify it against actual practices and legal obligations before deployment.

## Deploy to the existing GitHub + Cloudflare Pages project

1. Back up your current repository or verify that the existing commit is recoverable.
2. Extract the ZIP and copy the **contents** of the `60secops-website-main` folder to the repository root, including hidden `.github/workflows/`. Do not nest an extra folder inside the project. Keep existing Git metadata, repository settings, secrets, and Cloudflare environment settings.
3. Review the change list and privacy page. Verify your existing Cloudflare project still uses the same build/output configuration. Commit and push to the production branch.
4. In Cloudflare Pages, confirm the new deployment succeeded. Review the homepage and mobile layout, visit `/videos/`, test filters and downloads, and check the four new articles. Verify contact form and optional alert behavior. Review the 25-page sitemap and submit it in Search Console if appropriate.

## Enable automatic catalog sync (optional)

A daily scheduled GitHub workflow is included. It runs only when a repository secret named `YOUTUBE_API_KEY` is available; without it, it exits without changing the catalog.

1. Create or choose a Google Cloud project and enable YouTube Data API v3.
2. Create a restricted API key (restrict to the YouTube Data API). In GitHub repository settings, open Secrets and variables → Actions and create repository secret `YOUTUBE_API_KEY`. Do not commit the key or place it in a browser script.
3. Go to Actions → Sync public YouTube videos → Run workflow. GitHub Actions must be enabled and permitted to write to the target branch. The workflow retrieves all upload pages, queries the public video records, and commits changes to `data/videos.json` only when needed. Confirm the resulting Cloudflare deployment; branch protection, integration settings and workflow permissions may require adjustment.
4. New public videos will appear automatically; description, title and thumbnail metadata will refresh. The public YouTube Data API does not reliably identify Shorts vs long-form. Newly discovered videos are therefore labeled unclassified until a format is verified in `data/video-overrides.json`. Existing verified formats remain intact.

Official API example: https://developers.google.com/youtube/data/sample_requests

### Link the full boot repair video once published
Find the verified public video ID. Add a new key in `data/video-overrides.json` with `"category": "Windows", "format": "long", "guide": "/blog/windows-11-boot-repair/"`. Run the sync workflow. The catalog and boot guide will then show the correct public video link automatically. Do not use the existing separate INACCESSIBLE_BOOT_DEVICE ID.

### Add future written guides
For each long-form video, create a new article, link it from the blog index, add a companion resource as needed, and map the public video ID to the guide URL in `data/video-overrides.json`. Update sitemap.xml when adding pages. The automated sync does not author or safety-check technical guides.

## Validation performed
- 68 unique public records; 17/17 long-form records map to existing article files.
- Parsed all 25 pages and checked internal links, fragments, resources, canonical URLs and required metadata; no broken local links found.
- Validated sitemap XML, JavaScript syntax, tested download Content-Disposition behavior using the actual Cloudflare worker with mocked assets; tested sync with mocked paginated API results (public/private filtering and preserving verified formats and guide mappings).
- New Word/PDF pages rendered and visually reviewed. No live Google API key or actual GitHub/Cloudflare deployment test was performed. A local browser executable was unavailable, so full rendered desktop/mobile and filter interaction checks remain to be done in the deployment preview.
