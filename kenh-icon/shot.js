const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1024, height: 1024 } });
  await p.goto('file:///home/user/AI-CHATBOT/kenh-icon/icon.html'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
  await p.screenshot({ path: '/home/user/AI-CHATBOT/kenh-icon/icon-1024.png' }); await b.close(); })();
