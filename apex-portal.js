/* Portal tab inside the team page: every active offer with the recruiter info (interview type, dates, process, likely questions, study tips).
   Reads the same Google Sheet as the offers page (tabs Offers + Recruiter). Adds a "Portal" tab; changes no data. The owner/admin also gets an "Edit in sheet" button. */
(function(){
if(window.__apexPortal)return;window.__apexPortal=1;
var ID="1HJ8X35XIMYZoDQwoOSkvjhuU7HduyXPwOR15GGMNe8c",G="https://docs.google.com/spreadsheets/d/"+ID+"/gviz/tq?tqx=out:csv&headers=1&sheet=";
var MAP={"status":"status","company":"c","position":"t","work mode":"w","location":"loc","salary / package":"pay","working hours":"sh","experience":"exp","language and level":"lang","graduation status":"grad","nationality":"nat","age":"age","transportation":"tr","interview":"iv","link":"link","notes":"note"};
var RMAP={"company":"c","position (optional)":"t","position":"t","interview type":"type","interview days & time":"days","next interview dates":"dates","location / link":"where","process (one step per line)":"proc","likely questions (one per line)":"qs","study material / tips (one per line)":"mat","notes for recruiter":"rn","show (yes/no)":"show"};
var OFF=[],REC=[],Q={q:"",co:"",it:""},LOADED=0,BUSY=false,ERR=false;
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
function table(t,map){var rows=parseCSV(t);if(rows.length<2)return[];var hd=rows[0].map(function(h){return map[h.trim().toLowerCase()]||null}),out=[];
  for(var i=1;i<rows.length;i++){var o={};rows[i].forEach(function(v,j){if(hd[j])o[hd[j]]=v.trim()});out.push(o)}return out}
function info(o){var c=nk(o.c),t=nk(o.t),b=null;REC.forEach(function(r){if(nk(r.c)!==c||/^no$/i.test(r.show||""))return;var rt=nk(r.t);if(rt&&rt===t)b=r;else if(!rt&&!b)b=r});return b}
function typeOf(r){if(!r)return"";var s=(r.type||"").toLowerCase();if(!s)return"";var on=/online|virtual|zoom|teams|call|phone|remote/.test(s),os=/site|office|onsite|on-site|face/.test(s);if(/both|\+|&/.test(s)||(on&&os))return"bo";return on?"on":os?"os":""}
function tl(k){return{on:tx("أونلاين","Online"),os:tx("في الموقع","On-site"),bo:tx("أونلاين + موقع","Online + On-site")}[k]||""}
function lines(s){return String(s||"").split(/\n+/).map(function(x){return x.replace(/^\s*(?:[-\u2022*]|\d+[.)])\s*/,"").trim()}).filter(Boolean)}
function linkify(s){return esc(s).replace(/(https?:\/\/[^\s<]+)/g,function(u){return'<a href="'+u+'" target="_blank" rel="noopener noreferrer">'+u+'</a>'})}
function dates(s){var d=new Date(),td=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"),o=[],DN=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  String(s||"").split(/[;\n]+/).forEach(function(tok){var m=tok.trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})\s*(.*)$/);if(!m)return;var iso=m[1]+"-"+String(m[2]).padStart(2,"0")+"-"+String(m[3]).padStart(2,"0");if(iso<td)return;o.push({iso:iso,l:DN[new Date(+m[1],+m[2]-1,+m[3]).getDay()]+" "+iso+(m[4]?" \u00b7 "+m[4]:"")})});
  o.sort(function(a,b){return a.iso<b.iso?-1:1});return o}
function boss(){try{return typeof isBoss==="function"&&isBoss()}catch(e){return false}}
function get(tab){return fetch(G+tab+"&t="+Date.now(),{cache:"no-store"}).then(function(r){if(!r.ok)throw 0;return r.text()})}
async function load(force){if(BUSY||(!force&&LOADED&&Date.now()-LOADED<300000))return;BUSY=true;ERR=false;
  try{var a=await get("Offers"),b="";try{b=await get("Recruiter")}catch(e){}
    OFF=table(a,MAP).filter(function(o){return/^active$/i.test(o.status||"")&&o.t&&o.c});REC=b?table(b,RMAP).filter(function(r){return r.c}):[];LOADED=Date.now()}catch(e){ERR=true}
  BUSY=false;if(on())paint()}
function on(){try{return S.tab==="portal"}catch(e){return false}}
function excl(o){return /exclusive/i.test(o.note||"")}
function style(){if(document.getElementById("apxExclCss"))return;var c=document.createElement("style");c.id="apxExclCss";c.textContent=".card.px-excl{border:2px solid #ffd24d;animation:pxglow 1.6s ease-in-out infinite alternate}@keyframes pxglow{from{box-shadow:0 0 4px #ffd24d55}to{box-shadow:0 0 18px #ffd24dcc}}@media (prefers-reduced-motion:reduce){.card.px-excl{animation:none;box-shadow:0 0 10px #ffd24d88}}";document.head.appendChild(c)}
function match(o){var r=info(o),q=Q.q.toLowerCase();if(q&&(o.t+" "+o.c+" "+(o.loc||"")).toLowerCase().indexOf(q)<0)return false;if(Q.co&&o.c!==Q.co)return false;if(Q.it&&typeOf(r)!==Q.it)return false;return true}
function card(o,i){var r=info(o),ty=typeOf(r),d=r?dates(r.dates):[],p=r?lines(r.proc):[],qs=r?lines(r.qs):[],m=r?lines(r.mat):[];
  var h='<details class="card'+(excl(o)?' px-excl':'')+'" style="margin-bottom:10px"><summary style="cursor:pointer;min-height:44px">'+(excl(o)?'<div style="color:#ffd24d;font-weight:700;margin-bottom:4px">⭐ EXCLUSIVE · HIGH PRIORITY · HIGH COMMISSION</div>':'')+'<b>'+esc(o.t)+'</b> <span class="mute">· '+esc(o.c)+(o.loc&&!/^not /i.test(o.loc)?' · '+esc(o.loc):'')+'</span><div style="margin-top:4px"><span class="badge">'+esc(o.w||"")+'</span> '+(ty?'<span class="badge">'+tl(ty)+'</span> ':'')+(d.length?'<span class="badge">'+tx("أقرب ميعاد: ","Next: ")+esc(d[0].iso)+'</span>':'')+'</div></summary><div style="margin-top:10px">';
  [["pay",tx("الراتب","Salary")],["sh",tx("المواعيد","Hours")],["exp",tx("الخبرة","Experience")],["lang",tx("اللغة","Language")],["grad",tx("التخرج","Graduation")],["nat",tx("الجنسية","Nationality")],["age",tx("السن","Age")],["tr",tx("المواصلات","Transport")],["iv",tx("الإنترفيو","Interview")],["note",tx("ملاحظات","Notes")]].forEach(function(f){if(o[f[0]]&&!/^not (stated|specified)$/i.test(o[f[0]]))h+='<div><span class="mute">'+f[1]+':</span> '+esc(o[f[0]])+'</div>'});
  if(r){h+='<div style="margin-top:10px;padding-top:8px;border-top:1px solid var(--line,#2b2d31)"><b>'+tx("معلومات الريكروتر","Recruiter info")+'</b>';
    if(r.days)h+='<div><span class="mute">'+tx("الأيام والمواعيد","Days & time")+':</span> '+linkify(r.days)+'</div>';
    if(d.length)h+='<div><span class="mute">'+tx("مواعيد قادمة","Upcoming")+':</span> '+d.map(function(x){return esc(x.l)}).join(" &nbsp;|&nbsp; ")+'</div>';
    if(r.where)h+='<div><span class="mute">'+tx("المكان / اللينك","Where / link")+':</span> '+linkify(r.where)+'</div>';
    if(p.length)h+='<div style="margin-top:6px"><b>'+tx("الخطوات","Process")+'</b><ol style="margin:4px 0;padding-inline-start:22px">'+p.map(function(x){return'<li>'+linkify(x)+'</li>'}).join("")+'</ol></div>';
    if(qs.length)h+='<div style="margin-top:6px"><b>'+tx("أسئلة متوقعة","Likely questions")+'</b><ul style="margin:4px 0;padding-inline-start:22px">'+qs.map(function(x){return'<li>'+linkify(x)+'</li>'}).join("")+'</ul></div>';
    if(m.length)h+='<div style="margin-top:6px"><b>'+tx("مذاكرة ونصايح","Study & tips")+'</b><ul style="margin:4px 0;padding-inline-start:22px">'+m.map(function(x){return'<li>'+linkify(x)+'</li>'}).join("")+'</ul></div>';
    if(r.rn)h+='<div style="margin-top:6px"><span class="mute">'+tx("ملاحظات","Notes")+':</span> '+linkify(r.rn)+'</div>';h+='</div>'}
  else h+='<div class="mute" style="margin-top:8px">'+tx("لسه مفيش تفاصيل إنترفيو للشركة دي.","No interview details yet for this company.")+'</div>';
  return h+'<button class="btn sm" data-pcopy="'+i+'" style="margin-top:10px">'+tx("انسخ الأوفر","Copy offer")+'</button></div></details>'}
function plain(o){var r=info(o),s=[o.t+" - "+o.c];[["loc","Location"],["w","Work mode"],["pay","Salary / package"],["sh","Working hours"],["exp","Experience"],["lang","Language and level"],["grad","Graduation status"],["nat","Nationality"],["age","Age"],["tr","Transportation"],["iv","Interview"],["note","Notes"]].forEach(function(f){if(o[f[0]]&&!/^not (stated|specified)$/i.test(o[f[0]]))s.push(f[1]+": "+o[f[0]])});
  if(r&&!excl(o)){var ty=typeOf(r);if(ty)s.push("Interview type: "+tl(ty));if(r.days)s.push("Days & time: "+r.days);var d=dates(r.dates);if(d.length)s.push("Upcoming: "+d.map(function(x){return x.l}).join("; "));var p=lines(r.proc);if(p.length)s.push("Process:\n"+p.map(function(x,i){return(i+1)+". "+x}).join("\n"))}return s.join("\n")}
var SHOWN=[];
function paint(){var el=document.getElementById("list");if(!el||!on())return;
  var cs=[];OFF.forEach(function(o){if(cs.indexOf(o.c)<0)cs.push(o.c)});cs.sort();
  style();
  SHOWN=OFF.filter(match).sort(function(a,b){return excl(b)-excl(a)});
  var h='<div class="card"><b>🚪 Portal</b> <span class="mute">· '+tx("كل الأوفرز النشطة + تفاصيل الإنترفيو","All active offers + interview details")+'</span>'+(boss()?' <a class="btn sm" target="_blank" rel="noopener" href="https://docs.google.com/spreadsheets/d/'+ID+'/edit">'+tx("عدّل في الشيت","Edit in sheet")+'</a>':'')+
    '<input id="pq" type="search" placeholder="'+esc(tx("ابحث بالوظيفة أو الشركة أو المكان","Search position, company or location"))+'" value="'+esc(Q.q)+'" style="margin-top:8px"><div class="row" style="margin-top:6px"><select id="pco"><option value="">'+tx("كل الشركات","All companies")+'</option>'+cs.map(function(c){return'<option'+(Q.co===c?' selected':'')+'>'+esc(c)+'</option>'}).join("")+'</select>'+
    '<select id="pit"><option value="">'+tx("أي نوع إنترفيو","Any interview type")+'</option><option value="on"'+(Q.it==="on"?" selected":"")+'>'+tl("on")+'</option><option value="os"'+(Q.it==="os"?" selected":"")+'>'+tl("os")+'</option><option value="bo"'+(Q.it==="bo"?" selected":"")+'>'+tl("bo")+'</option></select></div>'+
    '<div class="mute" style="margin-top:6px">'+SHOWN.length+' '+tx("أوفر","offers")+'</div></div>';
  if(BUSY&&!OFF.length)h+='<div class="mute">…</div>';else if(ERR&&!OFF.length)h+='<div class="mute">'+tx("مقدرناش نحمّل الشيت. اعمل ريفريش.","Could not load the sheet. Refresh.")+'</div>';
  else h+=SHOWN.length?SHOWN.map(card).join(""):'<div class="mute">'+tx("مفيش أوفرز مطابقة.","No matching offers.")+'</div>';
  el.innerHTML=h}
document.addEventListener("input",function(e){if(!on())return;if(e.target.id==="pq"){Q.q=e.target.value;var p=e.target.selectionStart;paint();var n=document.getElementById("pq");if(n){n.focus();try{n.setSelectionRange(p,p)}catch(x){}}}});
document.addEventListener("change",function(e){if(!on())return;if(e.target.id==="pco"){Q.co=e.target.value;paint()}else if(e.target.id==="pit"){Q.it=e.target.value;paint()}});
document.addEventListener("click",async function(e){var b=e.target.closest("[data-pcopy]");if(!b)return;var o=SHOWN[+b.getAttribute("data-pcopy")];if(!o)return;var t=plain(o);
  try{await navigator.clipboard.writeText(t);b.textContent="✔ "+tx("اتنسخ","Copied")}catch(x){var a=document.createElement("textarea");a.value=t;document.body.appendChild(a);a.select();try{document.execCommand("copy");b.textContent="✔ "+tx("اتنسخ","Copied")}catch(y){}a.remove()}});
/* tab button + content */
function addTab(){var t=document.querySelector(".tabs");if(!t||t.querySelector('[data-tab="portal"]'))return;
  var b=document.createElement("button");b.className="tab"+(on()?" on":"");b.setAttribute("data-tab","portal");b.textContent="🚪 Portal";
  var home=t.querySelector('[data-tab="home"]');if(home&&home.nextSibling)t.insertBefore(b,home.nextSibling);else t.appendChild(b)}
new MutationObserver(addTab).observe(document.documentElement,{childList:true,subtree:true});addTab();
function hook(){if(typeof renderList==="function"&&!renderList.__apxp){var _r=renderList;renderList=function(){if(on()){load(false);paint();return}return _r.apply(this,arguments)};renderList.__apxp=1}}
setInterval(hook,1000);hook();
})();

/* Change a candidate's offer (candidate page + voice review) without a new application. Needs change_offer.sql */
(function(){
if(window.__apexOfferChange)return;window.__apexOfferChange=1;
function ar(){try{return lang==="ar"}catch(e){return true}}
function btn(id){var b=document.createElement("button");b.className="btn sm";b.type="button";b.setAttribute("data-ofc",id);b.textContent="🔁 "+(ar()?"غيّر الأوفر":"Change offer");return b}
function add(){
  var list=document.getElementById("list")||document.body;
  document.querySelectorAll('[data-vst="accepted"][data-vid]').forEach(function(x){var row=x.parentElement,id=x.getAttribute("data-vid");if(row&&!row.querySelector("[data-ofc]"))row.appendChild(btn(id))});
  var back=document.querySelector('[data-act="candback"]');
  if(back){var card=back.nextElementSibling;try{if(card&&S.cand&&!card.querySelector("[data-ofc]")){var d=document.createElement("div");d.style.marginTop="10px";d.appendChild(btn(S.cand));card.appendChild(d)}}catch(e){}}
}
new MutationObserver(add).observe(document.documentElement,{childList:true,subtree:true});add();
document.addEventListener("click",async function(e){
  var open=e.target.closest("[data-ofc]"),save=e.target.closest("[data-ofs]"),no=e.target.closest("[data-ofx]");
  if(no){no.closest("[data-ofbox]").remove();return}
  if(open){
    var host=open.parentElement;if(host.parentElement.querySelector("[data-ofbox]"))return;
    open.disabled=true;try{await loadSdOff()}catch(x){}open.disabled=false;
    var box=document.createElement("div");box.setAttribute("data-ofbox","1");box.style.marginTop="8px";
    var sel=document.createElement("select");sel.style.width="100%";
    sel.add(new Option(ar()?"اختار الأوفر الجديد…":"Choose the new offer…",""));
    var offers=SDOFF.slice();offers.forEach(function(o,i){sel.add(new Option(o[0]+" · "+o[1],String(i)))});
    var ok=document.createElement("button");ok.className="btn pri sm";ok.type="button";ok.setAttribute("data-ofs",open.getAttribute("data-ofc"));ok.textContent=ar()?"تأكيد":"Confirm";
    var x=document.createElement("button");x.className="btn sm";x.type="button";x.setAttribute("data-ofx","1");x.textContent=ar()?"إلغاء":"Cancel";
    var r=document.createElement("div");r.style.cssText="display:flex;gap:8px;margin-top:8px";r.appendChild(ok);r.appendChild(x);
    box.appendChild(sel);box.appendChild(r);box._offers=offers;host.insertAdjacentElement("afterend",box);return}
  if(save){
    var bx=save.closest("[data-ofbox]"),v=bx.querySelector("select").value;
    if(v===""){toast(ar()?"اختار الأوفر":"Choose an offer");return}
    var of=bx._offers[+v],id=save.getAttribute("data-ofs");save.disabled=true;
    var res=await sb.rpc("change_offer",{p_id:id,p_company:of[0],p_title:of[1]});
    if(res.error){save.disabled=false;toast(/change_offer/.test(res.error.message)?(ar()?"شغّل ملف change_offer.sql الأول":"Run change_offer.sql first"):res.error.message);return}
    [S.vq,S.apps,S.pq].forEach(function(l){(l||[]).forEach(function(a){if(a.id===id){a.job_company=of[0];a.job_title=of[1]}})});
    bx.remove();render();
    toast(ar()?"اتغيّر الأوفر. راجع ميعاد الإنترفيو والشيت.":"Offer changed. Check the interview date and the sheet.")}
});
})();
