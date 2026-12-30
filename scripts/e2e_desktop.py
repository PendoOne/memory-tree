"""
Memory Tree · 桌面端全流程验证（1440×900）

覆盖：初始页 → 点击开始 → 未看完回忆时礼物锁定提示 → 玻璃球刮刮乐（≥60% 自动显现）
→ 全部回忆完成 → 中/EN 切换 → 打开礼物读信 → 许愿框（空愿望禁用）→ 许愿飞向树顶
→ 星星亮起 → 中文结局页 → 分享下载贺卡 PNG → 重播重置。

用法（先启动 http://localhost:3000）：
    python3 scripts/e2e_desktop.py
"""

import asyncio
import os
import time
from playwright.async_api import async_playwright

URL = os.environ.get("MT_URL", "http://localhost:3000")
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "screenshots")
T0 = time.time()

# 合成指针笔迹刮开涂层（无头 SwiftShader 下真实鼠标移动过慢）
SCRATCH_JS = """
() => {
  const cv = document.querySelector('.scratch__canvas');
  if (!cv) return 'no-canvas';
  cv.setPointerCapture = () => {};
  cv.releasePointerCapture = () => {};
  const r = cv.getBoundingClientRect();
  const ev = (type, x, y) => cv.dispatchEvent(new PointerEvent(type, {
    bubbles: true, cancelable: true, clientX: x, clientY: y,
    pointerId: 1, pointerType: 'mouse', isPrimary: true,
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
    await page.wait_for_timeout(400)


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
        ctx = await browser.new_context(viewport={"width": 1440, "height": 900}, accept_downloads=True)
        page = await ctx.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(f"PAGEERR {e}"))
        page.on("console", lambda m: errors.append(f"CONSOLE {m.text}") if m.type == "error" else None)

        await page.goto(URL, wait_until="domcontentloaded", timeout=60000)
        await page.wait_for_selector(".intro-overlay", timeout=30000)
        for _ in range(90):
            cls = await page.get_attribute(".scene-loading", "class")
            if cls and "is-hidden" in cls:
                break
            await page.wait_for_timeout(1000)
        log("scene ready")
        await page.wait_for_timeout(1500)

        # 1. intro (default zh)
        assert "一点点魔法" in await page.inner_text(".intro-line")
        assert "点击开始" in await page.inner_text(".begin-button")
        await page.screenshot(path=f"{OUT}/01-intro-zh.png")
        log("intro ok")

        # 2. begin
        await page.click(".begin-button")
        await page.wait_for_timeout(7600)
        assert await page.locator(".ornament-label").count() == 4
        assert "is-locked" in await page.locator(".gift-label").get_attribute("class")
        assert "is-locked" in await page.locator(".star-label").get_attribute("class")
        log("exploring ok, gift/star locked")

        # 3. locked gift -> hint toast
        await page.locator(".gift-label").click(force=True)
        await page.wait_for_selector(".hint-toast", timeout=5000)
        assert "先看完所有回忆" in await page.inner_text(".hint-toast")
        await page.screenshot(path=f"{OUT}/02-explore-locked.png")
        await page.wait_for_timeout(2600)
        log("locked gift hint ok")

        # 4. all four memories: open -> scratch -> reveal -> close
        titles = await page.locator(".ornament-label__text").all_text_contents()
        for i in range(4):
            await page.evaluate(f"document.querySelectorAll('.ornament-label')[{i}].click()")
            await page.wait_for_function(
                "(t) => document.querySelector('.photo-modal__title')?.textContent === t",
                arg=titles[i], timeout=20000,
            )
            await page.wait_for_timeout(1000)
            if i == 0:
                await page.screenshot(path=f"{OUT}/03-scratch-before.png")
            await page.evaluate(SCRATCH_JS)
            await page.wait_for_timeout(900)
            assert await page.locator(".scratch-meta__done").count() == 1, f"memory {i + 1} not revealed"
            if i == 0:
                canvas = await page.evaluate(
                    "() => { const c = document.querySelector('.scratch__canvas'); return c ? c.hidden : null; }"
                )
                assert canvas is not False, "scratch canvas should fade out after reveal"
                await page.screenshot(path=f"{OUT}/04-scratch-after.png")
            await close_photo(page)
            log(f"memory {i + 1} revealed; progress:", (await page.inner_text(".hud-progress")).replace("\n", " "))

        # 5. gift unlocked, star still locked
        assert "is-locked" not in await page.locator(".gift-label").get_attribute("class")
        assert "is-locked" in await page.locator(".star-label").get_attribute("class")
        await page.screenshot(path=f"{OUT}/05-all-memories.png")

        # 6. language toggle
        await page.locator(".hud-button--lang").click()
        await page.wait_for_timeout(500)
        assert "MEMORIES" in await page.inner_text(".hud-progress")
        await page.locator(".hud-button--lang").click()
        await page.wait_for_timeout(400)
        assert "回忆" in await page.inner_text(".hud-progress")
        log("language toggle ok")

        # 7. open gift -> letter -> close -> wish modal appears
        await page.locator(".gift-label").click(force=True)
        await page.wait_for_selector(".letter-modal", timeout=12000)
        await page.wait_for_timeout(1300)
        await page.screenshot(path=f"{OUT}/06-letter.png")
        await page.evaluate("document.querySelector('.letter-fold-button').click()")
        await page.wait_for_selector(".wish-modal", timeout=12000)
        await page.wait_for_timeout(900)
        assert await page.locator(".wish-modal__submit").is_disabled()
        assert await page.locator(".wish-modal__input").get_attribute("placeholder") == "写下你的愿望"
        await page.screenshot(path=f"{OUT}/07-wish-empty.png")
        log("wish modal ok (empty disabled)")

        # 8. submit wish -> flying -> star -> ending
        await page.fill(".wish-modal__input", "希望新的一年，我们都被温柔的灯光照亮。")
        assert not await page.locator(".wish-modal__submit").is_disabled()
        await page.screenshot(path=f"{OUT}/08-wish-typed.png")
        await page.evaluate("document.querySelector('.wish-modal__submit').click()")
        await page.wait_for_timeout(350)
        assert await page.locator(".flying-wish").count() == 1
        await page.screenshot(path=f"{OUT}/09-flying.png")
        await page.wait_for_selector(".ending", timeout=30000)
        await page.wait_for_timeout(2600)
        ending = await page.inner_text(".ending")
        assert "生日快乐" in ending and "Emma" in ending and "爱你的" in ending and "Alex" in ending
        assert await page.locator(".ending__foot").count() == 0  # no watermark footer
        await page.screenshot(path=f"{OUT}/10-ending-zh.png")
        log("ending ok")

        # 9. share -> PNG download
        async with page.expect_download(timeout=25000) as dl:
            await page.locator(".ending__button--primary").click()
        d = await dl.value
        assert d.suggested_filename == "Memory-Tree-Emma.png"
        await d.save_as(f"{OUT}/wish-card-desktop.png")
        await page.wait_for_timeout(400)
        assert "已保存" in await page.inner_text(".ending__button--primary")
        log("share card download ok")

        # 10. replay
        await page.locator(".ending__button--ghost").click()
        await page.wait_for_timeout(1500)
        assert await page.locator(".intro-overlay").count() == 1
        log("replay ok")
        assert not errors, errors[:5]
        log("ALL DESKTOP CHECKS PASSED")
        await browser.close()


if __name__ == "__main__":
    asyncio.run(main())
