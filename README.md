# Jo-Innovation
Independent, branded discovery directory for the public Jordan Innovation ecosystem. This is not the event organizer's website. The catalog includes authorized English and Arabic content, source images, event pages, recordings as official links, and the full year-in-review. Article and media rights remain with their respective owners.

## Local preview
```sh
python -m http.server 4173 --directory public
```

## Refresh
```sh
pip install -r requirements.txt
python scripts/sync.py
node scripts/assets.mjs
```
The daily GitHub Action runs at 04:00 UTC (07:00 Asia/Amman), retaining the previous archive and failing visibly if parsing or source access fails. The static Render site auto-deploys on changes to main. Source URL: https://jordaninnovation.ai/. The script checks robots.txt and fetches nine public HTML pages and caches source-hosted images. External article and video links point to their publishers. Forms remain on the official site.

## Render
Create a static site from the main branch, build command `node scripts/assets.mjs`, publish directory `public`. Set auto-deploy on. Add custom domain jo-innovation.samertall.com, and point its CNAME to the Render service URL. The CSS uses SamerTall's actual gold palette and Sora/Inter typography. Amman hero photo by Yucalyptus, CC0: https://commons.wikimedia.org/wiki/File:Amman_skyline.jpg.
