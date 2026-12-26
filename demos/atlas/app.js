'use strict';
const index=new Map(DATA.map(d=>[d[0],d]));
const pos=d=>[+d[0].slice(1,4)-277,2817-Number(d[0].slice(5))];
const grid=new Map(DATA.map(d=>[pos(d).join(),d]));
let current=index.get(query.get('cell'))||index.get('E326N2787');
let layer=['green','built','light'].indexOf(query.get('layer'));
if(layer<0)layer=2;
let mode=['2015','2020','change'].indexOf(query.get('view'));
if(mode<0)mode=1;
const value=(d,k)=>d[3+2*k],end=(d,k)=>d[4+2*k],delta=(d,k)=>+(end(d,k)-value(d,k)).toFixed(2);
const tops=[100,75,360],limits=[20,10,50];
const topColors=[[80,255,170],[255,161,103],[255,218,104]];
const shade=(a,b,p)=>'rgb('+a.map((n,i)=>Math.round(n+(b[i]-n)*Math.min(p,1))).join(',')+')';
const title=k=>[tr('Vegetation','الغطاء النباتي'),tr('Buildings','المباني'),tr('Night light','الإضاءة الليلية')][k];
const unit=k=>k===2?'nW/cm²/sr':tr('ha','هكتار');
const signed=v=>'<bdi dir="ltr">'+(v>0?'+':'')+fmt(v)+'</bdi>';
function tabs(id,labels,sel){
  return '<div class="tabs">'+labels.map((x,i)=>'<button id="'+id+i+'" aria-pressed="'+(i===sel)+'">'+x+'</button>').join('')+'</div>';
}
function render(){
  shell(tr('Dubai in three layers','دبي في ثلاث طبقات'),tr('Satellite atlas   /   1 km grid','أطلس الأقمار الصناعية   /   شبكة ١ كم'),
    tr('Pick a square to compare vegetation, buildings and night light between 2015 and 2020.','اختر مربعاً لمقارنة الغطاء النباتي والمباني والإضاءة الليلية بين 2015 و2020.'),
    '<p>'+tr('Each square is 1 km across. The grid includes water and partial edge cells. UTM 40N, north up. The coordinates are cell centres. No district boundaries are inferred.','عرض المربع كيلومتر واحد. تشمل الشبكة المياه وأجزاء المربعات الحدودية. الشمال في الأعلى والإحداثيات لمراكز المربعات وليست حدوداً للأحياء.')+'</p><p>'+tr('Landsat dry-season vegetation above NDVI 0.20 includes crops and shrubs. Rain can affect the result. GHSL building footprint is interpolated in both years. VIIRS measures mean radiance with sea counted as zero. It can include light spilling into nearby areas.','يشمل الغطاء النباتي في موسم الجفاف المحاصيل والشجيرات فوق عتبة 0.20 لمؤشر NDVI ويتأثر بالمطر. مساحة المباني تقدير بالاستيفاء للسنتين من GHSL. يقيس VIIRS متوسط الإشعاع مع احتساب البحر بصفر وقد يتأثر بضوء المناطق المجاورة.')+'</p><p>'+tr('Brightness follows a square-root scale, fixed across years within each layer. Change equals 2020 minus 2015. Blue means a decrease, orange an increase. Extreme changes share the end colour. The table gives the actual values.','تستخدم الألوان مقياس الجذر التربيعي نفسه للسنتين في كل طبقة. التغير يساوي قيمة 2020 ناقص قيمة 2015. الأزرق انخفاض والبرتقالي ارتفاع. تشترك القيم المتطرفة في اللون الأخير ويعرض الجدول القيم الفعلية.')+'</p>');
  $('tool').innerHTML='<div class="line">'+tabs('l',[0,1,2].map(title),layer)+tabs('m',['2015','2020',tr('Change','التغير')],mode)+'</div>'+
    '<div class="grid"><section class="map"><div class="line"><b id="label"></b><bdi id="pin"></bdi><b>↑ N</b></div><canvas id="map" width="1152" height="1128" tabindex="0" aria-label="'+tr('Select grid cell with arrow keys or by tapping the map','اختر مربعاً بالأسهم أو بالضغط على الخريطة')+'"></canvas><div id="scale" class="scale"></div></section>'+
    '<section class="box"><div class="line"><h2>'+tr('Cell detail','تفاصيل المربع')+'</h2><span class="badge">5,226 '+tr('cells','مربعاً')+'</span></div>'+
    '<form class="find" id="find"><label>'+tr('Grid ID','رمز المربع')+'<input id="cell" dir="ltr" maxlength="12" autocomplete="off" spellcheck="false"></label><button>'+tr('Find','بحث')+'</button></form>'+
    '<div id="summary" aria-live="polite"></div><div id="matches"></div><div id="detail"></div>'+
    '<p class="hint note">'+tr('Vegetation and built-up area in hectares. Building estimates are interpolated. Night light uses a separate radiance unit.','الغطاء النباتي ومساحة المباني بالهكتار. تقديرات المباني بالاستيفاء والإضاءة بوحدة إشعاع مختلفة.')+'</p>'+
    '<div class="line actions"><button id="save">'+tr('Cell CSV ↓','تنزيل CSV ↓')+'</button><button id="copy">'+tr('Share cell ↗','مشاركة المربع ↗')+'</button></div><input id="url" aria-label="URL" hidden readonly dir="ltr">'+
    '<p class="hint">'+tr('Tap the grid or use the arrow keys. Outside the study area, the closest square is selected.','اضغط على الشبكة أو استخدم الأسهم. خارج نطاق الدراسة نختار أقرب مربع.')+'</p></section></div>';
  for(const i of [0,1,2]){
    $('l'+i).onclick=()=>{layer=i;paint();$('l'+i).focus()};
    $('m'+i).onclick=()=>{mode=i;paint();$('m'+i).focus()};
  }
  $('find').onsubmit=e=>{
    e.preventDefault();
    const c=index.get($('cell').value.trim().toUpperCase());
    if(c){current=c;paint()}else $('summary').textContent=tr('Unknown square. Try E326N2787.','المربع غير موجود. جرب E326N2787.');
  };
  $('map').onclick=e=>{
    const r=e.target.getBoundingClientRect();
    const x=Math.floor((e.clientX-r.left)*96/r.width),y=Math.floor((e.clientY-r.top)*94/r.height);
    let nearest=Infinity;
    for(const d of DATA){const [a,b]=pos(d),dist=(a-x)**2+(b-y)**2;if(dist<nearest){nearest=dist;current=d}}
    paint();
  };
  $('map').onkeydown=e=>{
    const step={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if(!step)return;
    e.preventDefault();
    const [x,y]=pos(current);
    for(let i=1;i<96;i++){const d=grid.get([x+i*step[0],y+i*step[1]].join());if(d){current=d;paint();break}}
  };
  $('save').onclick=()=>csv('taza-'+current[0],[['cell','lon','lat','green_ha_2015','green_ha_2020','built_ha_2015_interpolated','built_ha_2020_interpolated','radiance_nW_cm2_sr_2015','radiance_nW_cm2_sr_2020'],current]);
  $('copy').onclick=async()=>{
    const link=$('canonical').href+'?'+new URLSearchParams({cell:current[0],layer:['green','built','light'][layer],view:['2015','2020','change'][mode],lang:ar?'ar':'en'});
    $('url').hidden=false;$('url').value=link;$('url').select();
    try{await navigator.clipboard.writeText(link);$('copy').textContent=tr('Copied ✓','تم النسخ ✓')}catch{}
  };
  paint();
}
const peaks=[0,1,2].map(k=>DATA.reduce((a,d)=>end(d,k)>end(a,k)?d:a));
function paint(){
  $('url').hidden=true;
  $('copy').textContent=tr('Share cell ↗','مشاركة المربع ↗');
  for(const i of [0,1,2]){
    $('l'+i).setAttribute('aria-pressed',i===layer);
    $('m'+i).setAttribute('aria-pressed',i===mode);
  }
  const ctx=$('map').getContext('2d'),diff=mode===2,limit=diff?limits[layer]:tops[layer];
  ctx.clearRect(0,0,1152,1128);
  const color=v=>shade([28,57,76],diff?(v<0?[77,188,255]:[255,150,69]):topColors[layer],Math.sqrt(Math.abs(v)/limit));
  for(const d of DATA){
    const [x,y]=pos(d);
    ctx.fillStyle=color(diff?delta(d,layer):d[3+2*layer+mode]);
    ctx.fillRect(x*12,y*12,12,12);
  }
  const [x,y]=pos(current);
  ctx.beginPath();ctx.arc(12*x+6,12*y+6,18,0,2*Math.PI);
  ctx.lineWidth=9;ctx.strokeStyle='#092239';ctx.stroke();
  ctx.lineWidth=5;ctx.strokeStyle='#fff';ctx.stroke();
  $('scale').innerHTML=(diff?'≤ −'+limit:'0')+'<i style="background:linear-gradient(90deg,'+Array.from({length:17},(_,i)=>color((diff?i/8-1:i/16)*limit)).join(',')+')"></i>'+(diff?'≥ +':'')+limit+' '+unit(layer);
  $('label').textContent=title(layer)+' · '+['2015','2020',tr('Change','التغير')][mode];
  $('pin').textContent=$('cell').value=current[0];
  $('summary').innerHTML='<small><bdi>'+current[0]+' · '+current[2]+'° N, '+current[1]+'° E</bdi></small>';
  $('matches').innerHTML='<small>'+tr('2020 peaks','أعلى القيم في 2020')+'</small>'+peaks.map((d,k)=>'<button id="peak'+k+'">'+title(k)+'</button>').join('');
  peaks.forEach((d,k)=>$('peak'+k).onclick=()=>{current=d;mode=1;layer=k;paint();$('peak'+k).focus()});
  $('detail').innerHTML='<table><thead><tr><th>'+tr('Layer','الطبقة')+'</th><th>2015</th><th>2020</th><th>Δ</th></tr></thead><tbody>'+[0,1,2].map(k=>{
    const v=delta(current,k);
    return '<tr class="'+(layer===k?'active':'')+'"><th scope="row">'+title(k)+'<small dir="ltr">'+unit(k)+'</small></th><td>'+num(value(current,k))+'</td><td>'+num(end(current,k))+'</td><td>'+signed(v)+'</td></tr>';
  }).join('')+'</tbody></table>';
}
render();
