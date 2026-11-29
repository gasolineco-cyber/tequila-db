import asyncio, sys
from pathlib import Path
from playwright.async_api import async_playwright
svg = Path("src/icon.svg").read_text()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page()
        for name, size, radius in [("icon-512",512,0),("icon-maskable-512",512,0),("icon-192",192,0),("apple-touch-icon",180,0)]:
            await pg.set_viewport_size({"width":size,"height":size})
            await pg.set_content(f'<html><body style="margin:0">{svg.replace("<svg ", f"<svg width=\"{size}\" height=\"{size}\" ",1)}</body></html>')
            await pg.screenshot(path=f"src/icons/{name}.png", omit_background=False)
        await b.close()
asyncio.run(main())
