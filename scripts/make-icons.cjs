// Renders the app icon PNGs with headless Chromium: node scripts/make-icons.cjs
const { chromium } = require('playwright');
const path = require('path');
const C = ['#ff5a36', '#ffb703', '#2bb673', '#1e88e5', '#8e5cf6', '#ff4f9a'];
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  for (const s of [180, 192, 512]) {
    await p.setViewportSize({ width: s, height: s });
    await p.setContent(`<body style="margin:0"><canvas id=c width=${s} height=${s}></canvas><script>{
      const g=c.getContext('2d'),s=${s},C=${JSON.stringify(C)};
      g.fillStyle='#fff7ef';g.fillRect(0,0,s,s);
      const cx=s/2,cy=s*0.54,r=s*0.34;
      C.forEach((col,i)=>{const a=-Math.PI/2+i*Math.PI/3-Math.PI/6;g.beginPath();g.moveTo(cx,cy);g.arc(cx,cy,r,a,a+Math.PI/3);g.closePath();g.fillStyle=col;g.fill();g.strokeStyle='#fff';g.lineWidth=s*0.012;g.stroke();});
      g.beginPath();g.arc(cx,cy,r,0,7);g.lineWidth=s*0.03;g.strokeStyle='#fff';g.stroke();
      g.beginPath();g.arc(cx,cy,r*0.16,0,7);g.fillStyle='#fff';g.fill();
      g.beginPath();g.arc(cx,cy,r*0.08,0,7);g.fillStyle='#1d1a1f';g.fill();
      g.beginPath();g.moveTo(cx-s*0.07,cy-r-s*0.07);g.lineTo(cx+s*0.07,cy-r-s*0.07);g.lineTo(cx,cy-r+s*0.06);g.closePath();g.fillStyle='#1d1a1f';g.fill();
    }</script></body>`);
    await p.waitForTimeout(150);
    await p.locator('#c').screenshot({ path: path.join(__dirname, '..', 'icons', `icon-${s}.png`) });
  }
  await b.close();
})();
