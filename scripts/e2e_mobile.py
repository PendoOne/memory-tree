"""
Memory Tree · 移动端触屏全流程验证（390×844，dsf 2，has_touch）

覆盖：初始页语言切换（zh→EN→zh）→ 点击开始 → 真实 tap 打开玻璃球 + 刮开回忆
→ 刮完 4 个回忆 → 礼物解锁 → 读信并滚动信纸 → 许愿框 → 许愿飞向树顶 → 结局页
→ 分享贺卡下载 → 无横向溢出。

用法（先启动 http://localhost:3000）：
    python3 scripts/e2e_mobile.py
"""

import asyncio
import os
import time
from playwright.async_api import async_playwright

URL = os.environ.get("MT_URL", "http://localhost:3000")
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "screenshots")
T0 = time.time()

SCRATCH_JS = """
() => {
  const cv = document.querySelector('.scratch__canvas');
  if (!cv) return 'no-canvas';
  cv.setPointerCapture = () => {};
  cv.releasePointerCapture = () => {};
  const r = cv.getBoundingClientRect();
  const ev = (type, x, y) => cv.dispatchEvent(new PointerEvent(type, {
    bubbles: true, cancelable: true, clientX: x, clientY: y,
    pointerId: 1, pointerType: 'touch', isPrimary: true,
  }));
  const rows = 10;
  ev('pointerdown', r.left + r.width * 0.06, r.top + r.height * 0.08);
  for (let i = 0; i < rows; i++) {
    const y = r.top + r.height * (0.08 + 0.84 * i / (rows - 1));
    const xs = i % 2 === 0
      ? [r.left + r.width * 0.06, r.left + r.width * 0.94]
      : [r.left + r.width * 0.94, r.left + r.width * 0.06];
    for (let k = 0; k <= 10; k++) ev('pointermove', xs[0] + (xs[1] - xs[0]) * k / 10, y);
  }
  ev('pointerup', r.left + r.width * 0.5, r.top + r.height * 0.5);
  return 'ok';
}
"""


def log(*a):
    print(f"[{time.time() - T0:5.1f}s]", *a, flush=True)


async def close_photo(page):
    await page.evaluate("document.querySelector('.scratch-close').click()")
    await page.wait_for_function(
        "document.querySelectorAll('.photo-modal--scratch').length === 0", timeout=20000
    )
    await page.wait_for_timeout(350)


async def main():
    os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as p:
        browser = await p.chromium.launch(
            executable_path=os.environ.get("MT_CHROME", "/usr/local/bin/chromium"),
            headless=True,
            args=[
                "--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader",
                "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist",
                "--enable-webgl", "--disable-dev-shm-usage",
            ],
        )
        ctx = await browser.new_context(
            viewport={"width": 390, "height": 844},
            device_scale_factor=2,
            is_mobile=True,
            has_touch=True,
            accept_downloads=True,
        )
        page = await ctx.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(f"PAGEERR {e}"))

        await page.goto(URL, wait_until="domcontentloaded", timeout=60000)
        await page.wait_for_selector(".intro-overlay", timeout=30000)
        for _ in range(90):
            cls = await page.get_attribute(".scene-loading", "class")
            if cls and "is-hidden" in cls:
                break
            await page.wait_for_timeout(1000)
        log("scene ready")
        await page.wait_for_timeout(1200)
        await page.screenshot(path=f"{OUT}/m01-intro.png")

        # language toggle works on the intro itself
        await page.locator(".hud-button--lang").tap(force=True)
        await page.wait_for_timeout(400)
        assert "CLICK TO BEGIN" in await page.inner_text(".begin-button")
        assert await page.locator(".intro-overlay").count() == 1
        await page.locator(".hud-button--lang").tap(force=True)
        await page.wait_for_timeout(300)
        log("intro language toggle ok")

        await page.locator(".begin-button").tap(force=True)
        await page.wait_for_timeout(7400)
        assert await page.locator(".ornament-label").count() == 4
        await page.screenshot(path=f"{OUT}/m02-explore.png")
        titles = await page.locator(".ornament-label__text").all_text_contents()
        log("exploring ok; titles:", titles)

        # memory 1: real tap + touch scratch
        await page.locator(".ornament-label").nth(0).tap(force=True)
        await page.wait_for_selector(".photo-modal--scratch", timeout=12000)
        await page.wait_for_timeout(1300)
        await page.screenshot(path=f"{OUT}/m03-scratch-before.png")
        await page.evaluate(SCRATCH_JS)
        await page.wait_for_timeout(1000)
        assert await page.locator(".scratch-meta__done").count() == 1
        await page.screenshot(path=f"{OUT}/m04-scratch-after.png")
        await close_photo(page)

        # memories 2-4: open via DOM click (headless slow), wait for matching title, scratch
        for i in range(1, 4):
            await page.evaluate(f"document.querySelectorAll('.ornament-label')[{i}].click()")
            await page.wait_for_function(
                "(t) => document.querySelector('.photo-modal__title')?.textContent === t",
                arg=titles[i], timeout=20000,
            )
            await page.wait_for_timeout(900)
            await page.evaluate(SCRATCH_JS)
            await page.wait_for_timeout(750)
            assert await page.locator(".scratch-meta__done").count() == 1
            await close_photo(page)
            log(f"memory {i + 1} revealed;", (await page.inner_text(".hud-progress")).replace("\n", " "))

        assert "is-locked" not in await page.locator(".gift-label").get_attribute("class")
        assert "is-locked" in await page.locator(".star-label").get_attribute("class")
        await page.screenshot(path=f"{OUT}/m05-all-memories.png")

        # gift -> letter (scrollable) -> close -> wish modal
        await page.evaluate("document.querySelector('.gift-label').click()")
        await page.wait_for_selector(".letter-modal", timeout=15000)
        await page.wait_for_timeout(1400)
        sc = await page.evaluate(
            "() => { const p = document.querySelector('.letter-paper'); return {sh: p.scrollHeight, ch: p.clientHeight}; }"
        )
        assert sc["sh"] > sc["ch"], f"letter should be scrollable on mobile: {sc}"
        await page.screenshot(path=f"{OUT}/m06-letter.png")
        await page.evaluate("document.querySelector('.letter-paper').scrollTop = 480")
        await page.wait_for_timeout(400)
        assert await page.evaluate("document.querySelector('.letter-paper').scrollTop") > 100
        await page.screenshot(path=f"{OUT}/m07-letter-scrolled.png")
        await page.evaluate("document.querySelector('.letter-fold-button').click()")
        await page.wait_for_selector(".wish-modal", timeout=15000)
        await page.wait_for_timeout(900)
        assert await page.locator(".wish-modal__submit").is_disabled()
        await page.screenshot(path=f"{OUT}/m08-wish.png")
        log("letter scroll + wish modal ok")

        await page.fill(".wish-modal__input", "愿每一年的冬天，都有金色的灯和你在身边。")
        await page.wait_for_timeout(400)
        assert not await page.locator(".wish-modal__submit").is_disabled()
        await page.evaluate("document.querySelector('.wish-modal__submit').click()")
        await page.wait_for_timeout(300)
        await page.screenshot(path=f"{OUT}/m09-flying.png")
        await page.wait_for_selector(".ending", timeout=35000)
        await page.wait_for_timeout(2600)
        ending = await page.inner_text(".ending")
        assert "生日快乐" in ending and "Emma" in ending
        ov = await page.evaluate(
            "() => ({sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth})"
        )
        assert ov["sw"] <= ov["cw"] + 1, f"horizontal overflow: {ov}"
        await page.screenshot(path=f"{OUT}/m10-ending.png")
        log("ending ok; no overflow")

        async with page.expect_download(timeout=25000) as dl:
            await page.locator(".ending__button--primary").tap(force=True)
        d = await dl.value
        assert d.suggested_filename == "Memory-Tree-Emma.png"
        await d.save_as(f"{OUT}/wish-card-mobile.png")
        log("share download ok")
        assert not errors, errors[:5]
        log("ALL MOBILE CHECKS PASSED")
        await browser.close()


if __name__ == "__main__":
    asyncio.run(main())
