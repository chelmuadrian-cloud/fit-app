"""Fabrique public/3d/enseigne.webp (l'enseigne du mur) avec sa police, pour qu'elle soit la même partout.
Usage : python3 outils/3d/enseigne.py instrument-sans-latin-wght-normal.woff2
La police vient du paquet npm @fontsource-variable/instrument-sans. Il faut Playwright et Chrome."""
import asyncio, base64, pathlib, sys
from playwright.async_api import async_playwright

ici = pathlib.Path(__file__).parent
b64 = lambda f: base64.b64encode(pathlib.Path(f).read_bytes()).decode()
DESSIN = """async s=>{await document.fonts.load('700 100px E');await document.fonts.load('600 100px E');
const im=new Image();im.src='data:image/svg+xml;base64,'+s;await im.decode();
const c=document.createElement('canvas');c.width=1776;c.height=480;const q=c.getContext('2d');
q.drawImage(im,10,60,330,360);
q.fillStyle='#f4fbfa';q.font='700 148px E';q.fillText('Outils numériques',380,236,1380);
q.fillStyle='#3fd6cd';q.font='600 100px E';q.fillText('www.chelmu.ch',384,372,1380);
return c.toDataURL('image/webp',.9)}"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(channel='chrome')
        g = await b.new_page()
        await g.set_content(f"<style>@font-face{{font-family:E;font-weight:400 700;src:url(data:font/woff2;base64,{b64(sys.argv[1])})}}</style><p style='font-family:E'>x</p>")
        u = await g.evaluate(DESSIN, b64(ici / 'drapeau.svg'))
        (ici.parent.parent / 'public/3d/enseigne.webp').write_bytes(base64.b64decode(u.split(',')[1]))
        await b.close()

asyncio.run(main())
