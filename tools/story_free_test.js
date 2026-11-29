// 마지막 날 이야기 제한 풀기 (storyFree): sh tools/ui_mock.sh /home/user/magionacademy 8822 && node tools/story_free_test.js
//   서브: 날씨 · 시간대 · 하루 한 번 없이 하트 이야기가 열리고 · 대화 · 선물도 여러 번 · 메인: 하루 3 단계 · 송출 · 달 기다리기 없이 · story/free = false 면 원래대로
const { chromium, devices } = require('playwright'); const fs = require('fs');
const seed = eval('(' + fs.readFileSync(__dirname + '/../tests/ui.spec.js', 'utf8').match(/const seed = (\{.*\});\n/)[1] + ')');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else fail++; console.log(c ? '  ok ' : '  XX ', m); };
(async () => {
  const b = await chromium.launch(), errs = [], p = await (await b.newContext({ ...devices['iPhone 13'] })).newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  await p.addInitScript(s => { window.__seed = s; window.__uid = 'me1'; }, seed); await p.goto('http://localhost:8822/'); await p.waitForFunction(() => window.World && window.__tw, null, { timeout: 30000 }); await p.waitForTimeout(3000);
  for (let k = 0; k < 12; k++){ const bb = await p.$('#stnext'); if (!bb) break; await bb.click(); await p.waitForTimeout(100); }
  const ev = s => p.evaluate(s => __tw.ev(s), s);
  for (let k = 0; k < 40 && await ev('World.cutBusy()'); k++){ await ev(`(document.querySelector('.mqskip')?.click(), 1)`); await p.waitForTimeout(500); }
  ok(await ev('storyFree === true'), '기본은 풀림');
  // 서브: 날씨 조건이 있는 하트 이야기를 찾아서 다른 날씨로
  const pick = JSON.parse(await ev(`(async () => { for (const n of npcAll()) for (let k = 1; k <= 10; k++){ const e = await npcEvent(n.id, k); const c = e && e.conditions || {}; if (c.weather && c.weather.length && !(c.after || []).length && !c.story){ return JSON.stringify({ id: n.id, k, w: c.weather, t: c.time || [], mh: c.minHeart || k }); } } return 'null'; })()`));
  ok(!!pick, '날씨 조건 하트 이야기 ' + JSON.stringify(pick));
  if (pick){
    const other = ['clear', 'rain', 'fog', 'snow'].find(w => !pick.w.includes(w));
    await ev(`(() => { const st = npcSt('${pick.id}'); st.seen = Object.fromEntries(Array.from({ length: ${pick.k - 1} }, (_, i) => [i + 1, 'ok'])); st.ev = todayKey(); st.evDay = todayKey(); npcSt('${pick.id}').a = ${pick.mh} * 100; wxForce = '${other}'; return 1; })()`);
    ok(await ev(`!!evCond('${pick.id}') && evCond('${pick.id}').k === ${pick.k}`), `날씨가 「${other}」 · 오늘 이미 하나 봤어도 ♥${pick.k} 열림`);
    await ev(`(storyFree = false, 1)`);
    ok(await ev(`!evCond('${pick.id}')`), '제한을 되돌리면 안 열림 (원래대로)');
    await ev(`(storyFree = true, 1)`);
  }
  // 대화 · 선물 여러 번
  const nid = await ev(`npcAll().find(n => n.id === 'nabi') ? 'nabi' : npcAll()[0].id`);
  const a0 = await ev(`npcSt('${nid}').a || 0`);
  await ev(`(npcMenu(npcGet('${nid}')), 1)`); await p.waitForTimeout(300);
  for (let k = 0; k < 3; k++){ await ev(`(document.querySelector('#npcui [data-nx="talk"]')?.click(), 1)`); await p.waitForTimeout(300); }
  const a1 = await ev(`npcSt('${nid}').a || 0`);
  ok(a1 - a0 >= 90, `대화 세 번 → 호감 +${a1 - a0}`);
  ok(await ev(`!/오늘 함/.test(document.getElementById('npcui').textContent)`), '「오늘 함」 표시 없음');
  // 메인
  await ev(`(me.mq = me.mq || {}, me.mq.dd = { d: todayKey(), n: 9 }, 1)`);
  ok(await ev('!mqDayFull()'), '메인: 하루 3 단계 제한 없음');
  ok(await ev(`mqObjState({ type: 'wait_moon', moon: 'full' }, 0).done`), '메인: 보름달 기다리기 없이');
  await ev(`(mqRel = 0, me.mq = { q: null, st: 0, ph: '', prog: {}, done: {} }, MQ.loaded && mqTick(), 1)`); await p.waitForTimeout(500);
  ok(await ev(`me.mq.q === MQ.list[0]`), '메인: 관리자가 송출 안 해도 다음 의뢰가 와요 → ' + await ev('me.mq.q'));
  ok(await ev(`/이야기 제한 풀기/.test(adminByeHTML())`), '관리자 카드');
  ok(!errs.length, '페이지 오류 없음 ' + errs.slice(0, 3));
  console.log(`검사 ${pass + fail}개 · 실패 ${fail}개`); await b.close(); process.exit(fail ? 1 : 0);
})();
