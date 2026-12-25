const F=require(process.argv[2]||'../foods.js');
const homes=['pan','north','south','east','west','central','northeast',...Object.keys(F.STATES)];
const PK={lose:1.2,maintain:1.0,gain:1.6};
function work(b,goal,sex,more){const bmi=b.w/Math.pow(b.h/100,2),bmr=10*b.w+6.25*b.h-5*b.age+(sex==='male'?5:-161),tdee=bmr*b.act;let t=goal==='lose'?tdee-500:goal==='gain'?tdee+300:tdee;t=Math.max(t,sex==='male'?1500:1200);t=Math.round(t/10)*10;
  let ref=b.w;if(bmi>25){const id=25*Math.pow(b.h/100,2);ref=id+.4*(b.w-id);}
  let p=Math.min(Math.round((more?1.6:PK[goal])*ref),Math.round(t*.35/4));return {target:t,protein:p,pmin:Math.round(.83*ref)};}
const B=[['female',34,68,160,1.375,'lose'],['female',55,62,150,1.2,'lose'],['male',42,82,170,1.375,'lose'],['male',28,72,175,1.55,'maintain'],['female',24,52,158,1.375,'maintain'],['male',23,62,176,1.725,'gain'],['male',30,95,180,1.55,'lose'],['female',30,80,162,1.55,'lose'],['male',26,85,185,1.9,'gain'],['female',45,70,155,1.2,'lose']];
const rk={};let n=0,errs=0,viol=[],worst=[],t0=Date.now(),low=0,shortN=0,soya=0,own=0,lunchOwn=0,ownDen=0,reps=0,dist={};const byT={};
for(const home of homes)for(const diet of ['veg','egg','nonveg'])for(const rule of Object.keys(F.RULES)){
  if(F.RULES[rule].veg&&diet!=='veg')continue;if(F.RULES[rule].meat&&diet!=='nonveg')continue;if(F.RULES[rule].day)continue;
  for(const more of [0,1])for(const [sex,age,w,h,act,goal] of B){
    if(more&&goal==='gain')continue;
    const r=work({w,h,age,act},goal,sex,more),plan={home,diet,rule,target:r.target,protein:r.protein,pmin:r.pmin,more,vd:diet==='veg'?[]:[1,5],vr:{20816:1}};
    if(rule==='jain'||rule==='vegan'||rule==='halal'||rule==='sikh')plan.vr=null;
    const seen={};
    for(let i=20812;i<20812+7;i++){
      let d;try{d=F.buildDay(plan,i);}catch(e){errs++;if(errs<6)console.log(home,diet,rule,i,e.message);continue;}
      n++;const o=d.off/plan.target;const b=Math.abs(o)<.03?'3%':Math.abs(o)<.05?'5%':Math.abs(o)<.08?'8%':'more';dist[b]=(dist[b]||0)+1;
      if(Math.abs(o)>=.05)worst.push([Math.round(o*100),plan.target,home,diet,rule,i,d.totK,d.vrat?'vrat':'']);
      const K=(more?'more ':'usual ')+diet+' '+(rule==='jain'||rule==='vegan'?rule:'')+' '+goal+' T'+plan.target;byT[K]=byT[K]||{n:0,p:0,pt:plan.protein,pmin:r.pmin,low:0,short:0,soya:0};const z=byT[K];z.n++;z.p+=d.totP;if(d.totP<r.pmin)z.low++;if(d.totP<plan.protein-8)z.short++;
      if(d.meals.some(m=>m.adds.some(x=>x.c.id==='soyachunks')))z.soya++;
      if(F.STATES[home]&&!d.vrat){ownDen++;if(d.meals[1].st.includes(home))lunchOwn++;own+=d.meals.filter(m=>m.st.includes(home)).length;}
      const R=d.vrat?'vrat':rule;
      d.meals.forEach((m,s)=>{if(seen[m.id]&&(s===1||s===3)&&!d.vrat){reps++;rk[home+' '+diet+' '+rule]=(rk[home+' '+diet+' '+rule]||0)+1;}seen[m.id]=1;
        const all=m.ps.concat(m.adds);all.forEach(x=>{for(const k in x.c.raw){const f=F.RAW[k].f;
          if(R==='jain'&&/[ORJME]/.test(f))viol.push([R,m.t,k]);if((R==='satvik'||R==='vrat')&&/O/.test(f))viol.push([R,m.t,k]);if(R==='vegan'&&/[DME]/.test(f))viol.push([R,m.t,k]);
          if((d.free||diet==='veg'||R==='vrat')&&/[ME]/.test(f))viol.push([diet,m.t,k]);if(R==='vrat'&&/[UG]/.test(f))viol.push([R,m.t,k]);if(R==='vrat'&&F.RAW[k].c==='g'&&!/kuttu|jhangora|sabudana|rajgira/.test(k))viol.push([R,m.t,k]);}});
        if(R==='jain'&&F.dwidal(all))viol.push(['dwidal',m.t,all.map(x=>x.c.id).join()]);});
    }
  }
}
console.log('days',n,'errors',errs,'ms/day',((Date.now()-t0)/n).toFixed(3),'violations',viol.length,JSON.stringify(viol.slice(0,8)));
console.log('close to target',JSON.stringify(dist),'repeats of a main meal in a week',reps);
console.log('own-state lunches',(lunchOwn/ownDen*100).toFixed(0)+'%','own-state meals a day',(own/ownDen).toFixed(2));
worst.sort((a,b)=>Math.abs(b[0])-Math.abs(a[0]));console.log(worst.length,'days off by 5%+\n'+worst.slice(0,6).map(x=>x.join(' ')).join('\n'));
Object.keys(byT).sort().forEach(k=>{const z=byT[k];console.log(k.padEnd(38),'aim',z.pt,'RDA',z.pmin,'got',(z.p/z.n).toFixed(0),'| under RDA',(z.low/z.n*100).toFixed(0)+'%','8 g short',(z.short/z.n*100).toFixed(0)+'%','soya days',(z.soya/z.n*100).toFixed(0)+'%');});

console.log('repeats by home',Object.entries(rk).sort((a,b)=>b[1]-a[1]).slice(0,12).map(x=>x.join(':')).join('  '));
