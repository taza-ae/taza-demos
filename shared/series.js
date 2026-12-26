'use strict';
const $=id=>document.getElementById(id);
const query=new URLSearchParams(location.search);
let ar=query.get('lang')==='ar';
const tr=(en,arabic)=>ar?arabic:en;
let dark=(query.get('theme')||query.get('__theme')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'))==='dark';
const fmt=n=>n.toLocaleString('en-US',{maximumFractionDigits:2});
const num=n=>'<bdi dir="ltr">'+fmt(n)+'</bdi>';
function shell(title,tag,blurb,method) {
  const html=document.documentElement;
  html.dir=ar?'rtl':'ltr';
  html.lang=ar?'ar':'en';
  html.dataset.theme=dark?'dark':'light';
  document.title=title+' · Taza';
  $('title').textContent=title;
  $('tag').textContent=tag;
  $('blurb').textContent=blurb;
  $('language').textContent=tr('العربية','English');
  $('language').lang=tr('ar','en');
  $('language').onclick=()=>{ar=!ar;render()};
  $('theme').textContent=dark?tr('Light','فاتح'):tr('Dark','داكن');
  $('theme').onclick=()=>{dark=!dark;render()};
  $('method').textContent=tr('Sources and method','المصادر والمنهجية');
  $('notes').innerHTML=method;
  $('home').textContent=tr('Taza open data ↗','بيانات تازا المفتوحة ↗');
}
function csv(name,rows){
  const text=rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n');
  const a=document.createElement('a');
  a.download=name+'.csv';
  a.href=URL.createObjectURL(new Blob(['\uFEFF',text],{type:'text/csv;charset=utf-8'}));
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
