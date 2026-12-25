/* ---------- the steel plate ----------
   Every piece of food is a small picture (food/*.webp, made with tools/render) laid on one steel plate, from the
   same rounded amounts the text gives: one and a half roti is one round and one folded half. Pictures are 100 units
   to 10 cm of table; the number after each group is how many units a picture spans. */
var FOODCOL={t:['#EBCB92','#C99A55'],b:['#A9764A','#744A2A'],y:['#FFD35C','#E0A016'],g:['#79B356','#3F7A34'],r:['#CF5A3C','#93301F'],o:['#F3A24B','#CB6A1C'],w:['#FFFFFF','#E7E2D5'],p:['#8D5A83','#57304F'],k:['#E6BFA8','#BF8A70']};
var SPAN={},KINDOF={},PIC={};
/* kind : span : pictures */
'bowl:162:dal dalgreens dalveg sambar rasam masoor dalblack dalwhite dalbrown kadhi kadhipakora rajma chole chana ghugni lobia moong misal peas kootu saag greens palakpaneer paneer paneeryellow bhurji keema mixveg kurma undhiyu beans bhindi lauki pumpkin aloo dumaloo bharta tomato sev mash brinjal mushroom bamboo stew soybean gatte dumpling kuzhambu kersangri pithla zunka cabbage fishred fishyellow fishcoco fishwhite prawn chcurry chcoco chstew mutton eggcurry eggroast haleem dahi raita kheer blackkheer mishtidoi fruit pineapple chaat sundal sprouts kosambari makhana kanji panta thukpa chthukpa skyu daldhokli milkbowl redporridge madra chanadry gajar nadru capsicum|mound:162:rice jeerarice matta stickyrice khichdi pongal bajrakhichdi bisibele galho pulao biryani jadoh sawhchiar vangibath lemonrice curdrice poha indoripoha chura upma sabudana mudhi jhalmuri churamatar porridge porridgeyellow eggbhurji|disc:190:roti bajra mandua bhakri makki paratha missi thepla besanchilla greenchilla riceroti kulcha thalipeeth appam|disc:220:dosa|disc:170:khakhra|piece:150:luchi|piece:140:mudde sangati puttu|piece:135:idiyappam|piece:125:siddu|piece:120:idli|piece:115:momo|piece:100:litti baati toast|piece:95:handvo chhenapoda pav|piece:92:kebab|piece:86:dhokla patra|piece:80:chikki tilpitha|piece:76:whiteroll|piece:72:patty eggb|piece:66:khandvi muthiya|piece:62:paniyaram|single:170:omelette|single:135:tikka|single:125:fishfry|small:140:papad|small:95:salad|small:86:cchutney gchutney|dab:52:ghee gur|loose:95:apricots almonds peanuts rchana paneercubes soya|loose:185:banana steamban|loose:105:apple|loose:175:fruits|glass:102:chaas milk browndrink yellowdrink pinkdrink tea'.split('|').forEach(function(g){var a=g.split(':');a[2].split(' ').forEach(function(n){KINDOF[n]=a[0];SPAN[n]=+a[1];});});
/* picture = the foods it stands for (a food with no entry here has a picture of its own name) */
'dal=moongdalk chanadalk cholar muddapappu khattidal amti|masoor=masoordal tengadal|dalgreens=pappu soppu|dalveg=dalma dalcha dudhichana|dalblack=dalmakhani chainsoo nei|dalwhite=biulirdal|dalbrown=panchmel phaanu langardal kurthidal danyachiamti|kadhi=pulissery|kadhipakora=dubkikadhi kadhibari|rasam=pachipulusu|rajma=rajmak|chole=chanaros|chana=kalachanak kadala churkani|chanadry=chanab|ghugni=cornusli|lobia=lobiak tonak|moong=usal payar moonggathi|peas=cholia nimona ooti|kootu=khatkhate|saag=sarsonsaag kafuli masiyal sepubadi|greens=xaak haak|palakpaneer=paltofu churpi|paneer=paneersabzi tofusabzi vratpaneer|paneeryellow=chhanar chaman|bhurji=tofubhurji|keema=soyakeema mocha|mixveg=sabzi labra ghanta|gajar=gajarmatar|kurma=shukto vegstew avial olan sagu laukiyakhni dahialoo|beans=beansk poriyal usili|bhindi=bhindik|lauki=laukik posto khar|pumpkin=erissery kaddu shakchaat|aloo=aloosabzi kelasabzi gutke alooposto arbisabzi|bharta=chokha|tomato=tamchokha pavbhaji kelabhaji|sev=sevtameta|mash=pitika kelapitika bhorta kappa bhuttekees|brinjal=ennegayi|capsicum=bharwacap|mushroom=rugra chhaturai|bamboo=chakhwi sandhna rosep gudok eromba|stew=santula bai hinkejvu gundruk chamthong yam|soybean=tungrymbai kinema axone bekang|gatte=papadsabzi|dumpling=mangodi dhokar vadacurry|kuzhambu=ulavacharu|omelette=eggomelette|kersangri=kersangrik|cabbage=singju|fishred=fishcurry tenga ngatok|fishyellow=fishmustard|fishwhite=doimaach|prawn=prawncurry chingri|chcurry=chjhol|mutton=mutcurry|dahi=soydahi|raita=laukiraita tangthur|kheer=jhangorakheer makhanakheer|blackkheer=chakhao|fruit=fruitbowl|chaat=chanachaat|sprouts=sproutchaat|makhana=makhanak|panta=pantabhaat pakhala borebaasi|daldhokli=vagharelirotli|milkbowl=daliamilk oatsmilk oatssoy|rice=samak|pongal=samakkhichdi|khichdi=khichuri uradkhichdi fadakhichdi daliaveg|bajrakhichdi=bhattjaula|pulao=tehri masalabhaat|biryani=donne|sawhchiar=chgalho|lemonrice=pulihora|poha=pohaplate chirer|upma=samakupma|sabudana=sabukhichdi|chura=komalsaul pumaloi|porridge=zan paba|porridgeyellow=dhindo|bajra=bajraroti kutturoti rajgiraroti|mandua=khura ragirotti|makki=makkiroti|missi=missiroti|paratha=panparatha tofparatha alooparatha kelaparatha sattuparatha gobhiparatha gahatparatha|thepla=dudhithepla methiparatha|besanchilla=adai|greenchilla=moongchilla pesarattu|riceroti=setdosa neerdosa akkiroti chilka cgchila chakuli putharo ghavan amboli angakar pathiri|kulcha=khambir dibba girda|thalipeeth=sarvapindi|luchi=dhuska|baati=bafla|pav=pavroti|patty=bafauri kothimbir|whiteroll=fara dalpitha elaada chhangban awan|momo=vegmomo panmomo chmomo|tikka=chtikka|fishfry=fishgrill|salad=kachumber|cchutney=chutney|gchutney=greenchutney|ghee=ghee1|almonds=almond|peanuts=peanutsg|rchana=rchanag|apricots=apricotd|paneercubes=paneerg tofug|soya=soyachunks|banana=bananaf|apple=fruitf|milk=doodh soydoodh lassi|browndrink=sattudrink koozh ragijava raab|yellowdrink=nimbupani|pinkdrink=solkadhi nunchai|tea=kahwa'.split('|').forEach(function(g){var a=g.split('=');a[1].split(' ').forEach(function(id){PIC[id]=a[0];});});
function picOf(x){var P=x.c.P,id=P.id;if(id==='fruitbowl'&&/pineapple/.test(P.n))return 'pineapple';if(id==='fruitf'&&x.q>1.4)return 'fruits';return PIC[id]||(KINDOF[id]?id:P.u==='katori'?(P.grain?'rice':'dal'):P.u==='g'?'chcurry':P.u==='egg'?'eggcurry':'roti');}
/* every picture comes in two sizes; the small one is plenty for a plate up to about 120 points wide */
function picUrl(n,small){return '/food/'+(small?'s/':'')+n+'.webp';}
function r1(n){return Math.round(n*10)/10;}
/* long pieces lie one below the other: length and thickness */
var LONG={kebab:[76,21],khandvi:[37,20],muthiya:[37,21],whiteroll:[45,21],tilpitha:[50,21],puttu:[92,48]};
/* Where everything goes: a list of {n: picture, x, y, w: width, r: turn} from the bottom up, and the drinks beside it. */
function layPlate(ps){
  if(!ps.length)return {food:[],glass:[]};
  var B=[],M=[],E=[],G=[],D=[],L=[],o=[],W={bowl:B,glass:G,small:E,dab:D,loose:L};
  ps.forEach(function(x){var n=picOf(x),k=KINDOF[n];(W[k]||M).push({n:n,q:x.q,k:k});});
  if(!M.length&&!B.length){M=L.concat(E);E=[];}else E=E.concat(L);
  if(!M.length&&!B.length&&!E.length&&G.length){M=G;G=[];}
  E.sort(function(a,b){return (b.n==='papad')-(a.n==='papad');});
  var nb=B.length,nm=M.length,ne=E.length;
  function put(n,x,y,s,r,to){(to||o).push({n:n,x:r1(x),y:r1(y),w:r1(SPAN[n.replace(/2$/,'')]*s),r:r||0});}
  /* small things first: the papad leans under everything else */
  var se=nm===0?[[262,244],[98,244],[180,286]]:nm===1?(nb===0?[[272,262],[88,262],[272,98]]:[[280,nb>2?240:234],[80,nb>2?240:234],[256,286],[104,286]]):nm===2?[[181,290],[181,197],[294,182],[66,182]]:[[180,nb?196:92],[250,196],[110,196]];
  function small(f){E.forEach(function(e,i){if((e.n==='papad')!==f)return;var p=se[Math.min(i,se.length-1)],s=e.n==='papad'?.70:e.n==='salad'?.80:e.n==='banana'||e.n==='steamban'?.56:e.n==='apple'?.62:e.n==='fruits'?.46:.80;put(e.n,p[0],p[1],s*(nb>2?.9:1),0);});}
  small(true);
  /* bread, rice and pieces share the front */
  var one=nm===1&&M[0].k==='mound',ms=nb===0?(nm===1?1.26:1):nb<3?(one?1.22:nm===1?1.07:1):one?1:.9,cy=nb===0?180:nb<3?(one?238:236):246,xs=nm===1?[ne===1&&nb<3?168:180]:nm===2?[109,251]:[88,180,272],kk=nm===1?1:nm===2?.92:.62,mx=180,my=cy;
  M.forEach(function(m,i){
    var x=xs[Math.min(i,2)],y=cy+(nm===3&&i===1?18:0),s=ms*kk,q=m.q,j;if(!i){mx=x;my=y;}
    if(m.k==='mound'){if(/^(poha|indoripoha|upma|churamatar)$/.test(m.n)&&q<=1.5)q=q*2;put(m.n,x,y,s*(.74+.15*Math.min(q,2.6)),0);}
    else if(m.k==='disc'){
      var f=Math.floor(q+.01),h=q-f>.2,k=Math.min(f,3),b=s*(m.n==='dosa'?.86:1)*(f+(h?1:0)>1?.94:1),d=nm===1?1:.7;
      for(j=0;j<k;j++)put(m.n,x+(j-(k-1)/2)*24*d-(h&&k?9*d:0),y-(j-(k-1)/2)*11*d,b,(j*67+i*31)%360);
      if(h)put(m.n+'2',x+(k?26*d:0),y+(k?16*d:0),b,k?-24:-8);
      if(f>3)o[o.length-1].t='×'+f;
    }else if(m.k==='piece'){
      var np=Math.max(1,Math.min(10,Math.ceil(q-.01))),lg=LONG[m.n],fr=q-Math.floor(q+.01)>.2,per=lg?(np<4?1:np<7?2:3):np<3?np:np<5?2:np<7?3:np<9?4:5,full=lg?lg[0]:SPAN[m.n]*.74,room=(nm===1?(nb?188:212):nm===2?118:92),b2=Math.min(1.08*(nb===0&&nm===1?1.62:nm===1?1.1:1),room/(per*full*1.02)),rw=Math.ceil(np/per);
      for(j=0;j<np;j++){var ro=Math.floor(j/per),inr=Math.min(per,np-ro*per),g=full*b2*1.04;put(m.n,x-(inr-1)*g/2+(j%per)*g,y+(ro-(rw-1)/2)*(lg?lg[1]*b2*1.22:g*.92),b2*(fr&&j===np-1?.74:1),lg?-14+(j*5)%7:(j*23)%14-7);}
    }else put(m.n,x,y,(m.k==='glass'?1.7:m.k==='loose'?(m.n==='banana'||m.n==='steamban'?1.02:m.n==='fruits'?.92:nb===0&&nm===1?1.8:1.3):m.k==='small'?1.3:1.05)*(m.k==='loose'&&nm>1?.98:1)*(nm===1?1:.86)*(nb===0||nm>1?1:.94),0);
  });
  small(false);
  var bp=nb===1?(nm?[[180,103]]:[[180,180]]):nb===2?(nm?[[112,112],[248,112]]:[[111,174],[249,174]]):nb===3?(nm?[[84,150],[180,86],[276,150]]:[[112,124],[248,124],[180,240]]):nm?[[74,178],[134,90],[226,90],[286,178]]:[[113,113],[247,113],[113,247],[247,247]],bs=nb===1?(nm?1.09:1.52):nb===2?(nm?.94:1):nb===3?(nm?.78:.95):nm?.72:.90;
  B.forEach(function(b,i){var p=bp[Math.min(i,3)];put(b.n,p[0],p[1],bs*(b.q<=.55?.86:1),0);});
  D.forEach(function(d,i){put(d.n,nm?mx-(nm>1?18:26)+i*34:180+i*30,nm?my-(nb?10:22)-i*6:236,.74,i*70);});
  var gl=[];G.slice(0,2).forEach(function(g,i){put(g.n,G.length>1?(i?322:306):314,G.length>1?(i?226:312):300,1.06,0,gl);if(g.q>1.2)gl[i].t='×'+F.num(g.q);});
  return {food:o,glass:gl};
}
/* o: {s: small pictures, eaten, cls, label}. --i is the order in which the food is served. */
function plateSVG(ps,o){
  o=o||{};var L=layPlate(ps),n=0,g=L.glass.length,im=function(i){return (i.r?'<g transform="rotate('+i.r+' '+i.x+' '+i.y+')">':'')+'<image href="'+picUrl(i.n,o.s)+'" x="'+r1(i.x-i.w/2)+'" y="'+r1(i.y-i.w/2)+'" width="'+i.w+'" height="'+i.w+'"'+(o.cls==='pop'?' style="--i:'+(n++)+'"':'')+'/>'+(i.r?'</g>':'')+(i.t?'<text x="'+i.x+'" y="'+r1(i.y+8)+'" text-anchor="middle" class="pl-n">'+i.t+'</text>':'');};
  return '<svg class="plate'+(o.eaten?' eaten':'')+(o.cls?' '+o.cls:'')+'" viewBox="0 0 360 360" role="img" aria-label="'+esc(o.label||'')+'"><g'+(g?' transform="translate(-4 -6) scale(.93)"':'')+'><image href="'+picUrl('thali',o.s)+'" x="-1" y="-1" width="362" height="362"/><g class="food">'+L.food.map(im).join('')+'</g><path class="shine" d="M58 112A140 140 0 0 1 128 50" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity="0"/></g>'+(g?'<g class="food gl">'+L.glass.map(im).join('')+'</g>':'')+'</svg>';
}
/* every picture a plate needs, so it can be fetched before it is shown */
function plateUrls(ps){var L=layPlate(ps);return [picUrl('thali')].concat(L.food.concat(L.glass).map(function(i){return picUrl(i.n);}));}
/* The one thing a dish is known by: its picture stands for the dish in lists and on the kitchens map. A paratha or an idli is
   that thing itself; with plain roti or rice it is the dal or the curry; what only goes along never is. */
var PLAIN={},ALONG={};
'roti rice matta jeerarice stickyrice bajraroti bhakri makkiroti mandua mudde toast pavroti kulcha luchi putharo samak kutturoti rajgiraroti mudhi neerdosa appam pathiri angakar borebaasi chilka girda sangati zan idiyappam dhindo paba'.split(' ').forEach(function(k){PLAIN[k]=1;});
'dahi raita laukiraita chaas milk peanutsg almond paneerg tofug eggb chanab rchanag bananaf fruitf nunchai chai'.split(' ').forEach(function(k){ALONG[k]=1;});
function mainOf(ps){
  if(ps[0].c.P.grain&&!PLAIN[ps[0].c.id])return ps[0];
  return ps.filter(function(x){return !F.SIDE[x.c.id]&&!x.c.P.grain&&!ALONG[x.c.id];})[0]||ps[0];
}
/* the picture beside one line of a recipe */
function thumb(x){return '<img src="'+picUrl(picOf(x),1)+'" alt="" width="54" height="54" decoding="async">';}
