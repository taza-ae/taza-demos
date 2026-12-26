const cash=x=>'<bdi dir="ltr">'+x.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})+'</bdi>';
const aed=()=>tr('AED','درهم');
const row=(label,v,extra='')=>'<div class="line item"><span>'+label+'</span><strong>'+v+'</strong>'+extra+'</div>';
function field(id,label,v,max=100000000,step='0.01',min=0){
 return '<label>'+label+'<input type="number" dir="ltr" inputmode="decimal" required id="'+id+'" value="'+v+'" min="'+min+'" max="'+max+'" step="'+step+'"></label>';
}
function select(id,label,items,v){
 return '<label>'+label+'<select id="'+id+'">'+items.map((item,i)=>'<option value="'+i+'" '+(i===v?'selected':'')+'>'+item+'</option>').join('')+'</select></label>';
}
function wire(state,draw){
 function change(e){
  if(e)state[e.target.id]=e.target.value;
  const bad=[...document.querySelectorAll('main input')].find(x=>!x.validity.valid);
  if(bad){
   $('result').textContent=bad.parentElement.textContent+tr(' — enter an amount from ',' — أدخل رقماً من ')+bad.min+' – '+bad.max+tr(' in steps of ',' بخطوة ')+bad.step;
   return;
  }
  draw(Object.fromEntries(Object.keys(state).map(k=>[k,Number(state[k])])));
 }
 document.querySelectorAll('main label input,main label select').forEach(el=>el.oninput=change);
 change();
}
const block=(title,v,detail)=>'<div class="answer"><small>'+title+'</small><strong class="big">'+v+'</strong><div>'+detail+'</div></div>';
function saveButton(){return '<button id="download">'+tr('Export CSV ↓','تنزيل CSV ↓')+'</button>'}
