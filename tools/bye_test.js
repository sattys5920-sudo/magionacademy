// 서비스 종료 인사: sh tools/ui_mock.sh /home/user/magionacademy 8822 && node tools/bye_test.js
//   관리자가 bye 를 켜면 → 모두 모여 축하하는 장면 → Cures, Cares, Mentors → 작별 화면(나와 모든 NPC 전신이 웃으며 통통) · 장면은 처음 한 번만, 다시 접속하면 작별 화면만 · 한 번 더 보기 · 끄면 사라져요 (스크린숏 tools/shot_bye_*.png)
const { chromium, devices } = require('playwright'); const fs = require('fs');
const seed = eval('(' + fs.readFileSync(__dirname + '/../tests/ui.spec.js', 'utf8').match(/const seed = (\{.*\});\n/)[1] + ')');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else fail++; console.log(c ? '  ok ' : '  XX ', m); };
(async () => {
  const b = await chromium.launch(), errs = [], p = await (await b.newContext({ ...devices['iPhone 13'] })).newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  await p.addInitScript(s => { window.__seed = s; window.__uid = 'me1'; }, seed); await p.goto('http://localhost:8822/'); await p.waitForFunction(() => window.World && window.__tw, null, { timeout: 30000 }); await p.waitForTimeout(3000);
  for (let k = 0; k < 12; k++){ const bb = await p.$('#stnext'); if (!bb) break; await bb.click(); await p.waitForTimeout(100); }
  const ev = s => p.evaluate(s => __tw.ev(s), s);
  for (let k = 0; k < 40 && await ev('World.cutBusy()'); k++){ await ev(`(document.querySelector('.mqskip')?.click(), 1)`); await p.waitForTimeout(500); }
  ok(await ev(`/서비스 종료 화면 켜기/.test(adminByeHTML())`), '관리자 카드');
  await ev(`F.set(F.ref(db, 'bye'), { on: true, at: 777 })`);
  let busy = false; for (let k = 0; k < 20 && !busy; k++){ await p.waitForTimeout(500); busy = await ev('World.cutBusy()'); }
  ok(busy, '켜자마자 장면이 시작돼요');
  await p.waitForTimeout(9000); await p.screenshot({ path: __dirname + '/shot_bye_scene.png' });
  let card = false; for (let k = 0; k < 40 && !card; k++){ await p.waitForTimeout(500); card = await ev(`!!document.getElementById('endcard')`); }
  ok(card, 'Cures, Cares, Mentors 카드');
  await p.waitForTimeout(9000); await ev(`(document.getElementById('endcard')?.click(), 1)`);
  let fin = false; for (let k = 0; k < 30 && !fin; k++){ await p.waitForTimeout(500); fin = await ev(`!!document.getElementById('byefin')`); }
  ok(fin, '작별 화면');
  await p.waitForTimeout(1200); await p.screenshot({ path: __dirname + '/shot_bye_final.png' });
  ok(await ev(`document.querySelectorAll('#byefin .byef span').length >= 28 && [...document.querySelectorAll('#byefin .byef span')].every(e => e.querySelector('canvas,i'))`), '전신 ' + await ev(`document.querySelectorAll('#byefin .byef span').length`) + ' 명 (나 + NPC)');
  ok(await ev(`!document.querySelector('#byefin .byem') && !!document.querySelector('#byefin .byef span.me canvas')`), '편지 없음 · 내 아바타가 맨 앞');
  ok(await ev(`!document.querySelector('[data-bye="walk"]') && document.querySelectorAll('#byefin [data-bye]').length === 1`), '버튼은 「한 번 더 보기」 하나 (둘러보기 없음)');
  await p.waitForTimeout(4000); ok(await ev(`!!document.getElementById('byefin') && !World.cutBusy()`), '작별 화면이 그대로 남아 있어요');
  await ev(`($('#byefin').remove(), 1)`);
  ok(await ev('me.byeSeen === 777'), '장면 본 것 기록');
  await ev(`(byeShown = 0, byeTry(), 1)`); await p.waitForTimeout(1500);   // 다시 접속한 것처럼
  ok(await ev(`!World.cutBusy() && !!document.getElementById('byefin')`), '다시 접속하면 장면 없이 작별 화면만');
  await ev(`(document.querySelector('[data-bye="again"]').click(), 1)`); await p.waitForTimeout(2500);
  ok(await ev('World.cutBusy()'), '「한 번 더 보기」는 장면부터 다시');
  await ev(`(document.querySelector('.mqskip')?.click(), 1)`);
  for (let k = 0; k < 60 && !(await ev(`!!document.getElementById('byefin')`)); k++){ await ev(`(document.getElementById('endcard')?.click(), 1)`); await p.waitForTimeout(500); }
    await ev(`F.set(F.ref(db, 'bye'), { on: false, at: 778 })`); await p.waitForTimeout(4000);
  ok(await ev(`!World.cutBusy() && !document.getElementById('byefin')`), '끄면 안 나와요');
  ok(!errs.length, '페이지 오류 없음 ' + errs.slice(0, 3));
  console.log(`검사 ${pass + fail}개 · 실패 ${fail}개`); await b.close(); process.exit(fail ? 1 : 0);
})();
