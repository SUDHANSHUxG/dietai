/* ---------- the steel plate ----------
   Draws exactly what is on the plate, from the same rounded amounts the text gives: one and a
   half roti is one round and one half round. Colour on the page comes from the food only. */
var FOODCOL={t:['#EBCB92','#C99A55'],b:['#A9764A','#744A2A'],y:['#FFD35C','#E0A016'],g:['#79B356','#3F7A34'],r:['#CF5A3C','#93301F'],o:['#F3A24B','#CB6A1C'],w:['#FFFFFF','#E7E2D5'],p:['#8D5A83','#57304F'],k:['#E6BFA8','#BF8A70']};
var KIND={};
'roti paratha missiroti bajraroti bhakri makkiroti mandua panparatha tofparatha alooparatha kelaparatha sattuparatha thepla dudhithepla khakhra kulcha khura appam dosa setdosa adai pesarattu neerdosa akkiroti chilka cgchila besanchilla moongchilla thalipeeth dibba sarvapindi chakuli dhuska khambir luchi methiparatha gobhiparatha girda gahatparatha ghavan amboli angakar pathiri ragirotti kutturoti rajgiraroti'.split(' ').forEach(function(k){KIND[k]='disc';});
'mudde litti baati bafla siddu dalpitha idli puttu idiyappam putharo paba sangati chhangban awan elaada'.split(' ').forEach(function(k){KIND[k]='ball';});
'dhokla handvo khandvi bafauri kothimbir paniyaram vegmomo panmomo chmomo muthiya fara kebab chikki chhenapoda eggb toast pavroti patra tilpitha'.split(' ').forEach(function(k){KIND[k]='piece';});
'pohaplate indoripoha chirer upma jhalmuri makhanak churamatar vagharelirotli samakupma'.split(' ').forEach(function(k){KIND[k]='mound';});
'kanji pantabhaat skyu thukpa chthukpa daliamilk daliaveg oatsmilk oatssoy redporridge'.split(' ').forEach(function(k){KIND[k]='big';});
'chaas lassi nimbupani solkadhi doodh soydoodh sattudrink koozh kahwa raab ragijava nunchai'.split(' ').forEach(function(k){KIND[k]='glass';});
'bananaf steamban fruitf'.split(' ').forEach(function(k){KIND[k]='fruit';});
'almond rchanag peanutsg apricotd'.split(' ').forEach(function(k){KIND[k]='nut';});
'chutney greenchutney ghee1 gur'.split(' ').forEach(function(k){KIND[k]='dab';});
KIND.kachumber='salad';KIND.papad='papad';KIND.chtikka=KIND.fishfry=KIND.fishgrill='chunk';KIND.soyachunks=KIND.paneerg=KIND.tofug='cubes';KIND.mishtidoi='kat';
function kindOf(x){var P=x.c.P;return KIND[P.id]||(P.u==='katori'&&P.grain?'mound':P.u==='egg'?(P.id==='eggomelette'||P.id==='eggbhurji'?'mound':'kat'):'kat');}
function r1(n){return Math.round(n*10)/10;}
function dots(cx,cy,r,n,size,col,seed){var o='',s=seed||7;for(var i=0;i<n;i++){var a=i*2.39996+s,d=Math.sqrt((i+.5)/n)*r*(.9+.1*Math.sin(i*7+s));o+='<circle cx="'+r1(cx+Math.cos(a)*d)+'" cy="'+r1(cy+Math.sin(a)*d*.94)+'" r="'+size+'"/>';}return '<g fill="'+col+'">'+o+'</g>';}
function katori(x,y,r,c,k,q){
  var f=FOODCOL[c.P.col]||FOODCOL.y,ri=r*.8,id=c.P.id,o='<circle cx="'+x+'" cy="'+(y+3)+'" r="'+r+'" fill="#7F8B93" opacity=".35"/><circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="url(#gRim)"/><circle cx="'+x+'" cy="'+y+'" r="'+r1(r*.88)+'" fill="#8E9AA2"/>';
  o+='<circle cx="'+x+'" cy="'+y+'" r="'+r1(ri)+'" fill="'+f[1]+'"/><circle cx="'+r1(x-ri*.07)+'" cy="'+r1(y-ri*.09)+'" r="'+r1(ri*.9)+'" fill="'+f[0]+'"/>';
  if(k==='egg'){var n=Math.min(4,Math.round(q));for(var i=0;i<n;i++){var ex=x+(n>1?(i%2?1:-1)*ri*.36:0),ey=y+(n>2?(i<2?-1:1)*ri*.36:0);o+='<ellipse cx="'+r1(ex)+'" cy="'+r1(ey)+'" rx="'+r1(ri*.36)+'" ry="'+r1(ri*.28)+'" fill="#FFFDF6"/><circle cx="'+r1(ex)+'" cy="'+r1(ey)+'" r="'+r1(ri*.15)+'" fill="#F5B301"/>';}return o;}
  if(/paneer|tofu|chaman|chhanar|bhurji/.test(id))o+=cubes(x,y,ri*.62,6,'#FFFDF3','#E9DFC4');
  else if(/^(ch|mut|kori)/.test(id)&&c.P.u==='g')o+=chunks(x,y,ri*.58,5,'#B4633A','#8A4525');
  else if(/^(fish|tenga|doimaach|ngatok)/.test(id))o+=chunks(x,y,ri*.5,3,'#F0D9BE','#C9A27A',1);
  else if(/^(prawncurry|chingri)$/.test(id))o+=chunks(x,y,ri*.55,5,'#F7B79C','#E07F5C');
  else if(/rajma/.test(id))o+=dots(x,y,ri*.7,15,3.6,'#6E2418',11);
  else if(/chole|chana|kadala|ghugni|lobia|usal|payar|madra|sundal|cholia|misal|gathi|ros|churkani|ooti|sprout/.test(id))o+=dots(x,y,ri*.7,16,3.3,shade(f[1]),17);
  else if(/dahi|raita|curd|yakhni/.test(id))o+='<path d="M'+r1(x-ri*.5)+' '+y+'q'+r1(ri*.25)+' '+r1(-ri*.3)+' '+r1(ri*.5)+' 0t'+r1(ri*.5)+' 0" fill="none" stroke="#DAD4C4" stroke-width="3" stroke-linecap="round"/>'+(id==='raita'?dots(x,y,ri*.6,6,2.6,'#79B356',5):'');
  else if(/^(kanji|pantabhaat|pakhala|boreb)/.test(id))o+='';
  else if(f===FOODCOL.g)o+=dots(x,y,ri*.72,14,3,'#2F6429',23)+dots(x,y,ri*.6,5,2.4,'#F6C65B',29);
  else o+=dots(x,y,ri*.6,4,2.6,'#C2410C',3)+dots(x,y,ri*.66,5,2.2,'#3F7A34',31);
  return o+'<path d="M'+r1(x-r*.7)+' '+r1(y-r*.62)+'A'+r1(r*.94)+' '+r1(r*.94)+' 0 0 1 '+r1(x+r*.12)+' '+r1(y-r*.92)+'" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".85"/>';
}
function shade(h){var n=parseInt(h.slice(1),16),f=.72;return '#'+[n>>16,n>>8&255,n&255].map(function(v){return ('0'+Math.round(v*f).toString(16)).slice(-2);}).join('');}
function cubes(x,y,r,n,a,b){var o='',P=[[-.55,-.4],[.1,-.55],[.6,-.1],[-.2,.1],[.35,.45],[-.6,.45],[0,.75],[.75,.55]];for(var i=0;i<Math.min(n,8);i++){var cx=x+P[i][0]*r,cy=y+P[i][1]*r;o+='<rect x="'+r1(cx-6)+'" y="'+r1(cy-5)+'" width="13" height="11" rx="2.5" fill="'+b+'"/><rect x="'+r1(cx-6)+'" y="'+r1(cy-6)+'" width="13" height="10" rx="2.5" fill="'+a+'"/>';}return o;}
function chunks(x,y,r,n,a,b,flat){var o='',P=[[-.5,-.35],[.45,-.45],[0,.15],[-.55,.5],[.55,.45]];for(var i=0;i<n;i++){var cx=x+P[i][0]*r,cy=y+P[i][1]*r;o+='<ellipse cx="'+r1(cx)+'" cy="'+r1(cy+1.5)+'" rx="'+(flat?13:9.5)+'" ry="'+(flat?7.5:7.5)+'" fill="'+b+'" transform="rotate('+(i*37%60-30)+' '+r1(cx)+' '+r1(cy)+')"/><ellipse cx="'+r1(cx)+'" cy="'+r1(cy)+'" rx="'+(flat?12.5:9)+'" ry="'+(flat?6.6:6.6)+'" fill="'+a+'" transform="rotate('+(i*37%60-30)+' '+r1(cx)+' '+r1(cy)+')"/>';}return o;}
function disc(x,y,r,c,half){
  var f=FOODCOL[c.P.col]||FOODCOL.t,big=/dosa|pesarattu|adai/.test(c.P.id),o;
  if(half)o='<path d="M'+(x-r)+' '+y+'a'+r+' '+r+' 0 0 0 '+(2*r)+' 0z" fill="'+f[1]+'"/><path d="M'+(x-r+2)+' '+(y)+'a'+(r-2)+' '+(r-2.5)+' 0 0 0 '+(2*r-4)+' 0z" fill="'+f[0]+'"/>'+spots(x,y+r*.42,r*.5,5,f[1]);
  else o='<circle cx="'+x+'" cy="'+(y+2)+'" r="'+r+'" fill="'+f[1]+'"/><circle cx="'+x+'" cy="'+y+'" r="'+(r-1)+'" fill="'+f[0]+'"/>'+(big?'<circle cx="'+x+'" cy="'+y+'" r="'+r1(r*.62)+'" fill="none" stroke="'+f[1]+'" stroke-width="1.6" opacity=".6"/><circle cx="'+x+'" cy="'+y+'" r="'+r1(r*.34)+'" fill="none" stroke="'+f[1]+'" stroke-width="1.6" opacity=".6"/>':spots(x,y,r*.7,9,f[1]));
  return o;
}
function spots(x,y,r,n,col){return '<g opacity=".55">'+dots(x,y,r,n,3.4,col,13)+'</g>';}
/* Lays the parts out on the plate and returns the SVG. */
function plateSVG(ps,o){
  o=o||{};var K=[],G=[],B='',out='',glass='',sal='',dab=0;
  ps.forEach(function(x){var k=kindOf(x);(k==='kat'||k==='big'?K:G).push({x:x,k:k});});
  var n=K.length,big=K.some(function(z){return z.k==='big';}),pos=n===1?[[180,big?168:114]]:n===2?[[118,116],[242,116]]:n===3?[[88,152],[180,96],[272,152]]:[[86,166],[142,100],[218,100],[274,166]];
  var base=n>=3?254:n?246:182;
  K.forEach(function(z,i){var q=z.x.q,u=z.x.c.P.u,r=z.k==='big'?96:u==='g'?58+Math.min(8,(q-100)/14):u==='egg'?58:46+Math.min(3,q)*11;r=Math.min(r,n>=4?47:n===3?52:n===2?60:z.k==='big'?98:70);
    var p=pos[Math.min(i,pos.length-1)];
    if(z.k==='big')out+=katori(p[0],p[1],r,z.x.c,'',q)+(/thukpa/.test(z.x.c.id)?'<g fill="none" stroke="#FFF3D6" stroke-width="4" stroke-linecap="round" opacity=".9"><path d="M130 160q25-22 50 0t48-4M126 182q28 22 54 2t52 6M140 202q24-14 46 2t38-6"/></g>'+cubes(182,150,34,4,'#79B356','#3F7A34'):dots(p[0],p[1],r*.55,16,4,/kanji/.test(z.x.c.id)?'#FFF6EE':/panta/.test(z.x.c.id)?'#DDD6C4':'#fff',9));
    else out+=katori(p[0],p[1],r1(r),z.x.c,u==='egg'?'egg':'',q);});
  /* grains and pieces share the front of the plate */
  var main=G.filter(function(z){return /disc|ball|piece|mound|chunk/.test(z.k);}),m=main.length,xs=m===1?[180]:m===2?[122,240]:[96,180,264];
  main.forEach(function(z,i){
    var c=z.x.c,q=z.x.q,cx=xs[Math.min(i,2)],cy=base,f=FOODCOL[c.P.col]||FOODCOL.t,j;
    if(big)cy=286;
    if(z.k==='mound'){var rx=(m>1?34:44)+Math.min(q,3)*(m>1?12:17),ry=rx*.6;if(big){rx*=.7;ry*=.7;}
      out+='<ellipse cx="'+cx+'" cy="'+r1(cy+4)+'" rx="'+r1(rx)+'" ry="'+r1(ry)+'" fill="'+f[1]+'"/><ellipse cx="'+cx+'" cy="'+cy+'" rx="'+r1(rx-1)+'" ry="'+r1(ry-1)+'" fill="'+f[0]+'"/><g opacity=".7">'+dots(cx,cy,ry*.95,22,2.2,f===FOODCOL.w?'#D9D2BF':f[1],19)+'</g>'+(f===FOODCOL.w||f===FOODCOL.k?'':dots(cx,cy,ry*.7,6,2.6,'#3F7A34',37));}
    else if(z.k==='disc'){var R=/dosa|pesarattu|adai|akki/.test(c.P.id)?58:/luchi|khakhra|chilla|cgchila|chakuli|dhuska/.test(c.P.id)?42:50,full=Math.floor(q+.01),half=q-full>.2;if(m>1)R*=.82;if(big)R*=.62;if(n>=3)R*=.86;
      var cnt=Math.min(4,full),tot=cnt+(half?1:0),gap=tot>3?26:tot>1?34:0,x0=cx-(tot-1)*gap/2;
      for(j=0;j<cnt;j++)out+=disc(r1(x0+j*gap),r1(cy-(j%2?3:0)),r1(R),c);
      if(half)out+=disc(r1(x0+cnt*gap+(cnt?6:0)),r1(cy-R*.2),r1(R),c,1);
      if(full>4)out+='<text x="'+cx+'" y="'+r1(cy+6)+'" text-anchor="middle" class="pl-n">×'+full+'</text>';}
    else if(z.k==='ball'){var nB=Math.min(6,Math.ceil(q-.01)),frac=q-Math.floor(q+.01)>.2,col=f,rr=/mudde/.test(c.P.id)?44:/litti|baati|bafla|siddu/.test(c.P.id)?33:30,step=rr*(nB>3?1.25:1.7),xx=cx-(Math.min(nB,3)-1)*step/2;if(big)rr*=.7;
      for(j=0;j<nB;j++){var bx=xx+(j%3)*step,by=cy+(nB>3?(j<3?-20:22):0),r0=frac&&j===nB-1?rr*.72:rr;out+='<ellipse cx="'+r1(bx)+'" cy="'+r1(by+4)+'" rx="'+r1(r0)+'" ry="'+r1(r0*.76)+'" fill="'+col[1]+'"/><ellipse cx="'+r1(bx)+'" cy="'+r1(by)+'" rx="'+r1(r0-1)+'" ry="'+r1(r0*.72)+'" fill="'+col[0]+'"/><ellipse cx="'+r1(bx-r0*.25)+'" cy="'+r1(by-r0*.25)+'" rx="'+r1(r0*.34)+'" ry="'+r1(r0*.18)+'" fill="#fff" opacity=".45"/>';}}
    else if(z.k==='piece'){var np=Math.min(10,Math.round(q)),per=np>6?5:np>4?3:np,w=c.P.id==='toast'||c.P.id==='pavroti'?46:c.P.id==='eggb'?36:34,g2=w+6,rowsN=Math.ceil(np/per);
      for(j=0;j<np;j++){var rw=Math.floor(j/per),inRow=Math.min(per,np-rw*per),px=cx-(inRow-1)*g2/2+(j%per)*g2,py=cy+(rw-(rowsN-1)/2)*(w*.92);
        if(c.P.id==='eggb')out+='<ellipse cx="'+r1(px)+'" cy="'+r1(py+2)+'" rx="17" ry="13" fill="#DDD7C8"/><ellipse cx="'+r1(px)+'" cy="'+r1(py)+'" rx="16.5" ry="12.5" fill="#fff"/><circle cx="'+r1(px)+'" cy="'+r1(py)+'" r="6.5" fill="#F5B301"/>';
        else if(/momo/.test(c.P.id))out+='<path d="M'+r1(px-16)+' '+r1(py+8)+'q0-22 16-24q16 2 16 24q-16 9-32 0z" fill="#EDE6D8"/><path d="M'+r1(px-15)+' '+r1(py+6)+'q1-19 15-21q14 2 15 21q-15 7-30 0z" fill="#FFFDF7"/><path d="M'+r1(px-7)+' '+r1(py-2)+'q7-11 7-12q0 1 7 12M'+r1(px)+' '+r1(py-13)+'v13" fill="none" stroke="#D9D0BC" stroke-width="1.6"/>';
        else out+='<rect x="'+r1(px-w/2)+'" y="'+r1(py-w*.38+3)+'" width="'+w+'" height="'+r1(w*.76)+'" rx="7" fill="'+f[1]+'"/><rect x="'+r1(px-w/2)+'" y="'+r1(py-w*.38)+'" width="'+w+'" height="'+r1(w*.76)+'" rx="7" fill="'+f[0]+'"/><circle cx="'+r1(px+5)+'" cy="'+r1(py-3)+'" r="2" fill="#3F7A34"/><circle cx="'+r1(px-6)+'" cy="'+r1(py+4)+'" r="1.8" fill="#3F7A34"/>';}}
    else if(z.k==='chunk')out+='<g transform="translate('+(cx-180)+' 0)">'+chunks(180,cy,52,5,/fish/.test(c.P.id)?'#E9B87C':'#D9703A',/fish/.test(c.P.id)?'#B9813F':'#A2461C',/fish/.test(c.P.id))+'</g>';
  });
  /* the small things at the edge */
  var edge=[[268,248],[92,250],[262,282],[104,284]],e=m>1||n>=3?[[284,214],[76,214],[232,292],[128,292]]:edge,ei=0;
  if(big)e=[[284,256],[76,256],[232,300],[128,300]];
  var nuts=G.filter(function(z){return z.k==='nut';}).length,nutI=0;
  G.forEach(function(z){
    var c=z.x.c,q=z.x.q,f=FOODCOL[c.P.col]||FOODCOL.t,p;
    if(/disc|ball|piece|mound|chunk/.test(z.k))return;
    if(z.k==='glass'){glass+='<g class="gl"><path d="M300 262h50l-6 74h-38z" fill="url(#gRim)"/><path d="M344 336l6-74" stroke="#8E9AA2" stroke-width="1.5"/><ellipse cx="325" cy="262" rx="25" ry="8" fill="#8E9AA2"/><ellipse cx="325" cy="263" rx="22" ry="6.2" fill="'+f[0]+'"/>'+(q>1.2?'<text x="325" y="308" text-anchor="middle" class="pl-n">×'+F.num(q)+'</text>':'')+'</g>';return;}
    p=!K.length&&!m?[180,182]:e[Math.min(ei++,3)];
    if(z.k==='salad')out+='<g><circle cx="'+(p[0]-9)+'" cy="'+(p[1]-6)+'" r="11" fill="#5E9A45"/><circle cx="'+(p[0]-9)+'" cy="'+(p[1]-6)+'" r="9" fill="#E3F0C4"/><circle cx="'+(p[0]+9)+'" cy="'+(p[1]-3)+'" r="10" fill="#C8412B"/><circle cx="'+(p[0]+9)+'" cy="'+(p[1]-3)+'" r="7" fill="#E8705A"/><circle cx="'+(p[0]-1)+'" cy="'+(p[1]+10)+'" r="10" fill="#5E9A45"/><circle cx="'+(p[0]-1)+'" cy="'+(p[1]+10)+'" r="8" fill="#E3F0C4"/></g>';
    else if(z.k==='papad')out+='<ellipse cx="'+p[0]+'" cy="'+p[1]+'" rx="27" ry="24" fill="#E8C061"/><ellipse cx="'+p[0]+'" cy="'+(p[1]-1)+'" rx="25" ry="22" fill="#F8DE94"/>'+dots(p[0],p[1],17,8,1.6,'#B98A2B',43);
    else if(z.k==='dab')out+='<path d="M'+(p[0]-15)+' '+(p[1]+3)+'q2-15 16-14q15 1 14 13q-3 11-16 10q-13 0-14-9z" fill="'+f[1]+'"/><path d="M'+(p[0]-12)+' '+(p[1]+1)+'q2-11 13-11q11 1 11 10q-3 8-13 7q-10 0-11-6z" fill="'+f[0]+'"/>';
    else if(z.k==='fruit'){var alone=!K.length&&!m,s=alone?1.5:1,cntF=Math.min(3,Math.ceil(q-.01));for(var t=0;t<cntF;t++){var fx=p[0]+(alone?(t-(cntF-1)/2)*70-(G.length>1&&!glass?26:0):t*14);out+=/ban/.test(c.P.id)?'<path transform="translate('+fx+' '+p[1]+') scale('+s+')" d="M-26 -12q8 26 38 22q9-2 13-9q-22 5-38-17q-5-5-13 4z" fill="#F4C430" stroke="#C79A12" stroke-width="2" stroke-linejoin="round"/>':'<g transform="translate('+fx+' '+p[1]+') scale('+s+')"><circle r="18" fill="#B4341F"/><circle cx="-1.5" cy="-1.5" r="16.5" fill="#DB5038"/><path d="M0-16q1-9 8-11" stroke="#6B4423" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M4-21q9-7 14 0q-7 5-14 0z" fill="#4E8F3A"/></g>';}}
    else if(z.k==='nut')out+=dots(p[0]+(!K.length&&!m&&G.length>1?(nuts>1&&!nutI++?-46:52):0),p[1]+(!K.length&&!m&&G.length>1?(nuts>1?0:16):0),!K.length&&!m?(G.length>1?24:40):19,Math.min(24,Math.max(c.P.id==='apricotd'?1:6,Math.round(q/(c.P.u==='g'?2:1)))),c.P.id==='apricotd'?8:c.P.id==='almond'?5:4,c.P.id==='apricotd'?'#E08A2E':c.P.id==='almond'?'#9A5B2E':'#DDB06A',9);
    else if(z.k==='cubes')out+=cubes(p[0],p[1],24,c.P.id==='soyachunks'?6:5,c.P.id==='soyachunks'?'#B98B56':'#FFFDF3',c.P.id==='soyachunks'?'#8A6238':'#E3D8BC');
  });
  if(!K.length){var one=main.length<2;out='<g transform="translate(180 182) scale('+(one?1.42:1.12)+') translate(-180 -182)">'+out+'</g>';}
  var cls='plate'+(o.eaten?' eaten':'')+(o.cls?' '+o.cls:'');
  return '<svg class="'+cls+'" viewBox="0 0 360 360" role="img" aria-label="'+esc(o.label||'')+'"><ellipse cx="180" cy="338" rx="140" ry="12" fill="#22262A" opacity=".08"/><circle cx="180" cy="180" r="170" fill="url(#gRim)"/><circle cx="180" cy="180" r="169" fill="none" stroke="#8E9AA2" stroke-width="1" opacity=".6"/><circle cx="180" cy="180" r="153" fill="url(#gSteel)"/><circle cx="180" cy="180" r="153" fill="none" stroke="#fff" stroke-width="2.5" opacity=".9"/><circle cx="180" cy="180" r="149" fill="none" stroke="#8E9AA2" stroke-width="1" opacity=".5"/><path class="shine" d="M70 110A140 140 0 0 1 150 45" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".75"/><g class="food">'+out+'</g>'+(glass?'<g class="food">'+glass+'</g>':'')+'</svg>';
}
