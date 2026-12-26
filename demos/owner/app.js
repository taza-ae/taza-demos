'use strict';
const s={area:2,rate:DATA[2][3],size:1000,years:5,repairs:2500,other:0,interest:0,fees:0,rise:0};
function schedule(x){
 const annual=x.size*x.rate+x.repairs+x.other;
 let running=x.fees;
 return Array.from({length:x.years},(_,i)=>{
   const cost=annual*(1+x.rise/100)**i+x.interest;
   running+=cost;
   return [i+1,cost,running];
 });
}
function info(){
 const [name,n,lo,med,hi]=DATA[s.area];
 $('range').innerHTML='<b>'+name+'</b> · '+num(n)+tr(' buildings',' مبنى')+'<br>'+tr('Middle half of rates ','النصف الأوسط للرسوم ')+num(lo)+' – '+num(hi)+' · '+tr('median ','الوسيط ')+num(med)+' '+tr('AED/sq ft','درهم للقدم²');
}
function render(){
 shell(tr('The cost of owning a flat','تكلفة امتلاك شقة'),tr('Dubai / Ownership','دبي / الملكية'),tr('Start with a service charge from 26 areas. Add your own expenses to see how the costs build up.','ابدأ برسوم الخدمات في 26 منطقة وأضف مصاريفك لمعرفة التكلفة على مر السنين.'),
 '<p>'+tr('Use the chargeable floor area and rate on the building statement. First-year operating costs equal area × rate plus repairs and other recurring expenses. Annual growth applies to those three items only. Interest stays flat. One-off charges are counted once at the start. The purchase price and principal build equity and are excluded. No discounting.','استخدم المساحة الخاضعة للرسوم في كشف المبنى. تساوي نفقات التشغيل في السنة الأولى المساحة مضروبة في الرسم مع الصيانة والنفقات المتكررة. الزيادة على هذه البنود فقط. الفائدة ثابتة والتكاليف الأولية مرة واحدة. لا يدخل سعر الشراء أو أصل القرض في الحساب ولا تُخصم التدفقات زمنياً.')+'</p>');
 $('tool').innerHTML='<div class="grid"><section class="box"><h2>'+tr('Annual costs in AED','التكلفة السنوية بالدرهم')+'</h2><div class="section">'+select('area',tr('Service charge benchmark · Dec 2025 – Nov 2026','مرجع رسوم الخدمة · ديسمبر 2025 – نوفمبر 2026'),DATA.map(r=>r[0]),+s.area)+'</div><p class="hint" id="range"></p><div class="fields">'+
 field('size',tr('Billable sq ft','المساحة بالقدم²'),s.size,100000,.01,.01)+field('rate',tr('AED per sq ft','درهم لكل قدم²'),s.rate,10000)+field('repairs',tr('Repairs','الصيانة'),s.repairs)+field('other',tr('Insurance & other','التأمين وغيره'),s.other)+field('interest',tr('Loan interest only','فوائد القرض فقط'),s.interest)+field('rise',tr('Cost increase, %/yr','الزيادة السنوية ٪'),s.rise,30)+
 field('fees',tr('One-off fees, total','إجمالي الرسوم لمرة واحدة'),s.fees)+field('years',tr('Years held','سنوات التملك'),s.years,30,1,1)+'</div><p class="hint">'+tr('Illustrative inputs. Select an area to restore the median. Add purchase and sale fees yourself. Enter costs only once, excluding anything covered by the service charge.','الأرقام أمثلة. اختيار منطقة يعيد قيمة الوسيط. أضف رسوم البيع والشراء ولا تكرر أي مصاريف تغطيها رسوم الخدمة.')+'</p></section><section class="box" id="result" aria-live="polite"></section></div>';
 info();
 wire(s,draw);
 $('area').onchange=()=>{s.area=+$('area').value;s.rate=DATA[s.area][3];$('rate').value=s.rate;info();wire(s,draw)};
}
function draw(x){
 const rows=schedule(x),total=rows.at(-1)[2],charge=x.rate*x.size;
 const alt=k=>schedule({...x,rate:DATA[x.area][k]}).at(-1)[2];
 $('result').innerHTML=block(tr('Expenses over ','إجمالي المصاريف خلال ')+x.years+tr(' years',' سنوات'),cash(total)+' '+aed(),tr('Monthly equivalent ','المعدل الشهري ')+cash(total/(x.years*12))+' '+aed())+
 '<h3>'+tr('Year one · recurring only','السنة الأولى · المتكرر فقط')+'</h3>'+row(tr('Building service charge','رسوم الخدمات'),cash(charge))+row(tr('Repairs & other','الصيانة وغيرها'),cash(x.repairs+x.other))+row(tr('Interest','الفائدة'),cash(x.interest))+row(tr('Total','المجموع'),cash(rows[0][1]))+'<p class="hint">'+tr('Share of year-one expenses spent on service charges','حصة رسوم الخدمة من مصاريف السنة الأولى')+'</p><div class="bar"><i style="width:'+100*charge/(rows[0][1]||1)+'%"></i></div>'+
 '<h3>'+tr('Change only the service charge','غيّر رسوم الخدمات فقط')+'</h3>'+row(tr('Full period at area P25','الفترة عند الربع الأدنى'),cash(alt(2)))+row(tr('Full period at area P75','الفترة عند الربع الأعلى'),cash(alt(4)))+
 '<details><summary>'+tr('Year-by-year schedule','التفاصيل السنوية')+'</summary><table><tr>'+tr('<th>Year</th><th>Recurring</th><th>All to date</th>','<th>السنة</th><th>المتكرر</th><th>التراكمي</th>')+'</tr>'+rows.map(([i,c,v])=>'<tr><td>'+i+'</td><td>'+cash(c)+'</td><td>'+cash(v)+'</td></tr>').join('')+'</table></details>'+saveButton();
 $('download').onclick=()=>csv('taza-ownership',[['Area',DATA[x.area][0]],['sq ft',x.size],['AED/sq ft',x.rate],['One-off fees',x.fees],['Repairs',x.repairs],['Other',x.other],['Interest',x.interest],['Increase %',x.rise],['Year','Annual AED','Cumulative AED'],...rows.map(r=>r.map(n=>Math.round(n*100)/100))]);
}
render();
