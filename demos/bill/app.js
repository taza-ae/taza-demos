'use strict';
const state={ea:1450,eb:2100,wa:14,wb:18,em:1,wm:1,rent:90000,network:1};
const round=n=>Math.floor((Math.round(n*1e6)+5000)/10000)/100;
function bill(kwh,m3,s){
 const D=DATA;
 function section(q,slabs,surcharge,meter){
  let last=0,base=0;
  for(const r of slabs){
   const hi=Math.min(q,r.up_to_kwh??r.up_to??q);
   base+=round((hi-last)*(r.aed_per_kwh??r.aed_per_unit));
   if(hi===q)break;
   last=hi;
  }
  const fuel=round(q*surcharge);
  return [round(base),fuel,meter,round(round(base+fuel+meter)*D.vat)];
 }
 const e=section(kwh,D.electricity_slabs,D.electricity_fuel_surcharge,D.electricity_meter_service_charge['type_'+s.em]||0);
 const w=section(m3,D.water_slabs,D.water_fuel_surcharge,D.water_meter_service_charge['type_'+s.wm]||0);
 const sewer=round(m3*219.969*[0,D.sewerage_fee.public_network,D.sewerage_fee.private_network_other][s.network]);
 const v=[e[0],w[0],round(e[1]+w[1]),e[2]+w[2],round(e[3]+w[3]),sewer,round(s.rent*D.housing_fee/12)];
 return [...v,round(v.reduce((a,b)=>a+b,0))];
}
function render(){
 shell(tr('Inside your utility bill','تفاصيل فاتورتك'),tr('Dubai / December 2026','دبي / ديسمبر 2026'),
 tr('Which part of the bill changed? Compare monthly usage at the same residential rates.','قارن استهلاك شهرين بالتعرفة السكنية نفسها لمعرفة سبب الفرق.'),
 '<p>'+tr('The fuel surcharge is AED 0.06/kWh and AED 1.10/m³. VAT is calculated separately on power and water including the corresponding fuel and meter costs. Housing uses 5% of the annual rental value divided by 12. Public sewerage uses AED 0.02 per imperial gallon. Use zero for fees that do not apply.','رسم الوقود 0.06 درهم لكل كيلوواط ساعة و1.10 درهم للمتر المكعب. تُحسب الضريبة لكل خدمة مع رسوم الوقود والعداد. رسم السكن 5% من القيمة الإيجارية السنوية مقسوماً على 12. الصرف العام 0.02 درهم للجالون الإمبراطوري. استخدم الصفر للرسوم غير المطبقة.')+'</p>');
 const meter=tr('Off','بدون');
 $('tool').innerHTML='<div class="grid"><section class="box"><h2>'+tr('Consumption','الاستهلاك')+'</h2><div class="fields">'+
 ['ea','eb','wa','wb'].map((k,i)=>field(k,(i%2?'B · ':'A · ')+(i<2?tr('Electricity, kWh','الكهرباء ك.و.س'):tr('Water, m³','المياه م³')),state[k],100000)).join('')+'</div><h3>'+tr('Shared settings','إعدادات مشتركة')+'</h3><div class="fields">'+
 select('em',tr('Electricity meter','عداد الكهرباء'),[meter,'1 · 5 AED','2 · 6 AED','3 · 35 AED'],+state.em)+select('wm',tr('Water meter','عداد المياه'),[meter,'1 · 5 AED','2 · 7 AED'],+state.wm)+
 field('rent',tr('Annual rental value, AED','قيمة الإيجار السنوي'),state.rent)+select('network',tr('Sewer network','شبكة الصرف'),[meter,tr('Public / DM','عام / البلدية'),tr('Private, other','خاص آخر')],+state.network)+'</div><p class="hint">'+tr('Enter monthly usage, not cumulative readings. Set rental value to zero to exclude the housing fee. Separate cooling bills and arrears are excluded.','أدخل الاستهلاك الشهري فقط. أدخل صفراً للإيجار لاستبعاد رسم السكن. لا يشمل التبريد المنفصل أو المتأخرات.')+'</p><a href="https://www.dewa.gov.ae/en/consumer/billing/slab-tariff" target="_blank" rel="noopener">'+tr('DEWA tariff table ↗','جدول التعرفة ↗')+'</a></section><section class="box" id="result" aria-live="polite"></section></div>';
 wire(state,draw);
}
function draw(s){
 const a=bill(s.ea,s.wa,s),b=bill(s.eb,s.wb,s),delta=b[7]-a[7];
 const labels=tr(['Power','Water','Fuel','Meters','VAT','Sewerage','Housing','Total'],['الكهرباء','المياه','الوقود','العدادات','الضريبة','الصرف','السكن','المجموع']);
 const sign=delta>0?'+':delta<0?'−':'';
 $('result').innerHTML=block(tr('B compared with A','مقارنة ب مع أ'),sign+cash(Math.abs(delta))+' '+aed(),tr('B total ','مجموع ب ')+cash(b[7])+' '+aed())+'<div><div class="columns"><span>'+aed()+'</span><bdi>A</bdi><bdi>B</bdi></div>'+labels.map((l,i)=>'<div class="columns"><span>'+l+'</span>'+cash(a[i])+cash(b[i])+'</div>').join('')+'</div><details><summary>'+tr('What if B used 10% less power?','ماذا لو انخفض استهلاك الكهرباء 10%؟')+'</summary><p>'+tr('Estimated saving ','التوفير التقديري ')+cash(b[7]-bill(s.eb*.9,s.wb,s)[7])+' '+aed()+'</p></details>'+saveButton();
 $('download').onclick=()=>csv('taza-dubai-bill',[['Dec 2026','A','B'],['kWh',s.ea,s.eb],['m3',s.wa,s.wb],...labels.map((l,i)=>[l,a[i],b[i]])]);
}
render();
