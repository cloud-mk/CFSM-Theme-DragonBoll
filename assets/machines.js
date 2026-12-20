'use strict';
// DragonBoll v1.2.0. The original raster rack and lamps live in dragonboll.js.
const machines = (() => {
// Original vector artwork. Coordinates are in a shared 300 × 240 stage.
const ink='#100f13', black='#10151b', cream='url(#ivory)', blue='url(#enamel)', side='url(#navy)', orange='url(#amber)', steel='url(#steel)';
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');

// Dry ink and aged enamel. Each plane has its own printing direction.
// Grouped tapered strokes and pinholes, fixed in object space across power changes.
function enamelGrain(id,angle,density,tint){
 let seed=137+angle*2;
 const random=()=>((seed=seed*16807%2147483647)/2147483647);
 const n=x=>+x.toFixed(2);
 const lid=id==='polish',wall=id==='grain',warm=id==='fleck';
 let dark='',pale='',dots='',chips='';
 for(let i=0;i<density;i++){
   const x=random()*94-9,y=random()*82-3;
   const count=1+Math.floor(random()**3*(lid?9:wall?9:5));
   const len=1+random()**2*(lid?23:wall?21:warm?8:13);
   const white=random()<(wall?.09:lid?.23:.29);
   for(let j=0;j<count;j++){
     const a=x+random()*4,b=y+j*(.94+random()*.36),l=len*(.48+random()*.72),w=.22+random()*.75;
     const d='M'+n(a)+' '+n(b)+'l'+n(l*.32)+' '+n(-w*.47)+' '+n(l*.68)+' '+n(w*.33+random()*.4)+' -'+n(l*.72)+' '+n(w*.52)+'Z';
     if(white)pale+=d;else dark+=d;
   }
 }
 for(let i=0;i<650;i++){
   const x=random()*94,y=random()*82,w=.27+random()**3*1.08;
   const speck='M'+n(x)+' '+n(y)+'l'+n(w)+' -.23.19 '+n(w*.74)+' -'+n(w*.85)+' .12Z';
   if(random()<.23)chips+=speck;else dots+=speck;
 }
 return `<pattern id="${id}" width="94" height="82" patternUnits="userSpaceOnUse" patternTransform="rotate(${angle})">
 <path d="${dark}" fill="${tint}" opacity="${warm?.55:.72}"/><path d="${pale}" fill="#fff8df" opacity="${wall?.31:.64}"/>
 <path d="${dots}" fill="${tint}" opacity=".79"/><path d="${chips}" fill="#fff1bc" opacity=".78"/></pattern>`;
}
// Online paint has no chipped edges. Use short, low-contrast ink strokes
// and sparse dust marks instead of the offline wear layers.
let freshPaint=false;
function cleanGrain(id,angle,tint){
 let seed=721+angle;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 const num=x=>x.toFixed(2);
 let dots='',pen='';
 for(let i=0;i<95;i++){
   const x=rand()*88,y=rand()*80,r=.25+rand()**2*.86;
   dots+='M'+num(x)+' '+num(y)+'q'+num(r)+' -1 '+num(1.6*r)+' 0q-'+num(r)+' '+num(1.8*r)+' -'+num(1.6*r)+' 0Z';
   if(i%4===0)pen+='M'+num(x)+' '+num(y+2)+'l'+num(2+rand()*3)+' -.3 -2 .78Z';
 }
 return `<pattern id="clean-${id}" width="88" height="80" patternUnits="userSpaceOnUse" patternTransform="rotate(${angle})">
 <path fill="${tint}" opacity=".09" d="M18 21q3 -3 7 0l-3 2 -4 -.8ZM63 55q3 -1 4 1l-3 1Z"/>
 <path fill="${tint}" opacity=".4" d="${dots}"/><path fill="${tint}" opacity=".42" d="${pen}"/></pattern>`;
}
function coat(shape,f){
 const texture=f===blue?'brush':f===side?'grain':f===cream||f===orange?'fleck':f==='url(#roof)'?'polish':'';
 if(!texture)return shape;
 const pass=(fill,stroke,width,extra='')=>shape.replace('fill="'+f+'"','fill="'+fill+'"').replace(/stroke="[^"]*"/,'stroke="'+stroke+'"').replace(/stroke-width="[^"]*"/,'stroke-width="'+width+'" '+extra);
 if(freshPaint)return shape+pass('url(#clean-'+texture+')','none',0);
 const grain=pass('url(#'+texture+')','none',0);
 if(!/stroke-width="[234]/.test(shape))return shape+grain;
 // Ragged contours, clustered scratches along exposed edges and screw recesses.
 const warm=texture==='fleck';
 const key='wear'+(++serial);
 return shape+grain+'<clipPath id="'+key+'">'+pass('#fff','none',0)+'</clipPath>'+pass('none',warm?'url(#rust)':'url(#scuff)',warm?9:12,'opacity=".84" clip-path="url(#'+key+')"')+
 pass('none','#100f12',warm?1.7:2.65,'stroke-dasharray="26 1 15 .7 9 .8 32 .4 24 .6"');
}
const P=(d,fill='none',w=3,s=ink,more='')=>coat(`<path d="${d}" fill="${fill}" stroke="${s}" stroke-width="${w}" ${more}/>`,fill);
const R=(x,y,w,h,r,f,b=3,s=ink,more='')=>coat(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" stroke="${s}" stroke-width="${b}" ${more}/>`,f);
const C=(x,y,r,f,b=2.6,s=ink,more='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${s}" stroke-width="${b}" ${more}/>`;
const G=(t,a,extra='')=>`<g transform="${t}" ${extra}>${a}</g>`;
const shine=(d,w=2.4)=>w===3&&d.includes('a10')?P(d,'none',2.8,'#fff3d2'):P(d,'none',w*.64,'#fff0cb','opacity=".83" stroke-dasharray="5 .7 1 .8 12 1.4 2 .6 4 1 14 1.2"');
const bolt=(x,y)=>G('translate('+x+' '+y+')',C(0,1,4.6,'#0a203c',0)+C(0,0,3.9,cream,1.5)+P('M-1 1L1 -1','none',1.5));
const hatch=(d)=>P(d,'url(#hatch)',0);
const gradient=(id,colors,dir='x2="0" y2="1"')=>`<linearGradient id="${id}" ${dir}>${colors.split(' ').map((s,i,a)=>'<stop offset="'+i/(a.length-1)+'" stop-color="#'+s+'"/>').join('')}</linearGradient>`;
document.querySelector('#paints').innerHTML=
 cleanGrain('brush',-43,'#204472')+cleanGrain('polish',19,'#16487a')+cleanGrain('grain',72,'#0a2d52')+cleanGrain('fleck',-51,'#965020')+
 gradient('clean-enamel','97d2fd 78bff9 6cb6f5 529ddd','x2=".14" y2="1"')+
 gradient('clean-navy','68ace7 5599d7 458ac9 366fac','x2=".56" y2="1"')+
 gradient('clean-roof','71b9f6 89c9fd a1d6fd 79bffb 69b3f3','x2="1" y2=".15"')+
 gradient('clean-ivory','ffe9bf fff0d0 ffe8bf facd91')+
 `<pattern id="clean-hatch" width="9" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(32)"><path d="M1 0V14M3.4 3v5" stroke="#13335b" opacity=".32" stroke-width=".86"/></pattern>`+
 enamelGrain('brush',-43,234,'#022051')+enamelGrain('polish',19,239,'#001849')+enamelGrain('grain',72,285,'#050d25')+enamelGrain('fleck',-51,145,'#9c481a')+
 ['rust','scuff'].map((key,i)=>`<pattern id="${key}" patternUnits="userSpaceOnUse" width="23" height="29" patternTransform="rotate(-42)"><path fill="${i?'#050d29':'#9d420d'}" d="M0 1l17 -.5L3 2ZM9 3l12 -.7 -10 1.5ZM1 6l8 -1 -6 1.6ZM6 10l16 -.7 -10 1.5ZM1 12l17 -.3 -12 .85ZM3 14l8 -.5 -7 1.6ZM4 16l13 -.4 -11 1.2ZM12 22l10 -1 -8 1.7ZM0 27l20 -1 -14 1.6Z"/><path fill="#ffe6ad" d="M6 4l8 -.5 -5 1.5ZM0 18l14 -1 -11 2ZM12 24l6 -.4 -4 1.3Z"/></pattern>`).join('')+
 gradient('blade','a3a7a8 85898d 65696e 474c52','x2=".85" y2=".34"')+
 gradient('enamel','87c6f7 67b2f0 5ba7e8 438ece','x2=".14" y2="1"')+
 gradient('navy','589cd8 4789c6 387ab6 2a6099','x2=".56" y2="1"')+
 gradient('roof','60a9e6 77bcf4 90c9f4 68b2f2 5aa3e8','x2="1" y2=".15"')+
 gradient('ivory','ffe0a7 ffe7ba ffdfaa f4bf78')+gradient('steel','fdfbf0 b5bdbe 626979')+
 gradient('amber','ffcb39 ffa40d f88c05')+gradient('glass','263331 10191a 080e13','x2=".7" y2="1"')+
 `<pattern id="hatch" width="5" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(32)"><path d="M1 0V14M3.4 3v5" stroke="#071b40" opacity=".52" stroke-width="1.1"/></pattern>
 <pattern id="aged-dotsBlue" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".72" fill="#0d2861" opacity=".33"/></pattern>
 <pattern id="dotsBlue" width="6" height="5" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".72" fill="#0d2861" opacity=".33"/></pattern>
 <pattern id="scan" width="4" height="3" patternUnits="userSpaceOnUse"><path d="M0 1H4" stroke="#080d13" opacity=".26"/></pattern>`;
const foot=(x,y)=>R(x,y,29,16,7,'#252734',3.5)+R(x+5,y+6,14,6,2,'#505462',0);
const vents=(x,y,n,dy,width)=>G('translate('+x+' '+y+')',repeat(n,i=>R(0,i*dy+1.6,width,5,2,'#72b7ff',0)+R(0,i*dy,width,5,2,'#081021',1.5)));
const led=(x,y,i=0,r=6)=>G('translate('+x+' '+y+')',C(0,1,r+2,steel,2)+C(0,0,r,'#43454b',1.8)+C(0,0,r-1,'#525862',0,ink,'class="led" data-index="'+i+'"')+C(-r*.32,-r*.37,r*.23,'#fff',0,ink,'opacity=".83"'));
const button=(x,y,w=21)=>R(x,y+1,w,12,3,'#48271c',2)+R(x,y,w-2,10,3,orange,1.8)+shine('M'+(x+3)+' '+(y+2)+'h'+(w-8),1.3);
// Two directions of dry pen beneath the feet, with tapered ends.
const groundLines=repeat(14,i=>{
 const y=i*1.44-9.6,l=122-Math.pow(y/2.3,2)-Math.sin(i*18)*5;
 return 'M'+(-l).toFixed(1)+' '+y.toFixed(1)+'l'+(l*1.56).toFixed(1)+' -1 '+(l*.44).toFixed(1)+' .65 -'+(l*1.78).toFixed(1)+' .97Z';
})+repeat(86,i=>{
 const x=i*2.78-118,h=9.2-6*(x/120)**6+Math.cos(i*44)*1.6;
 return 'M'+x.toFixed(1)+' '+(-h).toFixed(1)+'l'+(h*.9).toFixed(1)+' '+(h*2).toFixed(1)+' -1.2 -1Z';
});
const shadow=(x,y,w)=>G(`translate(${x} ${y}) scale(${w/125} 1) rotate(-2)`,
 P('M-112 3Q-92 -9 75 -8L117 -3L72 6L-41 8Z','#392114',0,ink,'opacity=".28"')+P(groundLines,'#2e180e',0,ink,'opacity=".73"'));
const face='matrix(1 .052 0 1 0 -3)';
// A folded steel enclosure, with separate highlights on the lid and the rolled lip.
function cabinet(x,y,w,h,dx,dy,r){
 const a=x+w,b=y+h;
 const shell=`M${x+5} ${y+7} Q${x+8} ${y+2} ${x+r} ${y} l${dx} -${dy} q9 -2 20 -2 H${a+dx-r} q${r} 0 ${r} ${r} V${b-dy-r-4} q0 ${r-3} -14 ${r+1} L${a-9} ${b-2}H${x+r}Z`;
 return P(shell,side,4.4)+P(`M${x+8} ${y+5} L${x+r+dx} ${y-dy} q10 -2 20 -2 H${a+dx-r} q13 0 ${r-4} 8 L${a-5} ${y+6}Z`,'url(#roof)',1.6)+
 hatch(`M${a-7} ${y+6}l15 -4v${h-32}l${dx-11} -${dy+5}q-1 14 -14 18L${a-10} ${b-2}Z`)+
 shine(`M${a-9} ${y+4}l${dx-5} -${dy-2}m-8 6l-22 8`,1.9)+
 R(x,y,w,h,r,blue,4.2)+R(x+3,y+3,w-6,h-6,r-2,freshPaint?'url(#dotsBlue)':'url(#aged-dotsBlue)',0,ink,'opacity=".38"')+
 P(`M${x+3} ${y+r}q1 -${r-3} ${r} -${r-3}h${w-r*2}q${r-6} 0 ${r-4} ${r-6}Q${a-12} ${y+7} ${a-r-6} ${y+7}H${x+r+7}Q${x+7} ${y+7} ${x+7} ${y+r+8}L${x+3} ${b-r}Z`,'#c3edff',0,ink,'opacity=".23"')+
 P(`M${a-r} ${y+3} Q${a-2} ${y+3} ${a-2} ${y+r} V${b-r}Q${a-3} ${b-4} ${a-r} ${b-2}H${x+r}l${w-r*2-6} -9q10 -1 10 -14V${y+r+6}Z`,'#164779',0,ink,'opacity=".54"')+
 P(`M${a+2} ${y+r}l4 -4v${h-r-26}l-4 14Z`,'#020e32',0,ink,'opacity=".5"')+
 P(`M${a+dx-4} ${y-dy+r+1}v${h*.22}m-1 4v4M${a+6} ${y+8}l${dx*.37} -${dy*.37}`,'none',1.6,'#a3d3ff')+
 P(`M${a+2} ${y+14}l${dx-7} -${dy}v7l-${dx-8} ${dy}Z`,'#8cc7ff',0,ink,'opacity=".11"')+
 P(`M${a-3} ${y+r+4}v${h*.35}m0 5v7M${x+r} ${b-4}h${w*.33}m5 0h8`,'none',1.2,'#80c6fd')+
 P(`M${x+4} ${y+r+12}v10m1 5v3M${a-11} ${y+9}l3 7M${x+r+10} ${y+7}h19`,'none',1.3,'#bfe0ff')+
 P(`M${x+3} ${b-r-5} q4 ${r-3} ${r+8} ${r-4} H${a-r} q${r-6} -1 ${r-3} -${r+10} Q${a} ${b-2} ${a-r} ${b-2} H${x+r} Q${x+2} ${b-2} ${x+3} ${b-r-5}`,'#215185',0)+
 hatch(`M${x+3} ${b-20}q5 12 19 13h${w-38}l-6 5H${x+14}Q${x+3} ${b-4} ${x+3} ${b-20}`)+
 shine(`M${x+3} ${y+r+6}Q${x+2} ${y+3} ${x+r} ${y+3}H${a-r-12}m6 0q15 -1 ${r} 9`,2.7);
}
function rack(on){
 const unit=y=>G('translate(0 '+y+')',cabinet(40,0,187,75,54,23,14)+
 repeat(2,j=>repeat(6,i=>P('M'+(83+j*78+i*10)+' -6l21 -10','none',2.9,ink)))+
 G('matrix(1 -.45 0 1 237 20)',vents(0,0,3,10,32))+
 R(43,12,181,59,10,cream,3.2)+P('M67 15H196L172 20H67Z','#fff6d8',0)+hatch('M68 67l8 -5 9 3 70 -2 44 -7v11Z')+shine('M68 16H143m6 0h24',2)+
 [45,200].map(x=>R(x,12,22,59,9,cream,2.5)+R(x+6,24,10,34,5,'#211b1c',1.5)+shine('M'+(x+3)+' 26q0 -11 10 -11',1.8)).join('')+
 bolt(190,23)+bolt(190,60)+repeat(5,i=>P('M'+(120+11*i)+' 55l14 -29','none',6.2))+
 R(78,18,37,15,5,'#292625',2)+led(88,25,+(y>70)*2,5.8)+led(104,25,+(y>70)*2+1,5.3)+
 R(76,39,39,24,4,steel,2.8)+R(80,42,31,17,2,black,1.6)+repeat(6,i=>R(84+i*4,43,2,5,0,'#edb454',0)));
 const plug=G('translate(0 0)',R(0,-10,29,20,3,orange,3)+P('M6 -10l6 -5h13v5Z',cream,2)+R(-9,-8,20,16,5,'#ffbb23',2.3)+repeat(3,i=>P('M'+(-4+i*5)+' -7q-3 7 0 14','none',1.7))+shine('M13 -7h11',2));
 const base=G(face,foot(58,194)+foot(183,194)+foot(242,169)+unit(128));
 const top=G(on?'translate(6 0)':'rotate(-3 160 82)',G(face,unit(51)),'class="rackTop"');
 const body=shadow(151,210,132)+base+top;
 if(!on)return body;
 const cable='M83 102C3 101 5 179 83 179';
 const lead=P(cable,'none',19)+P(cable,'none',13,'#f18a00')+P(cable,'none',8,'#ffcb16')+P(cable,'none',13,'url(#fleck)')+P(cable,'none',1.4,'#ffe297','transform="translate(-1 -2)"');
 return body+G('',G(face,lead),'class="rackLead"')+G('translate(6 0)',G(face,G('translate(81 102)',plug)),'class="rackPlug"')+G(face,G('translate(81 179)',plug));
}

// The motor is inside a projected side plane. The bearing and rim never rotate.
function tower(){
 const blades=repeat(5,i=>G('rotate('+i*72+')',P('M-5 -6C-32 -29 -17 -50 9 -45Q28 -41 13 -25Q6 -18 6 -5Z','url(#blade)',2.4)+P('M-6 -9Q-14 -25 12 -43Q22 -40 12 -27Q3 -16 5 -10Z','#202429',0,ink,'opacity=".46"')+P('M-16 -30Q-13 -42 4 -42M-13 -24Q-12 -31 -7 -32','none',1.6,'#c6cbcc')));
 return shadow(144,214,111)+G(face,foot(61,205)+foot(128,205)+foot(207,168)+cabinet(47,47,120,165,88,38,16)+
 R(58,66,98,48,6,'#17376a',3)+R(57,63,98,48,6,cream,2.8)+hatch('M60 106L143 107L153 101V109H63Z')+shine('M61 79v-8q0 -5 6 -5h77')+R(65,77,82,12,2,black,2)+R(68,80,76,6,1,'#4c4b4f',0)+R(126,95,19,8,2,steel,1.7)+
 led(74,135,0,8)+led(74,159,1,6)+R(104,125,46,44,7,'#16315c',3)+R(102,122,44,43,7,orange,3)+shine('M106 137v-6q0 -5 6 -5h24')+shine('M124 132v11m-6 -6a10 10 0 1 0 12 0',3)+vents(66,178,3,8,79)+
 G('matrix(.705 -.308 0 1 210 108)',C(1,3,58,'#072146',3)+C(0,0,57,cream,3.5)+C(0,0,49,black,3)+G('',blades,'class="motor"')+C(0,0,14,'#27242b',3)+C(0,0,8,steel,2.6)+C(0,0,3,'#333538',0)+shine('M-52 -9Q-47 -40 -19 -49',2.7))+
 bolt(178,59)+bolt(244,31)+bolt(178,189)+bolt(244,159));
}
function tape(){
 const reel=(x,y,k)=>G('translate('+x+' '+y+')',C(1,2,46,'#090e18',2)+C(0,0,43,cream,3)+C(0,0,42,'url(#fleck)',0)+
 G('',repeat(3,j=>G('rotate('+j*120+')',P('M-5 -14L-14 -32Q0 -39 14 -32L5 -14Q0 -16 -5 -14Z','#1a202a',2)))+C(21,-24,3,orange,1.6),'class="motor"')+
 C(0,0,12,steel,2.6)+C(0,0,6,'#343945',1.6)+C(-1,-1,2.5,cream,0)+shine('M-38 -9Q-32 -34 -9 -38'));
 return shadow(150,211,126)+G(face,foot(52,198)+foot(202,198)+cabinet(29,35,214,171,35,22,20)+
 G('matrix(1 -.65 0 1 251 125)',vents(0,0,3,10,19)+repeat(3,i=>R(i*8,-76,4,25,2,black,1)))+
 R(43,48,186,117,13,cream,3)+R(45,50,182,112,12,'#222733',3)+
 P('M50 104L57 150H215L222 104','none',5,'#070911')+P('M50 104L57 150H215L222 104','none',2.5,'#c37a39')+
 reel(92,98,0)+reel(180,98,1)+[58,214].map(x=>C(x,149,9,cream,2.4)+C(x,149,4,steel,2)).join('')+
 R(118,141,36,17,4,cream,2.4)+led(72,182,0,8)+led(99,182,1,7)+button(124,176,34)+vents(177,175,2,7,37)+
 bolt(40,48)+bolt(232,48)+bolt(42,190)+bolt(231,190));
}
const keyboard=(x,y)=>G('translate('+x+' '+y+')',P('M-17 21L1 0H105V10L88 31H-17Z','#af7950',3.3)+P('M-17 21L1 0H105L87 22Z',cream,3)+
 G('matrix(1 0 -.82 1 5 3)',repeat(2,j=>repeat(j?5:6,i=>R(i*15,2+j*8,j&&i===4?28:13,6,1.3,'#443027',1.6)+R(i*15,j*8,j&&i===4?28:13,5.6,1.3,'#fff4d8',1.4))))+shine('M-14 24h97',1.5));
let serial=0;
function monitor(portable,on){
 const id='glass'+(++serial);
 const frame=portable?'M79 62H188Q208 62 208 81V153Q208 174 188 174H78Q57 174 57 153V82Q57 62 79 62Z':'M74 44Q124 37 173 44Q198 47 200 73Q204 103 200 136Q198 161 174 164Q123 170 72 164Q49 161 47 138Q43 105 47 73Q49 48 74 44Z';
 const pane=portable?'M83 72H184Q197 72 197 85V151Q197 163 184 163H82Q68 163 68 150V85Q68 72 83 72Z':'M79 56Q122 49 170 56Q186 58 188 79Q192 104 188 132Q186 151 168 152Q122 157 77 152Q61 150 59 133Q56 104 59 78Q60 59 79 56Z';
 const body=portable?cabinet(43,49,179,151,42,21,21)+
 G('translate(0 1)',P('M91 45Q91 8 121 8H167Q194 8 194 42','none',18)+P('M91 45Q91 8 121 8H167Q194 8 194 42','none',12,'#ffdfae')+
 R(108,1,66,21,8,orange,3.6)+shine('M114 6Q117 3 130 4h35')+[78,180].map(x=>R(x+7,31,29,15,4,side,3)+R(x,34,26,13,4,cream,2.8)).join(''))+
 R(34,77,12,31,5,cream,2.7)+R(34,149,12,31,5,cream,2.7)+bolt(54,61)+bolt(210,61)+G('matrix(1 -.55 0 1 232 132)',vents(0,0,4,9,23)):
 P('M54 36Q106 3 175 5C242 5 255 16 260 84L262 135Q264 169 242 181L193 204Z',side,4.5)+
 P('M54 36Q106 3 175 5Q222 4 238 19L194 39Z','url(#roof)',2)+hatch('M211 42L239 22Q207 43 221 137Q227 177 261 147Q258 179 205 196Z')+shine('M182 34L228 18m-16 9l14 -6')+
 P('M36 74Q40 33 71 30Q123 23 175 30Q209 32 211 73L215 159Q217 207 182 207H68Q30 207 32 160Z',blue,4.6)+
 P('M36 151Q33 49 64 37Q93 27 168 33L103 37Q45 35 43 80Z','#93cdf9',0)+
 P('M209 68Q209 45 185 36L203 56L207 147Q209 184 185 199L211 184Z','#285983',0)+
 P('M229 37Q259 23 258 109L252 80Q249 42 229 37Z','#65a8db',0,ink,'opacity=".44"')+
 shine('M212 63L215 127m0 7v5M235 24q11 7 14 21',1.5)+
 P('M35 147Q36 195 68 197H172Q213 195 212 139L213 165Q211 204 180 204H70Q32 206 35 147','#2c6da7',0)+
 shine('M41 63Q45 36 75 33Q117 27 159 32m8 0q26 1 32 14',3)+
 hatch('M34 156Q41 198 79 197H157L173 204H68Q36 203 34 156M207 65Q203 38 186 33Q210 34 210 74Z')+
 (freshPaint?'':P('M222 54l17 -28m-14 24 9 -15M232 170l23 -32m-15 27 15 -20M140 34l19 1','none',1.15,'#092d67'))+
 G('matrix(1 -.47 0 1 226 112)',vents(0,0,4,10,25))+repeat(5,i=>R(153+i*10,175,5,19,2,black,1));
 return shadow(143,213,108)+G(face,foot(56,194)+foot(173,194)+foot(218,166)+body+
 G('translate(1 4)',P(frame,'#194e7b',3.4))+P(frame,cream,3.3)+G('translate(3.2 4) scale(.976 .975)',P(frame,'none',1.5,'#cc8649'))+P(pane,'url(#glass)',3.4)+
 (on?`<clipPath id="${id}">${P(pane,'white',0)}</clipPath><g clip-path="url(#${id})">`+G(portable?'translate(76 80) scale(1 .95)':'translate(66 63)',screen(portable))+P(pane,'url(#scan)',0)+'</g>':'')+
 G(portable?'translate(74 78)':'translate(64 61)',P('M0 24Q1 0 24 0Q11 6 6 22Q1 29 0 24Z','#fff',0,ink,'opacity=".19"')+shine('M4 10Q7 5 12 4',1.6))+
 (portable?led(64,186,0,6)+button(181,181,24)+keyboard(88,195):led(54,184,0,7)+button(73,179,19)+keyboard(71,198)));
}
function art(n){
 const shapes=[rack,online=>monitor(false,online),tower,online=>monitor(true,online),tape];
 let body;
 freshPaint=n.on;
 try{body=shapes[n.type](n.on)}finally{freshPaint=false}
 if(n.on)body=body.replace(/url\(#(enamel|navy|roof|ivory|hatch|fleck)\)/g,(_,id)=>'url(#clean-'+id+')');
 return '<svg viewBox="0 0 300 240" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+body+'</svg>';
}


// One timebase shared by all views. State belongs to the node, never to a DOM position.
function screen(portable){
 return portable? R(1,2,113,3,1,'#578557',0)+
 repeat(5,i=>R(2,12+i*13,111,8,1,'#243d34',0)+R(2,12+i*13,70,8,1,i%2?'#76db83':'#b2f883',0,ink,'class="bargraph"'))+
 P('M1 23H114M1 40H114M1 57H114M29 8V65M57 8V65M85 8V65','none',1,'#375443','class="trace"')+
 P('','none',3.8,'#a5ff87','class="trace"')+repeat(9,i=>R(2+i*12.5,70,9,5,1,'#a4f684',0,ink,'class="signal"')):
 '<g font-family="ibm-plex-mono,monospace" font-weight="600" font-size="10.8" fill="#a8fa92">'+repeat(9,i=>'<text class="row" xml:space="preserve"></text>')+'</g>'+R(0,0,6,3,0,'#daffa2',0,ink,'class="cursor"');
}
const logs=['[ OK ] link up','eth0: 1 Gbit/s','[ OK ] sshd','[ OK ] cron','> sync /var','  128 KiB sent','  exit 0','[ OK ] mounted','[ OK ] db ready','tcp: connected','GET /ping 200','  32 bytes','  0% loss','[ OK ] backup','> healthcheck','  mem: 421 MiB','  cpu: 12%','[ OK ] active'];
const commands=['$ uptime','  up 28 days','  load: 0.34','$ free -m','  ram   4096','  used   782','  free  3314','$ ping -c1 db','  64 bytes','  time=1.4ms','  0% loss'];
const clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>x*x*(3-2*x);
function terminal(v,t,b){
 let lines=logs,scroll=0,typed=99,waiting=false;
 if(!b){
   for(const [at,count] of [[.21,5],[2.07,3],[3.2,6],[5.32,4]])scroll+=clamp((t-at)/(.118*count))*count;
 }else{
   lines=commands;
   for(const [at,start,end] of [[0,0,3],[2.1,3,7],[4.31,7,11]]){
     if(t<at)break;
     const d=t-at;
     typed=2+Math.floor(clamp(d/.78)*(lines[start].length-2));
     waiting=d<1.25;
     scroll=start+clamp((d-1.25)/.39)*(end-start);
   }
 }
 const k=Math.floor(scroll),frac=scroll-k;
 for(let j=0;j<9;j++){
   const idx=k+j-7,el=v.rows[j],line=lines[(idx+lines.length)%lines.length];
   const s=j<2||j===8&&!frac?'':b&&j>=7&&line.startsWith("$")?line.slice(0,j===7&&waiting?typed:2):line;
   if(el.textContent!==s){el.textContent=s;el.setAttribute('fill',s[0]==="$"||s[0]===">"?'#e4ff96':'#99f79a')}
   const y=((j-6-frac)*12+62).toFixed(1);
   if(el.getAttribute('y')!==y)el.setAttribute('y',y);
 }
 const len=v.rows[7].textContent.length;
 v.cursor.setAttribute('transform','translate('+Math.min(110,len*6.48+1)+' 74)');
 v.cursor.style.opacity=frac?0:.72+.28*Math.cos(t*Math.PI*2*8/6.6);
}
function instrument(v,t,b){
 if(b){
   let d='';
   for(let i=0;i<=56;i++){
     const u=i/56*Math.PI*4-t*4*Math.PI/6.6;
     d+=(i?'L':'M')+(i*2)+' '+(38-17*Math.sin(u)-6*Math.sin(u*2+t*2*Math.PI/6.6)).toFixed(1);
   }
   v.trace[1].setAttribute('d',d);
   v.signal.forEach((e,i)=>e.style.opacity=i<5+3*Math.sin(t*2*Math.PI/6.6)?1:.19);
 }else{
   v.bars.forEach((e,i)=>{
     const k=(Math.floor((t+6.6-i*.11)/1.1))%6;
     e.setAttribute('width',[101,47,73,26,89,60][(k*(i%3+1)+i*5)%6]);
   });
 }
}
const visible=new Map(),mounted=new Map(),reduced=matchMedia('(prefers-reduced-motion: reduce)');
let time=0,stamp=performance.now(),timer=0;
function render(v){
 const n=v.n;
 if(!n.on)return;
 const b=n.b,sec=time*n.speed,phase=n.phase;
 const t=(sec/6.6+phase)%1*6.6;
 v.lamps.forEach((e,i)=>{
   const p=(sec/(i%2?3.69:5.13)+phase+i*.319)%1;
   const active=b? p<.055||p>.095&&p<.15||p>.215&&p<.285||p>.72&&p<.768:
       p<.12||p>.42&&p<.49||p>.83&&p<.86;
   const color=i%2?(active||reduced.matches?'#fff394':'#c17a25'):(active?'#d3ff73':'#42c96b');
   if(e.getAttribute('fill')!==color)e.setAttribute('fill',color);
 });
 if(n.type===1)terminal(v,reduced.matches?2.98:t,b);
 if(n.type===3)instrument(v,t,b);
 if(n.type===2)v.motors[0].setAttribute('transform','rotate('+((sec/(b?3.1:4.1)+phase)*360%360)+')');
 if(n.type===4){
   let angles;
   if(b){
     const q=sec/5.7+phase,p=q%1;
     const travel=Math.floor(q)+(.45*ease(clamp(p/.25))+.55*ease(clamp((p-.53)/.32)));
     angles=[travel*368,travel*438+29];
   }else angles=longReelAngles(time+phase*7);
   v.motors.forEach((e,i)=>e.setAttribute('transform','rotate('+(angles[i]%360)+')'));
 }
}
// Three seconds locked, four seconds differential. One extra relative turn
// reunites the index marks without a stop or phase jump at the seam.
function longReelAngles(seconds){
 const t=seconds%7,common=t*900/7,delta=180*ease(clamp((t-3)/4));
 return [common-delta,common+delta];
}
// Compensate for the card zoom and SVG scaling. Only the top plug moves.
const rackSizer=new ResizeObserver(entries=>{
 for(const {target} of entries){
   const svg=target.querySelector('svg'),top=svg?.querySelector('.rackTop');
   if(!top||!mounted.get(target)?.n.on)continue;
   const scale=svg.getScreenCTM()?.a;
   if(!scale)continue;
   const dx=2/scale;
   top.setAttribute('transform','translate('+dx+' 0)');
   svg.querySelector('.rackPlug').setAttribute('transform','translate('+dx+' 0)');
   const slope=dx/77;
   svg.querySelector('.rackLead').setAttribute('transform','matrix(1 0 '+(-slope)+' 1 '+(slope*(179+81*.052-3))+' 0)');
 }
});
const observer=new IntersectionObserver(entries=>{
 for(const e of entries){
   const v=mounted.get(e.target);
   if(e.isIntersecting&&v?.n.on){visible.set(e.target,v);render(v)}else visible.delete(e.target);
 }
 schedule();
});
function mount(el,n){
 unmount(el);el.innerHTML=art(n);
 const list=s=>[...el.querySelectorAll('.'+s)];
 const v={n,rows:list('row'),cursor:list('cursor')[0],motors:list('motor'),lamps:list('led'),bars:list('bargraph'),trace:list('trace'),signal:list('signal')};
 v.bars.forEach(e=>e.style.display=n.b?'none':'');
 [...v.trace,...v.signal].forEach(e=>e.style.display=n.b?'':'none');
 mounted.set(el,v);if(n.type===0&&n.on)rackSizer.observe(el);
 if(n.on){render(v);observer.observe(el)}
}
function unmount(el){rackSizer.unobserve(el);observer.unobserve(el);mounted.delete(el);visible.delete(el)}
function schedule(){
 clearTimeout(timer);
 if(!document.hidden&&!reduced.matches&&visible.size)timer=setTimeout(tick,40);
}
function tick(){
 const now=performance.now();
 if(!document.hidden&&!reduced.matches)time+=(now-stamp)/1000;
 stamp=now;
 visible.forEach(render);
 schedule();
}
function resumeClock(){stamp=performance.now();tick()}
document.addEventListener('visibilitychange',resumeClock);
reduced.addEventListener('change',resumeClock);

const names = ['服务器机架','CRT 一体机','塔式主机','便携式电脑','磁带计算机'];
const choices = list => names.map((_,i)=>i).filter(i=>!Array.isArray(list)||list.includes(i));
const seed = Math.random();
function slot(a, list, index) {
  const type = list[index % list.length], variant = Math.floor(index/list.length)%2;
  return `<span class="sticker" role="img" aria-label="${names[type]} · ${a.off?'离线':'在线'}" data-machine="${type}" data-variant="${variant}" data-id="${a.i}" data-power="${+!a.off}" data-position="${index}"></span>`;
}
function sync(root) {
  for(const el of mounted.keys()) if(!el.isConnected || !el.hasAttribute('data-machine')) unmount(el);
  for(const el of root.querySelectorAll('.sticker[data-machine]')){
    const {id,machine,variant,power,position} = el.dataset;
    const key = [id,machine,variant,power,position].join('/');
    if(mounted.get(el)?.n.key===key)continue;
    const idx=Number(position);
    mount(el,{key,type:+machine,on:power==='1',b:variant==='1',
      phase:(seed+idx*.27639320225)%1,speed:.963+((idx*37)%79)/1000});
  }
}
return {names,choices,slot,sync,thumbnail:type=>art({type,on:true})};
})();
