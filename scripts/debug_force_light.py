import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/local/bin/chromium", headless=True, args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist","--enable-webgl","--disable-dev-shm-usage"])
        page = await b.new_page(viewport={"width":1440,"height":900})
        logs=[]
        page.on("console", lambda m: logs.append(f"[{m.type}] {m.text}"))
        page.on("pageerror", lambda e: logs.append(f"[pageerror] {e}"))
        await page.goto("http://localhost:3000", wait_until="domcontentloaded")
        await page.wait_for_selector(".intro-overlay")
        for _ in range(90):
            cls = await page.get_attribute(".scene-loading", "class")
            if cls and "is-hidden" in cls: break
            await page.wait_for_timeout(1000)
        await page.wait_for_timeout(1500)
        await page.screenshot(path="screenshots/01-intro.png")
        await page.click(".begin-button")
        await page.wait_for_timeout(3000)
        await page.evaluate("() => { if(window.__mt) window.__mt.lightRef.current.value = 1; }")
        await page.wait_for_timeout(4000)
        await page.evaluate("() => { if(window.__mt) window.__mt.lightRef.current.value = 1; }")
        await page.wait_for_timeout(2000)
        await page.screenshot(path="screenshots/03b-light-forced.png")
        print("light", await page.evaluate("() => window.__mt?.lightRef?.current?.value"))
        for l in logs[-10:]: print(l)
        await b.close()
asyncio.run(main())
