import {ROOT,joint} from './render.mjs';
import {DOOR,HALF,DEPTH} from './sim.mjs';
const floor=0x91a4a9, ink=0x182535,steel=0x9aafbc,bright=0xebece2,glass=0x40697b,rail=0x078d83;
const amber=0xffbe12, red=0xd93d2b,cream=0xfff3d9;
const coats=[0x34486a,0x4d6868,0x97836e,0x785f72,0x2d4058,0xa7b3ba,0x49588a,0x326775,0x3d4d5f,0xc6b297,0x7293a8,0x84495c,0x696e61,0xd1dadc,0x2d3b54];
const pants=[0x203143,0x3a4859,0x28344e,0x484355,0x475465];
const hair=[0x272335,0x543529,0x1d2634,0x39292d,0x815342,0x2f3040,0x151e2c,0x332931,0x6c4435];
const flesh=[0xffc399,0xe79971,0xffcda7,0xeaaa83,0xcf865f,0xf3b284,0xffd3a6];
const packs=[0x263642,0x764732,0x312e3b,0x42595a,0x414a5b,0x84574c];
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const hsh=(id,n)=>((Math.imul(id*101+n*5453,0x45d9f3b)^(Math.imul(id*73+n*757,0x119de1f3)>>>16))>>>0);
function train(r,s,t,arrival){
  const draw=r.solid;
  const stationColor=[0x0c9487,0x388bbb,0xc67d36,0x9a546d,0xaf3129][s.stage-1]||rail;
  const box=(color,x,y,z,w,h,d)=>draw(ROOT,'cube',color,x,y,z,w,h,d);
  const bar=(color,x,y,z,w,h,d)=>draw(ROOT,'post',color,x,y,z,w,h,d);
  // Platform, tactile tiles, platform edge, service lines and approach arrows.
  box(0x98a1a5,0,-.181,-5,30,.27,10);
  for(let j=0;j<9;j++)for(let i=-7;i<8;i++){
    box(((i+j)&1)?0xcac5b8:0xbbbdb8,i*.8+arrival,-.032,-.44-j*.8,.788,.03,.788);
  }
  box(ink,0,-.017,-.04,22,.028,.11);
  box(0xffcb38,0,-.001,-.63,18,.022,.36);
  for(let i=-28;i<=28;i++){
    box(0xf29d19,i*.16+arrival,.013,-.63,.12,.008,.25);
    for(let j=-1;j<2;j++)box(0xffdf69,i*.16+arrival,.02,-.63+j*.088,.094,.012,.045);
  }
  box(0xfbfbf1,0,.002,-.18,20,.023,.064);
  for(let side of [-1,1]){
    for(let j=0;j<7;j++)box(0xe4e5dc,side*1.7+arrival,.005,-.92-.36*j,.075,.02,.21);
    for(let j=0;j<3;j++){
      const rz=-1.25-.78*j;
      for(let a of [-1,1])draw(joint(ROOT,side*1.16+.081*a+arrival,.013,rz,.69*a),'cube',0xf2f2e8,0,0,0,.064,.02,.26);
    }
    const post=joint(ROOT,side*3.25+arrival,0,-3.9);
    draw(post,'round',0x607380,0,.25,0,.54,.5,.56);
    draw(post,'round',0xe1ddd1,0,1.55,0,.48,2.2,.5);
    draw(post,'round',stationColor,0,1.28,0,.5,.44,.52);
    if(s.stage===5){
      // Lanterns on the Ryogoku platform, clear of the passengers' path.
      for(let n=0;n<3;n++){
        const lamp=joint(ROOT,side*(1.42+n*.71)+arrival,1.89,-3.94);
        draw(lamp,'post',ink,0,.383,0,.035,.30,.035);
        draw(lamp,'bag',n===1?cream:0xec4a34,0,0,0,.313,.486,.313);
        for(let j of [-1,1])draw(lamp,'post',ink,0,.221*j,0,.25,.058,.253);
        for(let j of [-1,0,1])draw(lamp,'cube',n===1?0x902c26:cream,0,.056*j,.154,.094,.023,.024);
      }
      box(0x523645,side*2.20+arrival,2.41,-3.94,2.35,.072,.08);
    }
  }
  box(0x596775,0,1.37,-5.2,30,3,.18);
  box(0x1f4955,0,1.28,-5.05,16,.48,.1);
  // Enamel route board and station nameplate across the platform.
  for(let i=-4;i<=4;i++){
    const x=i*1.45+arrival;
    box(0x65788b,x,1.25,-5.025,.035,2.5,.042);
    box(0x384b5e,x+.72,.18,-4.97,1.41,.36,.095);
    box(0xb5c4c6,x+.72,2.09,-4.91,1.33,.18,.19);
    if(i%2===0){
      box(0xe5dfce,x+.72,1.34,-4.94,1.0,.55,.052);
      box(stationColor,x+.72,1.22,-4.896,.98,.139,.043);
      for(let j=-1;j<=1;j++)box(ink,x+.72+j*.128,1.464,-4.89,.089,.112,.033);
    }
  }
  // Moulded carriage floor and the aluminium threshold.
  box(0x394c60,0,-.145,DEPTH*.5,15,.26,DEPTH+.05);
  box(floor,0,-.03,DEPTH*.5,15,.06,DEPTH);
  for(let i=-7;i<8;i++)box(0x7c939e,i*.78,.002,1.4,.009,.004,2.8);
  box(0xe9b94b,0,.008,.12,DOOR*2,.015,.205);
  for(let j=0;j<3;j++)box(j===1?ink:steel,0,.018,j*.033,DOOR*2,.01,.026);
  // Rear glazing at the camera cutaway; the roof and near wall are omitted.
  box(0x3c5263,0,.01,3.05,17,.34,.40);box(steel,0,.196,3.03,17,.04,.35);
  box(rail,0,.224,3.02,17,.02,.13);
  box(0x152634,0,-.31,6.20,35,.10,6);
  for(let side of [-1,1]){
    // Bulkhead and upholstered side benches beyond the playable saloon.
    box(0x627887,side*HALF,.37,1.43,.078,.74,2.77);
    box(0xdde1dd,side*HALF,.77,1.43,.098,.065,2.79);
    for(let z of [.27,2.54])bar(0x9daeb4,side*HALF,1.47,z,.053,1.42,.053);
    for(let n=0;n<6;n++){
      const bx=side*(HALF+.315+n*.55);
      for(const z of [.4,2.49]){
        draw(ROOT,'bag',0x284965,bx,.24,z,.54,.48,.60);
        draw(ROOT,'bag',0x407c8c,bx,.49,z,.538,.162,.62);
        draw(ROOT,'bag',0x477784,bx,.81,z<1?.184:2.70,.538,.72,.16);
        box(0x91bcc2,bx,1.075,z<1?.271:2.605,.478,.046,.019);
      }
    }
    const midpoint=side*(DOOR+2.65);
    box(0x597181,midpoint,1.11,-.069,5.30,2.24,.12);
    box(0xdfded1,midpoint,1.09,.004,5.25,2.14,.072);
    box(rail,midpoint,.77,.057,5.25,.21,.035);
    box(0x313f56,midpoint,.60,.056,5.25,.07,.036);
    for(let j=0;j<3;j++){
      const cx=side*(1.93+j*1.86);
      box(0x75858c,cx,1.445,.063,1.62,1.0,.07);
      box(ink,cx,1.45,.115,1.54,.94,.05);
      box(glass,cx,1.45,.148,1.45,.864,.03);
      box(0x699199,cx,1.21,.176,1.44,.19,.012);
      box(0x8aabb1,cx,1.78,.17,1.44,.065,.02);
      for(let q=0;q<2;q++)box(0x7a9ba2,cx+side*(-.36+q*.115),1.54,.177,.075,.29,.012);
      box(steel,cx,1,.19,1.61,.061,.078);
      box(0x4b6477,cx,2.10,.104,1.52,.16,.04);
      box(j===0?0x1e5c69:0xd0844a,cx-.36,2.10,.132,.56,.118,.02);
      for(let k=0;k<4;k++)box(0xe4efdb,cx+.08+k*.14,2.10,.135,.089,.063,.02);
    }
    const jx=side*(DOOR+.035);
    box(0x2d3c4e,jx,1.132,.105,.071,2.27,.198);
    box(0xf9cf45,jx,1.10,.213,.045,2.185,.022);
    box(0x294151,jx,2.225,.117,.145,.109,.23);
    box(s.open>.97?0x81fcbd:0xff7042,jx,2.233,.234,.09,.064,.02);
    // Two halves of the sliding door have their own frames, glazing and recess.
    const x=side*(DOOR*.5+s.open*DOOR);
    box(0x657c8b,x,1.078,-.008,DOOR,2.156,.09);
    box(0xb3c3c9,x,1.078,.045,DOOR-.035,2.132,.03);
    box(ink,x,1.4,.067,.69,1.01,.032);
    box(0x44778b,x,1.4,.088,.618,.932,.02);
    box(0x8eafb6,x,1.70,.102,.617,.054,.01);
    box(rail,x,.58,.085,.895,.14,.042);
    box(0x394758,x-side*.429,1.08,.077,.056,2.15,.074);
    box(amber,x-side*.39,1.08,.122,.022,2.15,.018);
    box(0xcdcebf,x,1.11,.113,.56,.155,.023);
    box(0xed6744,x-.189,1.11,.129,.067,.096,.012);
    for(let j=0;j<2;j++)box(0x3f5464,x+.035,1.086+j*.05,.128,.285,.022,.019);
    // Chrome longitudinal rails and suspended straps, kept outside the gap.
    for(let z of [.57,2.68]){
      const outside=z>1;
      const start=outside?2.95:1.24;
      box(0x6d8494,side*(start+2.1),2.22,z,4.2,.047,.05);
      box(0xd1e1e5,side*(start+2.1),2.244,z,4.2,.016,.038);
      bar(0x92b1bb,side*(start+1.86),1.105,z,.055,2.21,.055);
      for(let i=0;i<(outside?3:6);i++){
        const hx=side*(start+.11+i*.51);
        const stem=joint(ROOT,hx,2.21,z,0,.10*Math.sin(t*2.8+side*.8+i*.27));
        draw(stem,'cube',0x354c60,0,-.119,0,.034,.221,.026);
        draw(stem,'cube',0xf2eddb,0,-.332,0,.157,.024,.031);
        for(let j of [-1,1])draw(joint(stem,j*.048,-.277,0,0,0,j*.43),'cube',0xe9e6da,0,0,0,.028,.137,.03);
      }
    }
  }
}
const robes=[
  [0x203d6a,0xadcce0,0xecab41], [0x69405f,0xf3c5ca,0xe8b858],
  [0x14565c,0x92e0d4,0xe8874b], [0x314666,0xddd4b8,0xb64b32],
  [0x40587d,0xffefd4,0xe3b654], [0x912f30,0xf4bf8d,0x273449]
];
// These are independent figures, not scaled copies of the office-worker rig.
// The wrap, belt, back knot, hanging sleeves, geta and topknot are distinct meshes.
function rikishi(r,a,t,arrival){
  const draw=r.solid,seed=hsh(a.id,7);
  const [cloth,pattern,belt]=robes[seed%robes.length];
  const skin=[0xf5b484,0xfcbd8a,0xe69968,0xd78960][hsh(a.id,2)%4];
  const hair=0x191a27;
  const x=a.x+arrival,z=a.z,speed=Math.min(1,Math.hypot(a.vx,a.vz)*1.08),stride=Math.sin(a.stride);
  const [sx,sy,k]=r.project(x,1.06,z);
  if(sx<-.61*k||sx>r.width+.61*k||sy<-1.6*k||sy>r.height+1.8*k)return;
  const root=joint(ROOT,x,.02,z,a.angle+.045*Math.sin(a.phase+t*1.7));
  const sway=.044*stride*speed+.018*Math.sin(a.phase+t*1.6);
  const body=joint(root,0,.98+.022*speed*Math.abs(stride),0,0,.04+.093*speed-.076*a.pushed,sway);
  draw(root,'post',z<0?0x827e78:0x63757e,0,0,0,.78,.012,.56);
  draw(root,'post',z<0?0x57575a:0x425865,0,.006,0,.60,.009,.37);
  for(let side of [-1,1]){
    const foot=joint(root,side*.146,.07,-stride*.125*speed*side,side*.16);
    draw(foot,'round',0x73472c,0,-.015,0,.182,.078,.31);
    draw(foot,'round',skin,0,.054,.011,.158,.12,.265);
    draw(foot,'round',ink,0,.09,.065,.169,.057,.048);
  }
  // A bell-shaped lower wrap with a folded front panel and patterned hem.
  draw(body,'robe',cloth,0,-.428,0,.623,.85,.53);
  draw(body,'round',pattern,0,-.779,.003,.62,.036,.53);
  draw(body,'round',pattern,0,-.718,.003,.611,.017,.518);
  draw(body,'cube',pattern,-.131,-.416,.268,.024,.712,.034);
  for(let side of [-1,1]){
    draw(body,'cube',pattern,side*.27,-.405,0,.035,.646,.03);
    for(let j=0;j<3;j++){
      draw(joint(body,side*.114,-.576+j*.196,.263,0,0,.785),'cube',pattern,0,0,0,.059,.059,.022);
    }
  }
  draw(body,'yukata',cloth,0,.242,0,.655,.665,.566);
  // A generous V neckline with one lapel over the other.
  draw(body,'round',skin,0,.493,.091,.283,.258,.263);
  draw(joint(body,.074,.353,.259,0,0,-.565),'cube',pattern,0,0,0,.081,.49,.045);
  draw(joint(body,-.064,.365,.292,0,0,.56),'cube',cream,0,0,0,.082,.498,.048);
  draw(joint(body,-.097,.374,.313,0,0,.56),'cube',cloth,0,0,0,.037,.469,.022);
  draw(body,'round',belt,0,.013,.004,.68,.21,.615);
  draw(body,'round',pattern,0,.02,.006,.696,.025,.628);
  draw(body,'round',belt,0,.033,-.329,.245,.184,.152);
  draw(body,'round',pattern,0,.038,-.397,.082,.152,.047);
  for(let side of [-1,1]){
    const arm=joint(body,.302*side,.408,0,0,-.305+stride*speed*side*.27,side*.13);
    draw(arm,'bag',cloth,0,-.215,0,.25,.584,.362);
    draw(arm,'round',pattern,0,-.418,0,.257,.039,.372);
    draw(arm,'round',pattern,0,-.36,0,.256,.015,.371);
    draw(arm,'orb',skin,0,-.535,.055,.157,.199,.184);
    draw(arm,'cube',pattern,0,-.15,.182,.081,.076,.016);
  }
  // Broad jaw, high chonmage bound in white cord, swept fan at the top.
  const head=joint(body,0,.705,.038,.095*Math.sin(a.phase+t*1.8),.074);
  draw(head,'skull',skin,0,0,0,.419,.421,.393);
  draw(head,'round',skin,0,-.122,-.01,.42,.193,.366);
  draw(head,'cap',hair,0,.135,-.048,.468,.241,.409);
  draw(head,'round',hair,0,.021,-.127,.421,.235,.221);
  for(let side of [-1,1]){
    draw(head,'round',skin,.21*side,-.038,-.009,.066,.106,.106);
    draw(head,'round',hair,.181*side,.044,.084,.055,.129,.10);
    draw(joint(head,.078*side,.038,.207,0,0,.24*side),'cube',hair,0,0,0,.086,.031,.02);
    draw(head,'cube',hair,.073*side,-.003,.205,.042,.024,.014);
  }
  draw(head,'round',skin,0,-.044,.2,.061,.07,.073);
  draw(head,'cube',0x9b5442,0,-.104,.198,.082,.02,.024);
  draw(head,'post',hair,0,.255,-.035,.157,.151,.164);
  draw(head,'post',0xe3d5b3,0,.294,-.035,.154,.024,.166);
  draw(head,'bag',hair,0,.337,.005,.237,.094,.167);
  draw(head,'round',0x373444,0,.366,.018,.201,.031,.147);
}

const feminine=[0x935b63,0x7898a5,0xd2b19c,0x879778,0x795e84,0xb98479,0x3b586d,0x805267,0x516c81,0xdbd1c4];
function human(r,s,a,t,hero=false,arrival=0){
  if(a.role==='sumo')return rikishi(r,a,t,arrival);
  const woman=a.role==='woman';
  const draw=r.solid;
  const id=a.id,seed=hsh(id,11),style=hsh(id,3)%11;
  const incoming=a.kind==='in',out=a.kind==='out';
  const speed=Math.min(1,Math.hypot(a.vx,a.vz)*1.35);
  const stride=Math.sin(a.stride),jostle=(hero?s.push:a.pushed)||0;
  const height=hero?1.03:woman?.855+(seed%105)*.001:.93+(seed%108)*.001;
  const bulk=hero?1:woman?.875:clamp(.95+((a.resistance||1)-.7)*.12,.96,1.1);
  const suit=hero?amber:incoming&&!a.passed?[0xd9684b,0x883c33,0xb94b35,0xc47b49][seed%4]:out?0x138a82:woman?feminine[seed%feminine.length]:coats[seed%coats.length];
  const trousers=hero?0x173b5b:pants[hsh(id,6)%pants.length];
  const skin=flesh[hsh(id,2)%flesh.length],locks=hero?0x31283b:hair[hsh(id,7)%hair.length];
  const pack=hero?0xffc218:packs[hsh(id,4)%packs.length];
  const sway=.009*Math.sin(t*2.32+a.phase)+.023*Math.abs(stride)*speed;
  const cx=a.x+(incoming?arrival:0),cz=a.z;
  const [sx,sy,k]=r.project(cx,.96,cz);
  if(sx<-.52*k||sx>r.width+.52*k||sy<-1.3*k||sy>r.height+1.7*k)return;
  const base=joint(ROOT,cx,.015,cz,a.angle);
  draw(base,'post',cz<0?0x88897e:0x607782,0,0,0,.50,.008,.405);
  draw(base,'post',cz<0?0x74766c:0x475d6b,0,.002,0,.365,.01,.255);
  const waistY=.76*height+sway;
  const lean=hero?jostle*.202+.048*speed:-jostle*.165+speed*.067;
  const torso=joint(base,0,waistY,0,0,lean,-.032*Math.sin(t*1.8+a.phase)-jostle*.07*stride);
  for(let side of [-1,1]){
    const leg=joint(base,side*.09,waistY,0,0,side*stride*.42*speed);
    draw(leg,'tube',trousers,0,-.345*height,0,.163*bulk,.685*height,.182*bulk);
    draw(leg,'round',hero?cream:0x242a38,0,-.681*height,.035,.142,.12,.251);
    if(hero)draw(leg,'round',red,0,-.669*height,.065,.153,.042,.199);
  }
  if(woman&&style%3!==0)draw(torso,'skirt',style%2?trousers:suit,0,-.223*height,0,.442,.539*height,.388);
  draw(torso,'top',suit,0,.315*height,0,.396*bulk,.72*height,.305*bulk);
  draw(torso,'round',trousers,0,.004,0,.36*bulk,.065,.298*bulk);
  const tilt=.13*Math.sin(a.phase+t*1.47)+.04*stride;
  const face=joint(torso,0,.827*height,.019,tilt,.14+Math.cos(t*1.8+a.phase)*.049+speed*.055);
  draw(torso,'post',skin,0,.659*height,0,.15,.173,.148);
  if(hero){
    draw(torso,'bag',0xf8a700,0,.591,-.069,.428,.202,.339);
    draw(torso,'round',red,0,.649,0,.343,.10,.32);
    draw(joint(torso,.12,.495,-.176,0,.05,.14),'cube',red,0,0,0,.085,.36,.042);
  }else if(woman){
    draw(torso,'round',style%2?cream:0xb7d9e2,0,.577*height,.032,.291,.099,.236);
    draw(joint(torso,.043,.432*height,.143,0,0,.23),'cube',style%2?0xfff3d9:0xb7d9e2,0,0,0,.061,.239*height,.025);
    draw(torso,'cube',0xebc285,0,.461*height,.157,.042,.047,.016);
  }else if(style%3===1){
    draw(torso,'round',style===1?0xbf5664:0xceaa92,0,.63*height,0,.31,.12,.25);
  }else{
    draw(torso,'cube',0xe9e6da,0,.455*height,.145,.119,.32,.028);
    draw(torso,'cube',style%2?0x974548:0x1f344a,0,.431*height,.166,.048,.316,.026);
  }
  // Heads are built from separate jaw, side hair, fringe, ears and accessories.
  draw(face,'skull',skin,0,0,0,.29,.34,.295);
  draw(face,'cap',locks,0,.081,-.027,.337,.262,.333);
  draw(face,'round',locks,0,-.03,-.093,.296,.189,.139);
  draw(face,'round',locks,-.046,.055,.128,.193,.073,.059);
  if(woman){
    const ponytail=style%3===0;
    draw(face,'bag',locks,0,-.053,-.095,.345,ponytail?.251:.405,.196);
    for(const side of [-1,1])draw(face,'bag',locks,side*.135,-.048,-.002,.077,.22,.178);
    if(ponytail){
      draw(face,'orb',locks,0,.134,-.158,.175,.177,.171);
      draw(face,'round',0xf6b983,0,.082,-.165,.12,.043,.101);
      draw(face,'tube',locks,0,-.042,-.192,.14,.24,.128);
    }else if(style%3===1)draw(face,'cube',0xf2c585,.144,.023,-.003,.033,.048,.124);
  }
  
  if(!hero&&!woman&&(style===3||style===10)){
    draw(face,'cap',style===3?0x657b8d:0xb08a68,0,.132,-.011,.355,.181,.369);
    draw(face,'round',style===3?0x475e75:0x936947,0,.073,.052,.368,.043,.425);
  }
  if(hero){
    draw(face,'cap',0xffcb1e,0,.135,-.005,.365,.208,.379);
    draw(face,'round',0xffb108,0,.067,.079,.382,.044,.43);
    draw(face,'round',cream,0,.113,.17,.135,.071,.032);
    draw(face,'post',red,0,.244,-.005,.06,.035,.06);
  }
  const visible=Math.cos(a.angle+tilt)>.0;
  if(visible){
    for(let side of [-1,1]){
      draw(face,'cube',ink,side*.062,-.021,.151,.025,.035,.015);
      if(style===4||style===9)draw(face,'round',0x304353,side*.066,-.021,.157,.113,.062,.017);
    }
    draw(face,'cube',skin,0,-.058,.155,.034,.055,.044);
    if(style===8||style===1)draw(face,'round',0xe3ebef,0,-.096,.121,.21,.112,.099);
  }
  const packOn=hero||out||style===1||style===3||!woman&&(style===7||style===9);
  for(let side of [-1,1]){
    draw(face,'round',style===6?0xeae6d7:skin,side*.148,-.026,-.001,.04,style===6?.126:.083,.085);
    const reach=hero?.20+jostle*1.13:incoming&&!a.passed?.54:style===5||style===0?.63:.09;
    const arm=joint(torso,side*.212*bulk,.517*height,0,0,-reach+side*speed*stride*.37,side*(.08+jostle*.35));
    draw(arm,'tube',suit,0,-.217,0,.143*bulk,.555*height,.166*bulk);
    draw(arm,'orb',skin,0,-.519,.03,.116,.133,.136);
    if(!hero&&side>0&&!packOn&&(style===0||style===5)){
      draw(arm,'round',ink,0,-.55,.076,.125,.197,.027);
      draw(arm,'cube',0x94d6dd,0,-.551,.061,.095,.149,.008);
    }
    if(packOn)draw(torso,'round',hero?0x314157:pack,side*.123,.506*height,.015,.049,.32,.306);
  }
  if(packOn){
    const bag=joint(torso,0,.348*height,-.187);
    draw(bag,'bag',hero?0x243a55:pack,0,0,0,.329,.48,.184);
    draw(bag,'bag',hero?0xffc405:pack,0,-.075,-.087,.263,.207,.073);
    draw(bag,'cube',hero?cream:0x9da6a5,0,.078,-.099,.127,.034,.013);
    if(hero)draw(bag,'cube',0xde5d2a,0,-.065,-.129,.205,.031,.012);
  }else if(woman){
    draw(torso,'round',pack,.186,.32,0,.036,.512,.171);
    draw(torso,'bag',style%2?0xb78354:0x653947,.202,.047,0,.133,.26,.341);
    draw(torso,'cube',0xf3c689,.262,.108,0,.034,.056,.076);
  }else if(style===8||style===2||style===4){
    draw(torso,'bag',pack,.242,-.147,.014,.124,.331,.389);
    draw(torso,'cube',steel,.248,-.041,.187,.072,.034,.055);
  }
}
export function drawScene(r,s,t,view){
  const {width:w,height:h}=r,p=s.player,ratio=w/h;
  const portrait=ratio<.85;
  const dist=6.9;
  const scale=Math.min(w/(portrait?4.15:5.90),h/(portrait?5.82:5.65));
  const zoom=1+Math.min(.10,Math.max(0,1.7-p.z)*.05);
  const gain=portrait?.566:.51;
  const sideLimit=Math.min(2.5,Math.max(.91,(w/scale)*.248));
  const follow=clamp(p.x*gain,p.x-sideLimit,p.x+sideLimit);
  const ay=clamp(.65+.36*(p.z-2.35),-.42,.78);
  const mood=s.push*s.pressure*.015;
  r.camera({
    cx:follow+Math.sin(t*24)*mood,cy:.90,cz:ay,dist,
    focal:dist*scale*zoom,
    center:h*(portrait?.439:.444),
    pitch:(portrait?.946:.892)+.008*Math.cos(t*1.3),
    tilt:.004*Math.sin(t*2)+mood*Math.cos(20*t)
  });
  r.begin();
  const arrival=.69*Math.pow(Math.max(0,(-s.time-.54)/.36),2);
  train(r,s,t,arrival);
  for(const a of s.people)human(r,s,a,t,false,arrival);
  human(r,s,p,t,true);
  r.end();
  const player=r.project(p.x+Math.sin(p.angle)*s.push*.175,2.225-.045*s.push,p.z+Math.cos(p.angle)*s.push*.175);
  const door=r.project(0,2.35,.04);
  const d=r.project(0,.035,-.12);
  const wave=r.project(s.waveX,.04,-.5);
  return {player,door,d,wave};
}
