# Jo-Innovation
Independent, branded discovery directory for the public Jordan Innovation ecosystem. This is not the event organizer's website. The catalog contains headline/link metadata, event listings, speakers and public recording links, and 2026 milestone links extracted from the source. Article and media rights remain with their respective owners.

## Local preview
```sh
python -m http.server 4173 --directory public
```

## Refresh
```sh
pip install -r requirements.txt
python scripts/sync.py
```
The daily GitHub Action runs at 04:00 UTC (07:00 Asia/Amman), retaining the previous archive and failing visibly if parsing or source access fails. The static Render site auto-deploys on changes to main. Source URL: https://jordaninnovation.ai/. The script checks robots.txt and fetches five public HTML pages. It does not fetch full articles or third-party media.

## Render
Create a static site from the main branch, build command `echo "Static site ready"`, publish directory `public`. Set auto-deploy on. Add custom domain jo-innovation.samertall.com, and point its CNAME to the Render service URL. The CSS uses SamerTall's actual gold palette and Sora/Inter typography. Amman hero photo by Yucalyptus, CC0: https://commons.wikimedia.org/wiki/File:Amman_skyline.jpg.
