import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/local/bin/chromium", headless=True, args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist","--enable-webgl","--disable-dev-shm-usage"])
        page = await b.new_page(viewport={"width":1280,"height":800})
        logs=[]
        page.on("console", lambda m: logs.append(f"[{m.type}] {m.text}"))
        page.on("pageerror", lambda e: logs.append(f"[pageerror] {e}"))
        await page.goto("http://localhost:3000", wait_until="domcontentloaded")
        await page.wait_for_selector(".intro-overlay")
        for _ in range(60):
            cls = await page.get_attribute(".scene-loading", "class")
            if cls and "is-hidden" in cls: break
            await page.wait_for_timeout(1000)
        await page.wait_for_timeout(1000)
        await page.click(".begin-button")
        await page.wait_for_timeout(9000)
        print("stage probe:", await page.evaluate("""() => ({
          hud: document.querySelector('.hud-guide')?.className,
          awake: !!document.querySelector('.awakening-caption'),
          firstDisabled: document.querySelector('.ornament-label')?.disabled,
          firstOpacity: getComputedStyle(document.querySelector('.ornament-label')).opacity,
          giftPointer: document.querySelector('.gift-label')?.style.pointerEvents,
        })"""))
        for l in logs[-50:]: print(l)
        await b.close()
asyncio.run(main())
