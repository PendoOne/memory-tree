import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/local/bin/chromium", headless=True, args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist","--enable-webgl","--disable-dev-shm-usage"])
        page = await b.new_page(viewport={"width":1280,"height":800})
        logs=[]
        page.on("console", lambda m: logs.append(f"[{m.type}] {m.text}"))
        page.on("pageerror", lambda e: logs.append(f"[pageerror] {e}"))
        page.on("requestfailed", lambda r: logs.append(f"[reqfail] {r.url} {r.failure}"))
        await page.goto("http://localhost:3000", wait_until="domcontentloaded")
        for i in range(6):
            await page.wait_for_timeout(4000)
            cls = await page.get_attribute(".scene-loading", "class")
            has_canvas = await page.evaluate("() => !!document.querySelector('canvas')")
            print(i, "loader class:", cls, "canvas:", has_canvas)
        for l in logs[-30:]: print(l)
        await page.screenshot(path="screenshots/debug-load.png")
        await b.close()
asyncio.run(main())
