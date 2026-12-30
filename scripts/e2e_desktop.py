import asyncio, sys, time
from playwright.async_api import async_playwright

URL = "http://localhost:3000"
OUT = "screenshots"

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(
            executable_path="/usr/local/bin/chromium",
            headless=True,
            args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist","--enable-webgl","--disable-dev-shm-usage"],
        )
        ctx = await browser.new_context(viewport={"width":1440,"height":900}, device_scale_factor=1)
        page = await ctx.new_page()
        logs=[]
        page.on("console", lambda m: logs.append(f"[{m.type}] {m.text}"))
        page.on("pageerror", lambda e: logs.append(f"[pageerror] {e}"))
        await page.goto(URL, wait_until="domcontentloaded", timeout=60000)
        await page.wait_for_selector(".intro-overlay", timeout=30000)
        # wait until loader hidden
        for _ in range(90):
            cls = await page.get_attribute(".scene-loading", "class")
            if cls and "is-hidden" in cls: break
            await page.wait_for_timeout(1000)
        await page.wait_for_timeout(2500)
        await page.screenshot(path=f"{OUT}/01-intro.png")
        print("intro shot done")
        # check webgl state
        info = await page.evaluate("""() => {
          const c=document.querySelector('canvas');
          if(!c) return {canvas:false};
          const gl=c.getContext('webgl2')||c.getContext('webgl');
          return {canvas:true, w:c.width, h:c.height, renderer: gl ? gl.getParameter(gl.RENDERER) : null};
        }""")
        print("canvas", info)
        await page.click(".begin-button")
        await page.wait_for_timeout(2000)
        await page.screenshot(path=f"{OUT}/02-awakening.png")
        await page.wait_for_timeout(5500)
        await page.screenshot(path=f"{OUT}/03-explore.png")
        labels = await page.query_selector_all(".ornament-label")
        print("ornament labels", len(labels))
        for i,l in enumerate(labels):
            print(i, await l.is_visible(), await l.bounding_box(), await l.get_attribute("aria-label"))
        g = await page.query_selector(".gift-label"); st = await page.query_selector(".star-label")
        print("gift label", await page.is_visible(".gift-label"), await g.bounding_box() if g else None)
        print("star label", await page.is_visible(".star-label"), await st.bounding_box() if st else None)
        # open first memory
        await page.locator(".ornament-label").nth(0).click(force=True)
        await page.wait_for_selector(".photo-modal", timeout=10000)
        await page.wait_for_timeout(1200)
        await page.screenshot(path=f"{OUT}/04-photo.png")
        print("photo title", await page.inner_text(".photo-modal__title"))
        await page.click(".photo-modal .modal-close")
        await page.wait_for_timeout(900)
        # open gift
        await page.click(".gift-label", force=True)
        await page.wait_for_selector(".letter-modal", timeout=10000)
        await page.wait_for_timeout(1400)
        await page.screenshot(path=f"{OUT}/05-letter.png")
        print("letter title", await page.inner_text(".letter-title"))
        await page.click(".letter-fold-button")
        await page.wait_for_timeout(1400)
        # star
        await page.click(".star-label", force=True)
        await page.wait_for_timeout(4500)
        await page.screenshot(path=f"{OUT}/06-ending.png")
        has_end = await page.query_selector(".ending")
        print("ending?", bool(has_end))
        if has_end:
            print("ending title", (await page.inner_text(".ending__title")).replace("\n"," | "))
        print("--- logs ---")
        for l in logs[-40:]: print(l)
        await browser.close()

asyncio.run(main())
