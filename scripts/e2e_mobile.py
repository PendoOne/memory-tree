import asyncio
from playwright.async_api import async_playwright

URL = "http://localhost:3000"
OUT = "screenshots"


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(
            executable_path="/usr/local/bin/chromium",
            headless=True,
            args=["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader",
                  "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist",
                  "--enable-webgl", "--disable-dev-shm-usage"],
        )
        ctx = await browser.new_context(
            viewport={"width": 390, "height": 844},
            device_scale_factor=2,
            is_mobile=True,
            has_touch=True,
        )
        page = await ctx.new_page()
        logs = []
        page.on("console", lambda m: logs.append(f"[{m.type}] {m.text}"))
        page.on("pageerror", lambda e: logs.append(f"[pageerror] {e}"))
        await page.goto(URL, wait_until="domcontentloaded", timeout=60000)
        await page.wait_for_selector(".intro-overlay", timeout=30000)
        for _ in range(120):
            cls = await page.get_attribute(".scene-loading", "class")
            if cls and "is-hidden" in cls:
                break
            await page.wait_for_timeout(1000)
        await page.wait_for_timeout(2500)
        await page.screenshot(path=f"{OUT}/m01-intro.png")
        print("intro shot done")

        await page.locator(".begin-button").tap()
        await page.wait_for_timeout(8500)
        await page.screenshot(path=f"{OUT}/m02-explore.png")

        for sel in [".ornament-label", ".gift-label", ".star-label"]:
            els = await page.query_selector_all(sel)
            for i, el in enumerate(els):
                box = await el.bounding_box()
                print(sel, i, await el.is_visible(), box)

        # photo
        await page.locator(".ornament-label").nth(0).tap(force=True)
        await page.wait_for_selector(".photo-modal", timeout=10000)
        await page.wait_for_timeout(2800)
        await page.screenshot(path=f"{OUT}/m03-photo.png")
        print("photo title", await page.inner_text(".photo-modal__title"))
        await page.locator(".photo-modal .modal-close").tap(force=True)
        await page.wait_for_timeout(900)

        # gift + letter
        await page.wait_for_timeout(800)
        await page.locator(".gift-label").tap()
        await page.wait_for_selector(".letter-modal", timeout=10000)
        await page.wait_for_timeout(2800)
        await page.screenshot(path=f"{OUT}/m04-letter.png")
        print("letter title", await page.inner_text(".letter-modal"))
        await page.locator(".letter-fold-button").tap()
        await page.wait_for_timeout(2500)
        print("after letter close: letter modal", await page.locator(".letter-modal").count(), "gift label", await page.locator(".gift-label").count())
        # star
        await page.locator(".star-label").tap(force=True)
        await page.wait_for_timeout(9000)
        print("ending count", await page.locator(".ending").count())
        await page.screenshot(path=f"{OUT}/m05-ending.png")
        await page.screenshot(path=f"{OUT}/m05-ending.png")
        print("ending", (await page.inner_text(".ending"))[:120].replace("\n", " | "))

        overflow = await page.evaluate("document.documentElement.scrollWidth - window.innerWidth")
        print("horizontal overflow px:", overflow)
        print("--- logs ---")
        for l in logs:
            if "Clock" not in l and "PCFSoft" not in l:
                print(l)
        await browser.close()


asyncio.run(main())