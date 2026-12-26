'use strict';
const options=[...DATA.grade,...DATA.curriculum];
const plans=[{home:2,fees:[3,7,1,5],custom:{}},{home:1,fees:[3,7,1,5],custom:{}}];
let count=2;
const choose=(p,k)=>k===0?DATA.rent[p.home]:options[p.fees[k-1]];
const money=(n)=>num(n)+' '+tr('AED','درهم');
function labels(k){
  if(!k)return ar?['استوديو','غرفة نوم','غرفتا نوم','٣ غرف نوم']:['Studio','1 bedroom','2 bedrooms','3 bedrooms'];
  if(!ar)return options.map(x=>x[0]);
  return ['ما قبل الروضة','الروضة الأولى','الروضة الثانية',...Array.from({length:12},(_,i)=>'الصف '+(i+1)),
    'بريطاني','أمريكي','هندي','بكالوريا دولية','وزارة التربية والتعليم','فرنسي','منهجان','مناهج وطنية أخرى'];
}
function menu(k,selected){
  const items=labels(k).map((text,i)=>'<option value="'+i+'" '+(selected===i?'selected':'')+'>'+text+'</option>');
  return k?'<optgroup label="'+tr('Grade · all curricula','الصف · كل المناهج')+'">'+items.slice(0,15).join('')+'</optgroup><optgroup label="'+tr('Curriculum · across grades','المنهج · جميع الصفوف')+'">'+items.slice(15).join('')+'</optgroup>':items.join('');
}
function item(p,i,k){
  const d=choose(p,k),key=i+'-'+k;
  const lab=k?tr('Child ','الطفل ')+k:tr('Apartment','الشقة');
  const info=k?tr(' schools',' مدرسة'):tr(' new leases',' عقداً جديداً');
  return '<div class="item"><label>'+lab+'<select id="pick'+key+'">'+menu(k,k?p.fees[k-1]:p.home)+'</select></label>'+
    '<label>'+tr('Yearly AED','سنوياً بالدرهم')+'<input id="cost'+key+'" aria-label="'+lab+' '+tr('yearly AED','سنوياً بالدرهم')+'" type="number" min="0" max="99999999" step="1" inputmode="numeric" required dir="ltr" value="'+(p.custom[k]??d[2])+'"></label><small>'+tr('Median','الوسيط')+' '+money(d[2])+' · '+num(d[1])+info+'</small></div>';
}
function render(){
  shell(tr('School fees + rent','الرسوم المدرسية والإيجار'),tr('Dubai   /   Family budget','دبي   /   ميزانية الأسرة'),tr('Compare two plans for a year in Dubai. Choose a benchmark or type your own annual amount.','قارن خطتين لسنة في دبي. اختر قيمة مرجعية أو أدخل المبلغ السنوي.'),
   '<p>'+tr('Choose a grade across all curricula or a curriculum across grades. Each school counts once. A curriculum figure uses each school’s average fee across grades. Selecting a new benchmark replaces the amount in that row.','اختر صفاً عبر جميع المناهج أو منهجاً عبر الصفوف. تُحتسب كل مدرسة مرة واحدة. يعتمد رقم المنهج على متوسط رسوم الصفوف في كل مدرسة. يؤدي تغيير الاختيار إلى استبدال المبلغ في الصف نفسه.')+'</p><p>'+tr('Dubai Land Department new apartment leases, Dec 2025 – Nov 2026. KHDA tuition, 2024/25. The sum combines separate historical benchmarks. Monthly equivalents divide the annual amount by 12. Values are processed locally.','عقود الشقق الجديدة من دائرة الأراضي والأملاك بدبي من ديسمبر 2025 إلى نوفمبر 2026. الرسوم من هيئة المعرفة والتنمية البشرية لعام 2024/25. نجمع قيماً تاريخية منفصلة ونقسم المجموع السنوي على 12. تبقى مدخلاتك في المتصفح.')+'</p>');
  $('tool').innerHTML='<div class="line" id="controls"><label>'+tr('Children','عدد الأطفال')+'<select id="kids">'+[1,2,3,4].map(n=>'<option '+(count===n?'selected':'')+'>'+n+'</option>').join('')+'</select></label><small>'+tr('School fees 2024/25 · New leases Dec 2025 – Nov 2026. Historical medians.','وسيط رسوم 2024/25 · عقود جديدة من ديسمبر 2025 إلى نوفمبر 2026.')+'</small></div><div class="grid">'+
  plans.map((p,i)=>'<section class="box" aria-labelledby="plan'+i+'"><div class="line cardhead"><h2 id="plan'+i+'">'+tr('Plan '+('AB'[i]),'الخطة '+('أب'[i]))+'</h2><button id="reset'+i+'">'+tr('Use medians','استخدم الوسيط')+'</button></div>'+Array.from({length:count+1},(_,k)=>item(p,i,k)).join('')+'<div class="result" id="out'+i+'"></div></section>').join('')+'</div><div class="line compare"><div id="gap" aria-live="polite"></div><button id="save">'+tr('Save both as CSV ↓','تنزيل الخطتين CSV ↓')+'</button></div><p class="hint">'+tr('Rent and tuition only. Excludes transport, books, deposits, utilities and other costs. Monthly amounts are averages. Changing a selection restores its median.','الإيجار والرسوم الدراسية فقط. لا تشمل النقل والكتب والتأمينات والمرافق والمصاريف الأخرى. القيم الشهرية متوسطات. تغيير الاختيار يعيد قيمة الوسيط.')+'</p>';
  $('kids').onchange=e=>{count=+e.target.value;render();$('kids').focus()};
  plans.forEach((p,i)=>{
    $('reset'+i).onclick=()=>{p.custom={};render();$('reset'+i).focus()};
    for(let k=0;k<=count;k++){
      const key=i+'-'+k;
      $('pick'+key).onchange=e=>{
        if(k)p.fees[k-1]=+e.target.value;else p.home=+e.target.value;
        delete p.custom[k];render();$('pick'+key).focus();
      };
      $('cost'+key).oninput=e=>{p.custom[k]=e.target.value;update()};
    }
  });
  update();
}
function update(){
  const totals=[],rows=[['plan','item','benchmark','period','median_AED','scenario_AED','source']];
  const invalid=tr('Enter whole amounts from 0 to 99,999,999 AED.','أدخل مبالغ صحيحة من 0 إلى 99,999,999 درهم.');
  plans.forEach((p,i)=>{
    const inputs=Array.from({length:count+1},(_,k)=>$('cost'+i+'-'+k));
    if(inputs.some(x=>!x.validity.valid)){ $('out'+i).textContent=invalid;return; }
    const rent=+inputs[0].value,school=inputs.slice(1).reduce((s,x)=>s+Number(x.value),0),sum=rent+school;
    totals.push(sum);
    inputs.forEach((x,k)=>rows.push(['AB'[i],k?'Child '+k:'Rent',choose(p,k)[0],k?'2024/25':'Dec 2025 - Nov 2026',choose(p,k)[2],+x.value,k in p.custom?'entered':'median']));
    rows.push(['AB'[i],'Total','','','',sum,'sum']);
    $('out'+i).innerHTML='<div class="line"><div><small>'+tr('Annual total','الإجمالي السنوي')+'</small><strong class="big total">'+money(sum)+'</strong></div><div><small>'+tr('Per month ≈','شهرياً ≈')+'</small><strong>'+money(Math.round(sum/12))+'</strong></div></div><div class="split"><i style="width:'+100*rent/(sum||1)+'%"></i><b style="width:'+100*school/(sum||1)+'%"></b></div><div class="line key"><span>'+tr('Rent ','الإيجار ')+num(rent)+'</span><span>'+tr('Tuition ','الرسوم ')+num(school)+'</span></div>';
  });
  $('save').disabled=totals.length!==2;
  if(totals.length!==2){$('gap').textContent=invalid;return}
  const diff=totals[0]-totals[1],letter=diff>0?1:0;
  $('gap').innerHTML=diff?'<strong>'+tr('Plan '+('AB'[letter])+' costs less by ','الخطة '+('أب'[letter])+' أقل بمقدار ')+money(Math.abs(diff))+tr(' a year',' سنوياً')+'</strong><small>≈ '+money(Math.round(Math.abs(diff)/12))+tr(' per month',' في الشهر')+'</small>':tr('Both plans cost the same.','تكلفة الخطتين متساوية.');
  $('save').onclick=()=>csv('taza-dubai-budget',rows);
}
render();
