import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/local/bin/chromium", headless=True, args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist","--enable-webgl","--disable-dev-shm-usage"])
        page = await b.new_page(viewport={"width":1280,"height":800})
        await page.goto("http://localhost:3000", wait_until="domcontentloaded")
        await page.wait_for_selector(".intro-overlay")
        for _ in range(60):
            cls = await page.get_attribute(".scene-loading", "class")
            if cls and "is-hidden" in cls: break
            await page.wait_for_timeout(1000)
        await page.click(".begin-button")
        await page.wait_for_timeout(9500)
        info = await page.evaluate("""() => {
          const el = document.querySelector('.ornament-label');
          const chain=[]; let n=el;
          for(let i=0;i<6 && n;i++){ const cs=getComputedStyle(n); chain.push({tag:n.tagName, cls:n.className?.toString().slice(0,80), op:cs.opacity, pe:cs.pointerEvents, vis:cs.visibility, style:n.getAttribute('style')?.slice(0,200)}); n=n.parentElement; }
          return {chain, html: el.outerHTML.slice(0,300), disabled: el.disabled, attr: el.getAttribute('disabled'), rules: [...document.styleSheets].flatMap(ss => { try { return [...ss.cssRules] } catch(e){ return [] } }).filter(r => r.selectorText && el.matches(r.selectorText)).map(r => r.cssText.slice(0,150))};
        }""")
        import json; print(json.dumps({k:v for k,v in info.items() if k!='rules'}, indent=1)[:1200]); print('light', await page.evaluate('() => window.__mt?.lightRef?.current?.value')); print('stage', await page.evaluate('() => window.__mt?.stage'))
        await b.close()
asyncio.run(main())
