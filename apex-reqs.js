/* Offer requirements for the voice reviewer: on every voice-review card a "📋 Offer requirements" button opens the requirements of the offer
   the candidate applied to (English level, graduation, age, nationality, experience, hours, transport...) with a quick check against what the
   candidate entered, plus the owner's "Voice Review Notes" for that offer (column Q in the Offers sheet). Adds elements only; changes no data. */
(function(){
if(window.__apexReqs)return;window.__apexReqs=1;
var SHEET="https://docs.google.com/spreadsheets/d/1HJ8X35XIMYZoDQwoOSkvjhuU7HduyXPwOR15GGMNe8c/gviz/tq?tqx=out:csv&headers=1&sheet=Offers";
var MAP={"status":"status","company":"c","position":"t","work mode":"w","location":"loc","salary / package":"pay","working hours":"sh","experience":"exp","language and level":"lang","graduation status":"grad","nationality":"nat","age":"age","transportation":"tr","interview":"iv","notes":"note","voice review notes":"vr"};
var OFF=null,T0=0,LOADING=null;
function ar(){try{if(typeof lang!=="undefined")return lang==="ar"}catch(e){}return false}
function tx(a,e){return ar()?a:e}
function esc(x){return String(x==null?"":x).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function nk(s){return String(s||"").toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]+/g,"")}
function parseCSV(t){var rows=[],r=[],f="",q=false,i,ch;
  for(i=0;i<t.length;i++){ch=t[i];
    if(q){if(ch==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=ch}
    else if(ch==='"')q=true;else if(ch===","){r.push(f);f=""}
    else if(ch==="\n"||ch==="\r"){if(ch==="\r"&&t[i+1]==="\n")i++;r.push(f);f="";rows.push(r);r=[]}else f+=ch}
  if(f!==""||r.length){r.push(f);rows.push(r)}return rows}
function load(){if(OFF&&Date.now()-T0<600000)return Promise.resolve(OFF);if(LOADING)return LOADING;
  LOADING=fetch(SHEET+"&t="+Date.now(),{cache:"no-store"}).then(function(r){if(!r.ok)throw 0;return r.text()}).then(function(t){
    var rows=parseCSV(t),hd=rows[0].map(function(h){return MAP[h.trim().toLowerCase()]||null});OFF=[];
    for(var i=1;i<rows.length;i++){var o={};rows[i].forEach(function(v,j){if(hd[j])o[hd[j]]=v.trim()});if(o.c&&o.t)OFF.push(o)}T0=Date.now();LOADING=null;return OFF}).catch(function(e){LOADING=null;throw e});return LOADING}
function findOffer(a){var c=nk(a.job_company),t=nk(a.job_title);if(!c&&!t)return{none:true};
  var best=null,same=[];OFF.forEach(function(o){if(nk(o.c)!==c)return;same.push(o);if(nk(o.t)===t){if(!best||(/^active$/i.test(o.status||"")&&!/^active$/i.test(best.status||"")))best=o}});
  return best?{o:best}:{miss:true,same:same}}
/* checks */
function lv(s){s=String(s||"").toUpperCase();if(/C2|NATIVE/.test(s))return 5;if(/C1/.test(s))return 4;if(/B2/.test(s))return 3;if(/B1/.test(s))return 2;if(/A/.test(s))return 1;return 0}
function omin(s){var m=String(s||"").toUpperCase().match(/[ABC][12]/g);if(!m)return 0;var v={A1:1,A2:1,B1:2,B2:3,C1:4,C2:5};return Math.min.apply(null,m.map(function(x){return v[x]}))}
function gk(s){s=String(s||"").toLowerCase();if(/under|student|طالب/.test(s))return"under";if(/drop|تارك/.test(s))return"drop";if(/gap|فجوة/.test(s))return"gap";if(/grad|خريج/.test(s))return"grad";return""}
function og(s){s=String(s||"").toLowerCase();var k=[];if(/undergrad|student/.test(s))k.push("under");if(/dropout/.test(s))k.push("drop");if(/gap/.test(s))k.push("gap");if(/(^|[^a-z])grads?([^a-z]|$)|graduate/.test(s.replace(/undergrads?/g,"")))k.push("grad");return k}
function ar_(s){s=String(s||"");var m=s.match(/(\d{2})\s*[\u2013\-–to]+\s*(\d{2})/i);if(m)return[+m[1],+m[2]];m=s.match(/max\D*(\d{2})/i);if(m)return[0,+m[1]];m=s.match(/min\D*(\d{2})/i);if(m)return[+m[1],99];return null}
function checks(a,o){var out=[],ok="✅ ",no="❌ ",q="❓ ";
  var om=omin(o.lang),cl=lv(a.english_level);
  if(om){out.push(!cl?q+tx("مستوى الإنجليزي مش مسجل","English level not recorded"):(cl>=om?ok:no)+tx("الإنجليزي: المرشح ","English: candidate ")+esc(a.english_level)+tx(" والمطلوب "," vs required ")+esc(o.lang))}
  var g=og(o.grad),ck=gk(a.graduation);
  if(g.length&&a.graduation!==undefined){out.push(!ck?q+tx("حالة التخرج مش مسجلة","Graduation not recorded"):(g.indexOf(ck)>-1?ok:no)+tx("التخرج: المرشح ","Graduation: candidate ")+esc(a.graduation)+tx(" والمقبول "," vs accepted ")+esc(o.grad))}
  var r=ar_(o.age),age=parseInt(a.age,10);
  if(r&&a.age!==undefined){out.push(!age?q+tx("السن مش مسجل","Age not recorded"):((age>=r[0]&&age<=r[1])?ok:no)+tx("السن: المرشح ","Age: candidate ")+age+tx(" والمطلوب "," vs required ")+esc(o.age))}
  return out}
function panel(a,res){
  if(res.none)return'<div class="mute">'+tx("تقديم عام، مفيش أوفر معين.","General application: no specific offer.")+'</div>';
  if(res.miss)return'<div class="mute">'+tx("الأوفر ده مش لاقيه في الشيت (ممكن يكون اتقفل أو اتغيّر اسمه).","This offer is not in the sheet (it may be closed or renamed).")+'</div>';
  var o=res.o,h='<div style="margin-bottom:6px"><b>'+esc(o.t)+'</b> <span class="mute">· '+esc(o.c)+'</span>'+(/^active$/i.test(o.status||"")?'':' <span class="badge">'+tx("مقفول","Closed")+'</span>')+'</div>';
  if(o.vr)h+='<div class="card" style="border-color:var(--acc);margin:6px 0"><b>🎙 '+tx("إيه اللي تدوّر عليه في الفويس","What to listen for in the voice")+'</b><div style="white-space:pre-wrap;margin-top:4px">'+esc(o.vr)+'</div></div>';
  var c=checks(a,o);if(c.length)h+='<div style="margin:6px 0">'+c.map(function(x){return'<div>'+x+'</div>'}).join("")+'</div>';
  [["lang",tx("اللغة والمستوى","Language and level")],["grad",tx("حالة التخرج","Graduation status")],["age",tx("السن","Age")],["nat",tx("الجنسية","Nationality")],["exp",tx("الخبرة","Experience")],["sh",tx("مواعيد الشغل","Working hours")],["w",tx("نظام الشغل","Work mode")],["loc",tx("المكان","Location")],["tr",tx("المواصلات","Transportation")],["pay",tx("الراتب","Salary")],["iv",tx("الإنترفيو","Interview")],["note",tx("ملاحظات","Notes")]].forEach(function(f){
    if(o[f[0]]&&!/^not (stated|specified)$/i.test(o[f[0]]))h+='<div><span class="mute">'+f[1]+':</span> '+esc(o[f[0]])+'</div>'});
  return h}
function addAll(){var list=document.getElementById("list");if(!list)return;
  list.querySelectorAll('[id^="v_"]').forEach(function(row){if(row.__apxR)return;var card=row.closest(".card");if(!card)return;row.__apxR=1;
    var id=row.id.slice(2),b=document.createElement("button");b.type="button";b.className="btn sm";b.setAttribute("data-req",id);b.style.margin="6px 0";b.textContent="📋 "+tx("متطلبات الأوفر","Offer requirements");
    var box=document.createElement("div");box.className="card";box.style.display="none";box.setAttribute("data-reqbox",id);box.style.margin="0 0 8px";
    row.parentNode.insertBefore(b,row);row.parentNode.insertBefore(box,row)})}
new MutationObserver(addAll).observe(document.documentElement,{childList:true,subtree:true});addAll();
document.addEventListener("click",function(e){var b=e.target.closest("[data-req]");if(!b)return;var id=b.getAttribute("data-req"),box=document.querySelector('[data-reqbox="'+id+'"]');if(!box)return;
  if(box.style.display!=="none"){box.style.display="none";return}
  var a=null;try{a=(S.vq||[]).filter(function(x){return String(x.id)===id})[0]}catch(x){}if(!a)return;
  box.style.display="block";box.innerHTML='<div class="mute">…</div>';
  load().then(function(){box.innerHTML=panel(a,findOffer(a))}).catch(function(){box.innerHTML='<div class="mute">'+tx("مقدرناش نحمّل الشيت. جرّب تاني.","Could not load the sheet. Try again.")+'</div>'})});
})();
