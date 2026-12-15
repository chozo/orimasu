// 公開用に dist/ を build/orimasu/ へコピーする（dist/ は編集対象なので消さない）。
// 公開URL https://game.chozo.net/orimasu/ が build/orimasu/index.html に対応する。
import {rmSync,mkdirSync,cpSync,copyFileSync} from 'node:fs';
rmSync('build',{recursive:true,force:true});
mkdirSync('build/orimasu',{recursive:true});
cpSync('dist','build/orimasu',{recursive:true,filter:src=>!src.endsWith('.DS_Store')});
// favicon と OGP は public/ が原本。
for(const f of ['favicon.svg','ogp.png'])copyFileSync('public/'+f,'build/orimasu/'+f);
console.log('build/orimasu/ を作りました');
