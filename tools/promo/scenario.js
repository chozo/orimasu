// 「すみません、降ります！」告知動画の台本。
// ネタバレ禁止: 最終駅（両国）の中身は映さない・書かない。遊ぶのは新宿〜浅草橋の4駅まで。
// 操作はゲームの画面のスティックと「押す」ボタンと同じ状態（__game.stick / press）を通す。

export const config = {
  slug: 'orimasu',
  url: 'https://game.chozo.net/orimasu/',
  orientation: 'portrait',
  game: { width: 390, height: 693 },
  serveDir: 'dist',
  gamePath: '/',
  music: { file: 'tools/promo/bgm.wav', volume: 0.04 },
};

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// 自動操作。'smart' は波の逆側に回り、波の切れ目に押す（sim-test.mjs の timed と同じ考え方）。
// 'hold' は押しっぱなしで正面へ（息切れして乗り過ごす）。
function decide(s, mode) {
  if (mode === 'hold') return { x: clamp(-s.x * 4, -1, 1), z: -1, push: true };
  const target = s.z > 0 && s.wave > 0.25 ? (s.waveX < 0 ? 0.46 : -0.46) : 0;
  return { x: clamp((target - s.x) * 4, -1, 1), z: -1, push: s.wave < 0.3 && s.stamina > 0.1 };
}

// 決まった間隔で状態を見て操作する。gameDt は操作を決め直す間隔（ゲーム内の秒）。
async function drive(p, mode, { speed = 1, record = true, until, gameDt = 1 / 30, max = 30 } = {}) {
  let spent = 0;
  for (;;) {
    const s = await p.state();
    if (until ? until(s) : s.mode !== 'play' && s.mode !== 'arrival') return s;
    if (spent > max) return s;
    if (s.mode === 'play') {
      const u = decide(s, mode);
      await p.call('stick', u.x, u.z);
      await p.call('press', u.push);
    } else await p.call('release');
    if (record) await p.wait(gameDt / speed);
    else await p.skip(gameDt);
    spent += gameDt;
  }
}

export default async function scenario(p) {
  await p.seed(1);
  let lastShove = -9;
  const shout = ['すみません！', '降りまーす！', '通してー！'];
  let shoutAt = 0;
  p.on('shove', () => {
    if (p.time - lastShove < 1.1) return;
    lastShove = p.time;
    p.fx(shout[shoutAt++ % shout.length], { x: 0.5, y: 0.6, size: 58, dur: 0.75, rot: shoutAt % 2 ? -7 : 6 });
    p.shake(5, 0.18);
  });

  // ---- 0〜2.5秒 つかみ: 秋葉原、人波を押し分けてドアを抜ける瞬間をスローで ----
  await p.call('goto', 3);
  await drive(p, 'smart', { record: false, until: (s) => s.mode === 'play' && s.z < 0.5 });
  p.zoom(1.3, 0.01, { x: 0.5, y: 0.5 });
  p.speed(0.5, { badge: false });
  p.caption('満員電車から…', { y: 0.16, dur: 1.4, size: 50 });
  await drive(p, 'smart', { speed: 0.5, until: (s) => s.mode !== 'play' || s.z < -0.35, max: 3 });
  p.speed(1);
  p.flash({ dur: 0.3 });
  p.fx('降ります！', { x: 0.5, y: 0.45, size: 92, dur: 1.0 });
  p.zoom(1, 0.35);
  await drive(p, 'smart', { max: 0.6 });

  // ---- 2.5〜6秒 タイトル ----
  await p.call('home');
  p.title({ title: 'すみません、\n降ります！', sub: '人波を押し分けて\nホームに降りろ！', dur: 2.7 });
  await p.wait(2.8);

  // ---- 新宿: 操作の説明 ----
  await p.call('start');
  p.caption('ドラッグで移動\n長押しで押し分け！', { y: 0.2, dur: 2.6, size: 44 });
  p.on('won', () => { p.flash({ dur: 0.25, strength: 0.7 }); p.caption('降りられた！', { y: 0.2, size: 60, dur: 1.2 }); });
  p.speed(1.5, { badge: false });
  await drive(p, 'smart', { speed: 1.5 });
  p.speed(1);
  await p.wait(0.7);

  // ---- 御茶ノ水: 押しっぱなしで息切れ → 乗り過ごす ----
  p.off('won');
  await p.call('next');
  await p.skip(0.5);
  p.caption('押しっぱなしだと…', { y: 0.2, dur: 1.8 });
  await drive(p, 'hold', { speed: 1.25, until: (s) => s.cooldown > 0 || s.mode !== 'play' && s.mode !== 'arrival' });
  p.fx('息切れ！', { x: 0.5, y: 0.55, size: 76, dur: 1.0, color: '#ff7758' });
  await drive(p, 'hold', { speed: 1.25, max: 1.0 });
  p.speed(6);
  p.on('lost', () => { p.shake(14, 0.4); p.caption('乗り過ごした…', { y: 0.2, size: 56, dur: 1.4, color: '#ffd2c4' }); });
  await drive(p, 'hold', { speed: 6, gameDt: 0.2 });
  p.speed(1);
  await p.wait(1.1);
  p.off('lost');

  // ---- 御茶ノ水 再挑戦: 力を抜いて波の切れ目に押す ----
  await p.call('retry');
  await p.skip(0.6);
  p.caption('力を抜いて\n波の切れ目に押す！', { y: 0.2, dur: 2.2, size: 46 });
  p.on('won', () => { p.flash({ dur: 0.25, strength: 0.7 }); p.caption('降りられた！', { y: 0.2, size: 60, dur: 1.2 }); });
  p.speed(2);
  await drive(p, 'smart', { speed: 2 });
  p.speed(1);
  await p.wait(0.6);
  p.off('won');

  // ---- 秋葉原は撮らずに進める ----
  await p.call('next');
  await drive(p, 'smart', { record: false });

  // ---- 浅草橋: どんどん混む → クリア ----
  // クリア後の結果画面のヒントは最終駅の中身に触れるので、動画では隠す
  await p.eval((_, win) => { const st = win.document.createElement('style'); st.textContent = '#tip{visibility:hidden}'; win.document.head.append(st); });
  await p.call('next');
  await p.skip(0.6);
  p.caption('駅が進むほど\n大混雑！', { y: 0.2, dur: 2.0, size: 48 });
  p.on('wave', () => p.fx('乗ってくる！', { x: 0.5, y: 0.33, size: 50, dur: 0.7, color: '#ff9a7a' }));
  p.on('won', () => {
    p.flash({ dur: 0.35 });
    p.shake(10, 0.3);
    p.fx('やった！', { x: 0.5, y: 0.42, size: 96, dur: 1.2 });
  });
  p.speed(1.6);
  await drive(p, 'smart', { speed: 1.6 });
  p.speed(1);
  p.off('wave');
  await p.wait(1.4);

  // ---- エンドカード ----
  p.endCard({ title: 'すみません、\n降ります！', sub: '全5駅、降りきれるか！？', cta: '今すぐ遊べる！' });
  await p.wait(3);
}
