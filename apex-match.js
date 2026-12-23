/* Smart offer match: a "🎯 Suggest offers" button on every candidate card. It compares the candidate's English level, graduation status and age
   with the live Offers sheet and lists the best 5 offers with the reasons, ready to copy. Adds elements only; changes no data. */
(function(){
if(window.__apexMatch)return;window.__apexMatch=1;
var SHEET="https://docs.google.com/spreadsheets/d/1HJ8X35XIMYZoDQwoOSkvjhuU7HduyXPwOR15GGMNe8c/gviz/tq?tqx=out:csv&headers=1&sheet=Offers";
var MAP={"status":"status","company":"c","position":"t","work mode":"w","location":"loc","salary / package":"pay","working hours":"sh","experience":"exp","language and level":"lang","graduation status":"grad","nationality":"nat","age":"age","transportation":"tr","interview":"iv","link":"link","notes":"note","priority":"pr","الأولوية":"pr","الاولوية":"pr"};
var OFF=null,OFFT=0,OPEN=false;
function ar(){try{if(typeof lang!=="undefined")return lang==="ar"}catch(e){}try{return(localStorage.getItem("apexLang")||document.documentElement.lang)==="ar"}catch(e){return false}}
function tx(a,e){return ar()?a:e}
function cl(){try{return(typeof sb!=="undefined"&&sb)?sb:null}catch(e){return null}}
function esc(x){return String(x==null?"":x).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function parseCSV(t){var rows=[],r=[],f="",q=false,i,ch;
  for(i=0;i<t.length;i++){ch=t[i];
    if(q){if(ch==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=ch}
    else if(ch==='"')q=true;else if(ch===","){r.push(f);f=""}
    else if(ch==="\n"||ch==="\r"){if(ch==="\r"&&t[i+1]==="\n")i++;r.push(f);f="";rows.push(r);r=[]}else f+=ch}
  if(f!==""||r.length){r.push(f);rows.push(r)}return rows}
function offersFrom(t){var rows=parseCSV(t);if(rows.length<2)return[];var hd=rows[0].map(function(h){return MAP[h.trim().toLowerCase()]||null}),out=[];
  for(var i=1;i<rows.length;i++){var o={};rows[i].forEach(function(v,j){if(hd[j])o[hd[j]]=v.trim()});if(/^active$/i.test(o.status||"")&&o.t&&o.c)out.push(o)}return out}
async function offers(){if(OFF&&Date.now()-OFFT<600000)return OFF;
  var r=await fetch(SHEET+"&t="+Date.now(),{cache:"no-store"});if(!r.ok)throw new Error("sheet");OFF=offersFrom(await r.text());OFFT=Date.now();return OFF}
/* levels: A2=1 B1=2 B2=3 C1=4 C2=5 */
function candLevel(s){s=String(s||"").toUpperCase();if(/C2|NATIVE/.test(s))return 5;if(/C1/.test(s))return 4;if(/B2/.test(s))return 3;if(/B1/.test(s))return 2;if(/A/.test(s))return 1;return 0}
function offerMin(s){var m=String(s||"").toUpperCase().match(/[ABC][12]/g);if(!m)return 0;var v={A1:1,A2:1,B1:2,B2:3,C1:4,C2:5};return Math.min.apply(null,m.map(function(x){return v[x]}))}
function gradKind(s){s=String(s||"").toLowerCase();if(/under|student|طالب/.test(s))return"under";if(/drop|تارك/.test(s))return"drop";if(/gap|فجوة/.test(s))return"gap";if(/grad|خريج/.test(s))return"grad";return""}
function offerGrads(s){s=String(s||"").toLowerCase();var k=[];if(/undergrad|student/.test(s))k.push("under");if(/dropout/.test(s))k.push("drop");if(/gap/.test(s))k.push("gap");if(/(^|[^a-z])grads?([^a-z]|$)|graduate/.test(s.replace(/undergrads?/g,"")))k.push("grad");return k}
function ageRange(s){s=String(s||"");var m=s.match(/(\d{2})\s*[\u2013\-–to]+\s*(\d{2})/i);if(m)return[+m[1],+m[2]];m=s.match(/max\D*(\d{2})/i);if(m)return[0,+m[1]];m=s.match(/min\D*(\d{2})/i);if(m)return[+m[1],99];return null}
function score(c,o){
  var why=[],bad=null,sc=50,lang=String(o.lang||"").toLowerCase();
  if(lang&&lang.indexOf("english")<0&&/(french|spanish|german|italian|dutch|portuguese|arabic|turkish|russian)/.test(lang))return null;
  var cl_=candLevel(c.english_level),om=offerMin(o.lang);
  if(om&&cl_){if(cl_<om)return null;sc+=cl_===om?12:6;why.push("✔ "+tx("مستوى الإنجليزي مناسب","English level fits"))}else if(om&&!cl_)why.push("? "+tx("مستوى الإنجليزي مش مسجل","English level not recorded"));
  var og=offerGrads(o.grad),gk=gradKind(c.graduation);
  if(og.length&&gk){if(og.indexOf(gk)<0)return null;sc+=15;why.push("✔ "+tx("حالة التخرج مقبولة","Graduation status accepted"))}
  var ar_=ageRange(o.age),age=parseInt(c.age,10);
  if(ar_&&age){if(age<ar_[0]||age>ar_[1])return null;sc+=10;why.push("✔ "+tx("السن مناسب","Age fits"))}
  if(/military|جيش/i.test(o.grad||""))why.push("⚠ "+tx("اتأكد من موقف التجنيد","Check military status"));
  if(String(o.pr||"").trim())sc+=8;
  return{o:o,sc:sc,why:why}}
function text(o){return o.t+" - "+o.c+"\n"+[["loc","Location"],["w","Work mode"],["pay","Salary / package"],["sh","Working hours"],["exp","Experience"],["lang","Language and level"],["grad","Graduation status"],["age","Age"],["tr","Transportation"],["iv","Interview"],["note","Notes"]].filter(function(r){return o[r[0]]&&!/^not (stated|specified)$/i.test(o[r[0]])}).map(function(r){return r[1]+": "+o[r[0]]}).join("\n")}

var st=document.createElement("style");st.textContent=".apxMb{margin-top:6px;min-height:44px;padding:6px 12px;border-radius:10px;border:1px solid #8a6a1c;background:#241c0c;color:#ffd98a;font:600 14px system-ui,sans-serif;cursor:pointer}"+
"#apxMs{position:fixed;inset:0;z-index:1000;background:#000a;display:none;align-items:flex-end;justify-content:center}#apxMs.on{display:flex}"+
"#apxMs .sh{width:100%;max-width:560px;max-height:90vh;overflow:auto;background:#101012;color:#eee;border-radius:18px 18px 0 0;padding:16px 16px calc(18px + env(safe-area-inset-bottom,0px));font:15px system-ui,sans-serif}"+
"#apxMs .c{background:#17171a;border:1px solid #2b2d31;border-left:3px solid #d91616;border-radius:12px;padding:12px;margin-bottom:10px}#apxMs .mu{color:#9a9ea3;font-size:13px}"+
"#apxMs button{min-height:44px;border-radius:10px;border:1px solid #333;background:#1a1a1d;color:#ddd;font:600 14px system-ui,sans-serif;padding:6px 12px;cursor:pointer}";
document.head.appendChild(st);
var S=document.createElement("div");S.id="apxMs";document.body.appendChild(S);
function addBtns(){document.querySelectorAll("select[data-st]").forEach(function(s){if(s.__apxM)return;s.__apxM=1;
  var b=document.createElement("button");b.type="button";b.className="apxMb";b.setAttribute("data-m",s.getAttribute("data-st"));b.textContent="🎯 "+tx("اقترح أوفرز","Suggest offers");
  (s.parentNode&&s.parentNode.parentNode?s.parentNode.parentNode:s.parentNode).appendChild(b)})}
new MutationObserver(addBtns).observe(document.documentElement,{childList:true,subtree:true});addBtns();
var LAST=[];
document.addEventListener("click",async function(e){var b=e.target.closest(".apxMb");if(b){var id=b.getAttribute("data-m"),c=cl();if(!c)return;
    S.classList.add("on");S.innerHTML='<div class="sh">…</div>';
    try{var r=await c.from("applications").select("id,full_name,age,graduation,english_level,job_company,job_title").eq("id",id).maybeSingle();var cand=r&&r.data;if(!cand)throw 0;
      var all=await offers();LAST=all.map(function(o){return score(cand,o)}).filter(function(x){return x&&!(x.o.c===cand.job_company&&x.o.t===cand.job_title)}).sort(function(a,b){return b.sc-a.sc}).slice(0,5);
      var h='<div class="sh"><h3 style="margin:0 0 4px">🎯 '+tx("أنسب أوفرز لـ ","Best offers for ")+esc((cand.full_name||"").split(" ")[0])+'</h3><div class="mu" style="margin-bottom:10px">'+esc([cand.english_level,cand.graduation,cand.age?cand.age+" y":""].filter(Boolean).join(" · "))+'</div>';
      h+=LAST.length?LAST.map(function(x,i){return'<div class="c"><b>'+esc(x.o.t)+'</b> <span class="mu">· '+esc(x.o.c)+(x.o.w?" · "+esc(x.o.w):"")+'</span><div class="mu" style="margin:4px 0">'+esc(x.o.pay||"")+'</div><div class="mu">'+x.why.map(esc).join(" &nbsp;")+'</div><button data-cp="'+i+'" style="margin-top:8px">'+tx("انسخ الأوفر","Copy offer")+'</button></div>'}).join(""):'<div class="mu">'+tx("مفيش أوفر مناسب حسب البيانات المسجلة.","No matching offer for the recorded data.")+'</div>';
      h+='<div class="mu">'+tx("الترشيح حسب مستوى الإنجليزي والتخرج والسن بس. راجع باقي الشروط (جنسية، تجنيد، مواصلات) قبل الإرسال.","Matched on English level, graduation and age only. Check the other conditions (nationality, military, transport) before sending.")+'</div>';
      S.innerHTML=h+'<button data-mx="1" style="width:100%;margin-top:10px">'+tx("إغلاق","Close")+'</button></div>'}
    catch(x){S.innerHTML='<div class="sh">'+tx("مقدرناش نحمّل البيانات.","Could not load the data.")+'<button data-mx="1" style="width:100%;margin-top:10px">'+tx("إغلاق","Close")+'</button></div>'}return}
  if(e.target===S||e.target.closest("[data-mx]")){S.classList.remove("on");return}
  var cp=e.target.closest("[data-cp]");if(cp){var x=LAST[+cp.getAttribute("data-cp")];if(!x)return;var t=text(x.o);
    try{await navigator.clipboard.writeText(t);cp.textContent="✔ "+tx("اتنسخ","Copied")}catch(err){var a=document.createElement("textarea");a.value=t;document.body.appendChild(a);a.select();try{document.execCommand("copy");cp.textContent="✔ "+tx("اتنسخ","Copied")}catch(e2){}a.remove()}}});
})();
