// OGP 画像（public/ogp.png, 1200×630）を作り、favicon とあわせて dist/ へコピーする。
// 背景は tools/ogp/scene.html が、ゲームと同じ sim・scene・render で描く両国駅の場面。
// 初期配置と操作を固定しているので、毎回同じ絵になる。実行: npm run ogp
import {chromium} from 'playwright-core';
import {createServer} from 'node:http';
import {readFileSync,copyFileSync,mkdirSync} from 'node:fs';
import {extname,join,normalize} from 'node:path';

const root=process.cwd();
const types={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png'};
const server=createServer((req,res)=>{
  const path=normalize(decodeURIComponent(new URL(req.url,'http://x').pathname)).replace(/^\/+/,'');
  let body;
  try{body=readFileSync(join(root,path))}catch{res.writeHead(404);res.end();return}
  res.writeHead(200,{'content-type':types[extname(path)]||'application/octet-stream'});res.end(body);
}).listen(0,'127.0.0.1');
await new Promise(r=>server.once('listening',r));
const base='http://127.0.0.1:'+server.address().port;

const W=1200,H=630;
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:W,height:H}});
  await page.goto(base+'/tools/ogp/scene.html?stage=5&seed=1&seconds=3.2');
  const shot=await page.waitForFunction(()=>window.__shot).then(h=>h.jsonValue());
  const scene=await page.screenshot();
  const icon=readFileSync('public/favicon.svg','base64');
  const card=await browser.newPage({viewport:{width:1200,height:630}});
  await card.setContent(CARD(scene.toString('base64'),icon,shot));
  await card.evaluate(()=>document.fonts.ready);
  await card.screenshot({path:'public/ogp.png'});
  await card.setContent(`<body style="margin:0;background:#fff">${[16,32,64].map(s=>`<img width="${s}" style="margin:4px" src="data:image/svg+xml;base64,${icon}">`).join('')}`);
  await card.screenshot({path:'node_modules/icon-check.png',clip:{x:0,y:0,width:140,height:80}});
}finally{await browser.close();server.close()}
mkdirSync('dist',{recursive:true});
for(const f of ['favicon.svg','ogp.png'])copyFileSync(join('public',f),join('dist',f));
console.log('public/ogp.png と favicon.svg を作り、dist/ にコピーしました');

function CARD(scene,icon,shot){
  const dx=300,[px,py,sz]=shot.player;   // 場面を右へずらし、左に文字を置く
  return `<style>
body{margin:0;width:1200px;height:630px;overflow:hidden;position:relative;color:#fffaf0;
 font-family:"Hiragino Sans","Hiragino Kaku Gothic ProN",sans-serif;background:#132332;--ink:#132332;--yellow:#ffcf29}
.scene{position:absolute;left:${dx}px;top:0;width:1200px;filter:saturate(1.08)}
.panel{position:absolute;inset:0;background:linear-gradient(100deg,#132332 0 37%,#132332e6 47%,#13233200 62%)}
.logo{position:absolute;left:50px;top:60px;transform:rotate(-5deg) skew(-5deg);transform-origin:30% 60%}
.line-id{width:fit-content;background:var(--yellow);border:3px solid var(--ink);box-shadow:0 3px var(--ink);color:var(--ink);
 font-size:27px;font-weight:900;padding:7px 18px;line-height:1;letter-spacing:.08em;border-radius:6px;margin:0 0 14px 8px}
h1{margin:0;font-weight:900;font-size:86px;line-height:1.02;letter-spacing:-.07em;paint-order:stroke fill;
 -webkit-text-stroke:.12em var(--ink);text-shadow:.032em .095em var(--ink),.06em .14em #0e1c2e99}
h1 b{display:block;font-size:1.36em;color:var(--yellow);margin-left:.12em;letter-spacing:-.08em}
.how{position:absolute;left:58px;top:420px;font-size:33px;font-weight:900;line-height:1.45;
 text-shadow:0 3px 0 var(--ink)}
.how em{font-style:normal;color:var(--yellow)}
footer{position:absolute;left:60px;bottom:34px;font:800 26px "Helvetica Neue",Arial,sans-serif;letter-spacing:.02em;color:#b9cad6;
 display:flex;align-items:center;gap:14px}
footer img{width:44px;height:44px;border-radius:10px;box-shadow:0 0 0 3px #fffaf0}
.hero{position:absolute;left:${px+dx}px;top:${py-sz*.075}px;transform:translate(-50%,-100%);display:grid;justify-items:center;gap:3px;
 filter:drop-shadow(0 3px 1px #1b2932b3)}
.hero span{background:var(--yellow);border:3px solid var(--ink);color:var(--ink);font-weight:900;font-size:26px;line-height:1;padding:7px 13px 8px;border-radius:14px}
.hero svg{width:34px;fill:var(--yellow);stroke:var(--ink);stroke-width:3;stroke-linejoin:round}
.sumo{position:absolute;right:28px;top:24px;transform:rotate(4deg);background:#af3129;border:3px solid var(--ink);box-shadow:0 4px var(--ink);
 color:#fffaf0;font-weight:900;font-size:28px;padding:8px 16px;border-radius:12px}
</style>
<img class="scene" src="data:image/png;base64,${scene}"><div class="panel"></div>
<div class="hero"><span>あなた</span><svg viewBox="0 0 32 22"><path d="M2 3h28L16 19z"/></svg></div>
<div class="sumo">両国では力士が乗ってくる！</div>
<section class="logo"><div class="line-id">全5駅　新宿発・両国行き</div><h1>すみません、<b>降ります！</b></h1></section>
<p class="how">満員電車の奥から<br><em>人波を押し分けて</em>ホームへ！</p>
<footer><img src="data:image/svg+xml;base64,${icon}">game.chozo.net/orimasu/</footer>`}
