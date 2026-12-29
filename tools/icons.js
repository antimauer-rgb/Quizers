// Renders the PNG icons from logo.svg. Run: node tools/icons.js
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const dir = path.join(__dirname, "..", "assets", "icons");
(async () => {
  const b = await chromium.launch();
  const svg = fs.readFileSync(path.join(dir, "logo.svg"), "utf8");
  for (const [name, size] of [["apple-touch-icon", 180], ["icon-192", 192], ["icon-512", 512], ["favicon-32", 32]]) {
    const p = await b.newPage({ viewport: { width: size, height: size } });
    await p.setContent(`<style>*{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
    await p.screenshot({ path: path.join(dir, `${name}.png`) });
  }
  await b.close();
})();
