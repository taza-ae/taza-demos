'use strict';
const places=['coast','coast_west','suburbs','inland'];
const s={point:0,month:3,period:8,hour:18};
const hour=i=>String(i).padStart(2,'0')+':00';
const pct=x=>num(x/10)+'%';
const data=(dec,m)=>DATA[places[s.point]+'/'+(1940+10*dec)+'/'+(+m+1)];
function render(){
 shell(tr('Dubai, hour by hour','مناخ دبي ساعة بساعة'),tr('Outdoor climate / ERA5','المناخ الخارجي / ERA5'),tr('When was it milder in the shade? Explore historical frequencies for every hour of the day.','متى كان الطقس ألطف في الظل؟ استكشف السجل التاريخي لكل ساعة من اليوم.'),
 '<p>'+tr('The Universal Thermal Climate Index (UTCI) combines air temperature, humidity, wind and radiation. Here radiation is approximated for shade. The share counts hours in the 9–26 °C UTCI band. Local time is UTC+4. The baseline is 1980–89. Grid cells are about 28 km across and cannot resolve individual streets. This is historical climate, not a forecast or safety assessment.','يجمع مؤشر المناخ الحراري العالمي الحرارة والرطوبة والرياح والإشعاع في الظل. النسبة للساعات ضمن نطاق 9 إلى 26 درجة. التوقيت محلي. المقارنة مع 1980–1989. عرض الخلية نحو 28 كم ولا تمثل شارعاً بعينه. السجل تاريخي ولا يقدم توقعات أو تقييماً للسلامة.')+'</p>');
 const months=Array.from({length:12},(_,i)=>new Date(2020,i,1).toLocaleString(ar?'ar-AE':'en',{month:'long'}));
 $('tool').innerHTML='<div id="controls">'+select('point',tr('Grid point','نقطة الشبكة'),tr(['Coast','West coast','Suburbs','Inland'],['الساحل','غرب الساحل','الضواحي','الداخل']),+s.point)+select('month',tr('Month','الشهر'),months,+s.month)+select('period',tr('Period','الفترة'),Array.from({length:9},(_,i)=>i===8?'2020 – Nov 2026':(1940+i*10)+' – '+(1949+i*10)),+s.period)+select('hour',tr('Local time','الوقت المحلي'),Array.from({length:24},(_,i)=>hour(i)),+s.hour)+'</div><div class="grid"><section class="box"><h2>'+tr('Hours within the comfort band','ساعات ضمن نطاق الراحة')+'</h2><p class="hint">'+tr('Darker teal means a larger share of hours at 9–26 °C UTCI. Choose an hour.','يشير اللون الداكن إلى نسبة أعلى ضمن النطاق من 9 إلى 26 درجة. اختر ساعة.')+'</p><div class="hours" id="hours"></div><small>'+tr('Four regional estimates · Dubai local time · latest December is 2025','أربع نقاط إقليمية · توقيت دبي · آخر ديسمبر هو 2025')+'</small></section><section class="box" id="result" aria-live="polite"></section></div>';
 wire(s,draw);
}
function draw(x){
 const current=data(x.period,x.month),past=data(4,x.month),[n,p,u]=current[x.hour];
 const best=current.map((r,i)=>[i,r[1]]).slice(6,23).sort((a,b)=>b[1]-a[1])[0];
 $('hours').innerHTML=current.map(([count,v],i)=>'<button aria-pressed="'+(i===x.hour)+'" style="background:hsl(174,47%,'+(96-v*.073)+'%);color:'+(v>630?'white':'#071d28')+'"><span>'+hour(i)+'</span>'+Math.round(v/10)+'%</button>').join('');
 [...$('hours').children].forEach((el,i)=>el.onclick=()=>{s.hour=i;$('hour').value=i;draw({...x,hour:i});$('hours').children[i].focus()});
 $('result').innerHTML=block(hour(x.hour)+' · '+tr('in band','ضمن النطاق'),pct(p),tr('Based on ','استناداً إلى ')+num(n)+tr(' hourly estimates',' تقديراً'))+
 row(tr('Median shaded UTCI','وسيط المؤشر في الظل'),num(u)+' °C')+row(tr('Same hour in 1980–89','الساعة نفسها 1980–89'),pct(past[x.hour][1]))+
 row(tr('Change in percentage points','التغير بالنقاط المئوية'),num((p-past[x.hour][1])/10))+
 '<h3 class="section">'+tr('Highest share from 06:00 to 22:00','أعلى نسبة من 06:00 إلى 22:00')+'</h3>'+row(hour(best[0]),pct(best[1]))+
 '<p class="hint">'+tr('First hour in a tie. Historical observations cannot predict conditions on a particular day.','عند التساوي نعرض الساعة الأولى. لا تتنبأ القيم التاريخية بظروف يوم معين.')+'</p>'+saveButton();
 $('download').onclick=()=>csv('taza-climate',[['Point',places[x.point]],['Month',x.month+1],['Period',$('period').selectedOptions[0].text],['Local time','Samples','Share %','UTCI median C','1980-89 share %'],...current.map(([h,v,t],i)=>[hour(i),h,v/10,t,past[i][1]/10])]);
}
render();
