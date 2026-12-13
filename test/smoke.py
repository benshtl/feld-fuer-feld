import asyncio, sys
from playwright.async_api import async_playwright

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        errors = []
        for name, vp, mobile in [('mobile', {'width': 390, 'height': 844}, True), ('desktop', {'width': 1280, 'height': 820}, False)]:
            ctx = await b.new_context(viewport=vp, device_scale_factor=2 if mobile else 1, is_mobile=mobile, has_touch=mobile)
            page = await ctx.new_page()
            page.on('console', lambda m: errors.append(f'{name} console {m.type}: {m.text}') if m.type in ('error', 'warning') else None)
            page.on('pageerror', lambda e: errors.append(f'{name} pageerror: {e}'))
            await page.goto('http://localhost:8765/index.html')
            await page.wait_for_timeout(1200)
            await page.screenshot(path=f'/home/claude/shots/home-{name}.png', full_page=False)
            await ctx.close()
        await b.close()
        print('\n'.join(errors) or 'keine Fehler')

asyncio.run(main())
