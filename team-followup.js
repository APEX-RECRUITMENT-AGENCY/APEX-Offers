var TOFF=[];
async function loadTOff(){try{var res=await fetch("https://docs.google.com/spreadsheets/d/1HJ8X35XIMYZoDQwoOSkvjhuU7HduyXPwOR15GGMNe8c/gviz/tq?tqx=out:csv&sheet=Offers&headers=1");if(!res.ok)return;var rows=csvRows(await res.text());if(rows.length<2)return;
  var hd=rows[0].map(function(h){return String(h).trim().toLowerCase()}),ix=function(n){return hd.indexOf(n)},m={st:ix("status"),c:ix("company"),t:ix("position"),loc:ix("location"),lang:ix("language and level"),exp:ix("experience"),age:ix("age"),w:ix("work mode")},out=[];
  rows.slice(1).forEach(function(r){var g=function(k){return m[k]>-1?String(r[m[k]]||"").trim():""};if(/^active$/i.test(g("st"))&&g("c")&&g("t"))out.push({c:g("c"),t:g("t"),loc:g("loc"),lang:g("lang"),exp:g("exp"),age:g("age"),w:g("w").toUpperCase()})});
  if(out.length){TOFF=out;if(S.cand||S.tab==="home")render()}}catch(e){}}
function cityOf(s){s=nrm(s);if(/جيز|giza|اكتوبر|october|زايد|zayed|دقي|dokki|مهندسين|mohandes|هرم|haram|فيصل|faisal/.test(s))return"Giza";if(/اسكندر|alex/.test(s))return"Alexandria";if(/قاهر|cairo|nasr|نصر|maadi|معادي|heliopolis|مصر الجديد|tagamoa|تجمع|rehab|رحاب|shorouk|شروق|obour|عبور|مدينتي|madinaty|شبرا|shubra|مقطم/.test(s))return"Cairo";return""}
var LV={a2:.5,b1:1,b2:2,c1:3,c2:4};
function lvList(s){var m=nrm(s).match(/\b[abc][12]\b/g)||[];return m.map(function(x){return LV[x]})}
function candLv(s){var l=lvList(s);if(l.length)return Math.max.apply(null,l);var t=nrm(s);if(/advanced|fluent|ممتاز|متقدم|native/.test(t))return 3;if(/upper|good|كويس|جيد/.test(t))return 2;if(/intermediate|متوسط|fair/.test(t))return 1;if(/basic|beginner|ضعيف|مبتدا/.test(t))return .5;return null}
function offerFor(a){var c=nrm(a.job_company),t=nrm(a.job_title);if(!c&&!t)return null;return TOFF.find(function(o){return nrm(o.c)===c&&nrm(o.t)===t})||null}
function mismatch(a){var o=offerFor(a),w=[],ar=lang==="ar";if(!o)return null;
  var g=parseInt(a.age,10),n=(String(o.age).match(/\d{2}/g)||[]).map(Number);
  if(g>0&&n.length){var lo=null,hi=null;if(n.length>=2){lo=Math.min(n[0],n[1]);hi=Math.max(n[0],n[1])}else if(/\+|from|min|over|above|older|فوق/i.test(o.age)&&!/up to|max|under|below|until/i.test(o.age))lo=n[0];else hi=n[0];
    if(hi!=null&&g>hi)w.push(ar?"السن "+g+" فوق الحد الأقصى ("+hi+")":"Age "+g+" is above the maximum ("+hi+")");if(lo!=null&&g<lo)w.push(ar?"السن "+g+" أقل من الحد الأدنى ("+lo+")":"Age "+g+" is below the minimum ("+lo+")")}
  var req=lvList(o.lang);if(req.length){var need=Math.min.apply(null,req),have=candLv(a.english_level);if(have!=null&&have<need)w.push(ar?"الإنجليزي أقل من المطلوب ("+String(o.lang).replace(/^english\s*/i,"")+")":"English is below the requirement ("+o.lang+")")}
  var oc=cityOf(o.loc),cc=cityOf(a.location);if(o.w!=="WFH"&&oc&&cc&&oc!==cc)w.push(ar?"المنطقة ("+a.location+") غير منطقة الوظيفة ("+o.loc+")":"Area ("+a.location+") differs from the job area ("+o.loc+")");
  var e=String(o.exp||"").trim().toLowerCase(),needExp=e&&!/^(not stated|not specified|n\/a|-|not required|no experience|none|fresh|no exp)/.test(e)&&!/not required|no experience/.test(e),ce=String(a.experience||"").replace(/\[src:[^\]]*\]/g,"").trim();
  if(needExp&&(!ce||/^(no|none|n\/a|لا|مفيش|-)/i.test(ce)))w.push(ar?"الوظيفة بتطلب خبرة والمرشح مكتبش خبرة":"The job needs experience and the candidate listed none");
  return w}
function warnHTML(a){var w=mismatch(a),ar=lang==="ar";if(w===null)return"";if(!w.length)return'<div class="mute" style="margin:8px 0;color:#6fd08c">&#10003; '+(ar?"مناسب لشروط الوظيفة":"Meets the job requirements")+'</div>';
  return'<div class="hc" style="border-color:#5a1a1a;margin-top:8px"><b style="color:#ff8a80">&#9888; '+(ar?"مش مطابق لشروط الوظيفة":"Does not match the job requirements")+'</b>'+w.map(function(x){return'<div class="mute" style="margin-top:4px">&bull; '+esc(x)+'</div>'}).join("")+'</div>'}
function wbadge(a){var w=mismatch(a);return w&&w.length?' <span class="pill" style="background:#3a1212;color:#ff6b6b" title="'+esc(w.join(" | "))+'">&#9888; '+w.length+'</span>':''}
/* priority score for "call now" */
function leadScore(a){var s=50,why=[],ar=lang==="ar",hrs=(Date.now()-new Date(a.created_at))/36e5;
  if(hrs<6){s+=20;why.push(ar?"جديد جداً":"very new")}else if(hrs<24){s+=12;why.push(ar?"جديد النهاردة":"new today")}else if(hrs<72)s+=5;else if(hrs>168)s-=10;
  var lv=candLv(a.english_level);if(lv!=null){s+=lv*5;if(lv>=3)why.push(ar?"إنجليزي قوي":"strong English")}
  var ex=String(a.experience||"").replace(/\[src:[^\]]*\]/g,"").trim();if(ex&&!/^(no|none|n\/a|لا|مفيش|-)/i.test(ex)){s+=8;why.push(ar?"عنده خبرة":"has experience")}
  if(typeof a.ai_score==="number")s+=a.ai_score/10;if(a.voice_path||a.voice_link)s+=5;
  var w=mismatch(a);if(w&&w.length){s-=25*w.length;why.push(ar?"غير مطابق":"mismatch")}else if(w)s+=6;
  return{n:s,why:why}}
var FUORD={interview_done:0,reminder:1,accepted_idle:2,idle:3,idle_new:4};
function fuSorted(l){return l.slice().sort(function(a,b){var x=(FUORD[a.reason]==null?9:FUORD[a.reason])-(FUORD[b.reason]==null?9:FUORD[b.reason]);if(x)return x;var A=S.apps.find(function(z){return z.id===a.id}),B=S.apps.find(function(z){return z.id===b.id});return(B?leadScore(B).n:0)-(A?leadScore(A).n:0)})}
/* call outcome */
function outcomeBtns(id){var ar=lang==="ar",K=[["ans",ar?"ردّ":"Answered"],["noans",ar?"ما ردّش":"No answer"],["busy",ar?"مشغول":"Busy"],["later",ar?"كلمني بعدين":"Call later"],["wrong",ar?"رقم غلط":"Wrong number"],["noint",ar?"مش مهتم":"Not interested"]];
  return'<div class="row" style="flex-wrap:wrap;gap:6px;margin-top:8px">'+K.map(function(k){return'<button class="btn sm" data-out="'+k[0]+'" data-id="'+id+'">'+k[1]+'</button>'}).join("")+'</div>'}
function outcomeHTML(a){var ar=lang==="ar";return'<div class="hc" style="margin-top:8px"><b>'+(ar?"نتيجة المكالمة":"Call result")+'</b><div class="mute">'+(ar?"دوس نتيجة المكالمة والنظام يحدّث الحالة وميعاد المتابعة.":"Tap the result; the status and next follow-up update automatically.")+'</div>'+outcomeBtns(a.id)+'</div>'}
function nextTime(h){var d=new Date(Date.now()+h*36e5);if(d.getHours()>=21||d.getHours()<8){d.setDate(d.getDate()+(d.getHours()>=21?1:0));d.setHours(11,0,0,0)}return d.toISOString()}
async function doOutcome(id,kind){var a=S.apps.find(function(x){return x.id===id});if(!a)return;var ar=lang==="ar",patch={},fu=null,label="",hrs=0;
  if(kind==="ans"){label=ar?"ردّ":"Answered";if(a.status==="new"||a.status==="no_answer")patch.status="contacted";if((patch.status||a.status)==="contacted"){fu=nextTime(48);hrs=48}}
  else if(kind==="noans"){label=ar?"ما ردّش":"No answer";patch.status="no_answer";fu=nextTime(4);hrs=4}
  else if(kind==="busy"){label=ar?"مشغول":"Busy";fu=nextTime(3);hrs=3}
  else if(kind==="later"){var h=parseFloat(prompt(ar?"يكلمك بعد كام ساعة؟":"Call back in how many hours?","24"));if(!(h>0))return;label=(ar?"طلب مكالمة بعد ":"Asked for a call back in ")+h+(ar?" ساعة":" h");fu=nextTime(h);hrs=h}
  else if(kind==="wrong"){label=ar?"رقم غلط":"Wrong number";patch.status="rejected"}
  else if(kind==="noint"){label=ar?"مش مهتم":"Not interested";patch.status="rejected"}
  patch.followup_at=fu;patch.followup_note=fu?label:null;
  var ok=await upd(id,patch);if(!ok)return;
  try{await sb.from("candidate_notes").insert({app_id:id,author_id:S.me.id,author_name:S.me.full_name,kind:"call",body:(ar?"نتيجة المكالمة: ":"Call result: ")+label+(fu?(ar?" · متابعة بعد ":" · follow-up in ")+(hrs>=24?Math.round(hrs/24)+(ar?" يوم":" d"):Math.round(hrs)+(ar?" ساعة":" h")):"")})}catch(e){}
  try{await sb.rpc("dismiss_followups",{p_ids:[id]})}catch(e){}
  HM.fu=(HM.fu||[]).filter(function(x){return x.id!==id});HM.out=null;HM.t=0;S.fuc=Math.max(0,(S.fuc||1)-1);
  toast(label+" ✓");if(S.cand===id)loadNotes(id);render()}
document.addEventListener("click",function(e){var b=e.target.closest("[data-out]");if(b){doOutcome(b.dataset.id,b.dataset.out);return}var t=e.target.closest("[data-hout]");if(t){HM.out=HM.out===t.dataset.hout?null:t.dataset.hout;homeRender()}});
/* merge duplicates (owner/admin) */
var RK={rejected:-1,new:0,no_answer:1,contacted:2,interview:3,accepted:4,awaiting_client:4.5,validated:5,hired:6};
function dupHTML(a){if(!isBoss()||!a.phone)return"";var k=p10(a.phone);if(k.length<8)return"";var ds=S.apps.filter(function(x){return x.id!==a.id&&p10(x.phone)===k});if(!ds.length)return"";var ar=lang==="ar";
  return'<div class="hc" style="border-color:#6b4a12;margin-top:8px"><b style="color:#f5b942">&#9888; '+(ar?"فيه سجل مكرر لنفس الرقم":"Duplicate record with the same number")+'</b>'+ds.map(function(d){var keep=(RK[a.status]||0)>(RK[d.status]||0)||((RK[a.status]||0)===(RK[d.status]||0)&&new Date(a.created_at)<=new Date(d.created_at))?a.id:d.id,drop=keep===a.id?d.id:a.id;
    return'<div class="ln row" style="justify-content:space-between;gap:8px"><div><span class="lnk" data-cand="'+d.id+'">'+esc(d.full_name)+'</span><div class="mute">'+fmt(d.created_at)+' · '+esc(stl(d.status))+' · '+esc(d.job_company||"")+'</div></div><button class="btn sm pri" data-merge="'+keep+'|'+drop+'">'+(ar?"ادمج":"Merge")+'</button></div>'}).join("")+'<div class="mute" style="margin-top:6px">'+(ar?"بيفضل السجل الأعلى حالة (أو الأقدم)، وبياخد الملاحظات والبيانات الناقصة من التاني، والتاني بيتمسح.":"Keeps the record with the furthest status (or the oldest), copies notes and missing details from the other, then removes the other.")+'</div></div>'}
document.addEventListener("click",async function(e){var b=e.target.closest("[data-merge]");if(!b)return;var p=b.dataset.merge.split("|"),ar=lang==="ar";if(!confirm(ar?"تدمج السجلين؟ السجل التاني هيتمسح بعد ما بياناته تتنقل.":"Merge these two records? The other one is removed after its data is moved."))return;
  b.disabled=true;var r=await sb.rpc("merge_applications",{p_keep:p[0],p_drop:p[1]});if(r.error){b.disabled=false;toast(ar?"فشل الدمج. شغّل ملف team_tools.sql":"Merge failed. Run team_tools.sql");return}
  S.apps=S.apps.filter(function(x){return x.id!==p[1]});if(S.cand===p[1])S.cand=p[0];await loadData();toast(ar?"اتدمجوا":"Merged");render()});
/* company weekly summary (to send on WhatsApp) */
function wkSummary(co){var now=Date.now(),inR=function(a){return now-new Date(a.created_at)<=7*864e5||(a.interview_at&&Math.abs(now-new Date(a.interview_at))<=7*864e5)},l=S.apps.filter(function(a){return a.job_company===co&&inR(a)}),
  iv=l.filter(function(a){return a.interview_at||["interview","accepted","awaiting_client","validated","hired"].indexOf(a.status)>-1}).length,ac=l.filter(function(a){return["accepted","awaiting_client","validated","hired"].indexOf(a.status)>-1}).length,hi=l.filter(function(a){return a.status==="hired"}).length,
  d1=new Date(now-7*864e5).toLocaleDateString("en-GB",{day:"numeric",month:"short"}),d2=new Date(now).toLocaleDateString("en-GB",{day:"numeric",month:"short"}),r=(CL.rows||[]).find(function(x){return nrm(x.company)===nrm(co)&&x.active});
  return"Weekly update - "+co+" ("+d1+" - "+d2+")\n\nCandidates this week: "+l.length+"\nInterviews: "+iv+"\nAccepted: "+ac+"\nHired: "+hi+(r?"\n\nLive report: "+clBase()+r.token:"")+"\n\nApex Recruitment"}
document.addEventListener("click",function(e){var b=e.target.closest("[data-wk]");if(!b)return;window.open("https://wa.me/?text="+encodeURIComponent(wkSummary(b.dataset.wk)),"_blank","noopener")});
/* pinned announcements */
function annSeen(){try{return JSON.parse(localStorage.getItem("apexAnnSeen")||"[]")}catch(e){return[]}}
function pinnedHTML(){var seen=annSeen(),l=(S.anns||[]).filter(function(a){return a.pinned&&seen.indexOf(a.id)<0}),ar=lang==="ar";if(!l.length)return"";
  return l.map(function(a){return'<div class="hc" style="border-color:#6b4a12"><div class="row" style="justify-content:space-between;gap:8px"><b>&#128204; '+esc(a.title)+'</b><button class="btn sm" data-annseen="'+a.id+'">'+(ar?"تمام":"Got it")+'</button></div><div style="margin-top:6px;white-space:pre-wrap">'+esc(a.body)+'</div></div>'}).join("")}
document.addEventListener("click",async function(e){var s=e.target.closest("[data-annseen]");if(s){var l=annSeen();l.push(s.dataset.annseen);try{localStorage.setItem("apexAnnSeen",JSON.stringify(l.slice(-50)))}catch(x){}homeRender();return}
  var p=e.target.closest("[data-anpin]");if(!p)return;var a=(S.anns||[]).find(function(x){return x.id===p.dataset.anpin});if(!a)return;var r=await sb.from("announcements").update({pinned:!a.pinned}).eq("id",a.id);if(r.error){toast(lang==="ar"?"شغّل ملف team_tools.sql الأول":"Run team_tools.sql first");return}a.pinned=!a.pinned;render()});
/* ---- send the candidate his private status link on WhatsApp ---- */
document.addEventListener("click",function(e){var b=e.target.closest("[data-stl]");if(!b)return;var a=findCand(b.dataset.stl);if(!a||!a.status_token||!a.phone){toast(lang==="ar"?"مفيش رقم أو لينك للمرشح ده":"No phone or link for this candidate");return}
  var nm=String(a.full_name||"").trim().split(/\s+/)[0]||"",u=base()+"status?t="+a.status_token;
  var tx="Hello "+nm+",\nThis is "+(S.me&&S.me.full_name?S.me.full_name:"the Apex team")+" from Apex Recruitment Agency.\n\nYou can follow your application status here anytime:\n"+u+"\n\nBest regards,";
  window.open("https://wa.me/"+waNum(a.phone)+"?text="+encodeURIComponent(tx),"_blank")});
/* ---- offer priority (order on the public Offers page) ---- */
var TP={rows:null,busy:false};
function prK(o){return String(o.c||"").trim().toLowerCase()+"|"+String(o.t||"").trim().toLowerCase()}
async function tpLoad(){if(TP.busy)return;TP.busy=true;try{var r=await sb.from("offer_priority").select("*");TP.err=r.error?r.error.message:"";TP.rows=r.error?[]:(r.data||[])}catch(e){TP.rows=[]}TP.busy=false;if(S.tab==="pri")tpRender()}
function tpOrder(){var m={};(TP.rows||[]).forEach(function(x){m[x.k]=x.pr});return TOFF.map(function(o,i){return{o:o,i:i,p:m[prK(o)]!=null?m[prK(o)]:1e9}}).sort(function(a,b){return a.p-b.p||a.i-b.i}).map(function(x){return x.o})}
function tpRender(){var el=$("list");if(!el)return;var ar=lang==="ar",ord=tpOrder(),has={};(TP.rows||[]).forEach(function(x){has[x.k]=1});
  var h='<div class="card"><div class="name">&#11088; '+(ar?"ترتيب الأوفرز بالأولوية":"Offer priority")+'</div><div class="mute" style="margin-top:4px">'+(ar?"رتّب الوظايف زي ما عايزها تظهر في صفحة الأوفرز للمرشحين. فوق = الأول. ▲▼ يحرّك خطوة، ⏫ يرفعها لأول القايمة.":"Order the jobs as you want candidates to see them on the Offers page. Top = first. ▲▼ moves one step, ⏫ moves it to the top.")+'</div>'+(TP.err?'<div class="mute" style="color:#ff8a80;margin-top:6px">'+(ar?"شغّل ملف offer_priority.sql في Supabase الأول.":"Run offer_priority.sql in Supabase first.")+'</div>':'')+(!TOFF.length?'<div class="mute" style="margin-top:6px">'+(ar?"بنحمّل الوظايف من الشيت…":"Loading jobs from the sheet…")+'</div>':'')+
    '<div class="row" style="margin-top:8px"><button class="btn sm" data-tp="reset">'+(ar?"رجّع الترتيب الأصلي":"Reset to sheet order")+'</button></div></div>';
  ord.forEach(function(o,i){h+='<div class="card" style="padding:10px 12px"><div class="row" style="gap:8px"><span class="pill" style="background:'+(has[prK(o)]?"#12301f;color:#2ecc71":"#242428;color:#9a9ea3")+'">'+(i+1)+'</span><div style="flex:1;min-width:0"><b>'+esc(o.t)+'</b><div class="mute">'+esc(o.c)+(o.loc?" · "+esc(o.loc):"")+'</div></div><div class="row" style="gap:4px;flex:none"><button class="btn sm" data-tp="top" data-i="'+i+'">&#9195;</button><button class="btn sm" data-tp="up" data-i="'+i+'">&#9650;</button><button class="btn sm" data-tp="dn" data-i="'+i+'">&#9660;</button></div></div></div>'});
  el.innerHTML=h}
document.addEventListener("click",async function(e){var b=e.target.closest("[data-tp]");if(!b)return;var ar=lang==="ar",act=b.dataset.tp;
  if(act==="reset"){if(!confirm(ar?"ترجّع الترتيب بتاع الشيت؟":"Go back to the sheet order?"))return;var d=await sb.from("offer_priority").delete().neq("k","");if(d.error){toast(ar?"فشل. شغّل offer_priority.sql":"Failed. Run offer_priority.sql");return}TP.rows=[];tpRender();toast(ar?"اترجّع":"Reset");return}
  var ord=tpOrder(),i=+b.dataset.i,o=ord.splice(i,1)[0];var j=act==="top"?0:act==="up"?Math.max(0,i-1):Math.min(ord.length,i+1);ord.splice(j,0,o);
  var rows=ord.map(function(x,n){return{k:prK(x),company:x.c,title:x.t,pr:n+1,updated_at:new Date().toISOString()}});
  TP.rows=rows;tpRender();var r=await sb.from("offer_priority").upsert(rows,{onConflict:"k"});if(r.error){toast(ar?"ماتحفظش. شغّل offer_priority.sql":"Not saved. Run offer_priority.sql");TP.rows=null;tpLoad()}});
/* ---- bulk interview message (select candidates, send one by one on WhatsApp) ---- */
var SEL={},BK={co:"",n:"",ids:[],f:null,done:{}};
function appsList(skipCo){var P=sq(S.q);return S.apps.filter(function(a){return(!S.filter||a.status===S.filter)&&dayOk(a)&&(skipCo||!BK.co||a.job_company===BK.co)&&P.ok(a)})}
function selIds(){return Object.keys(SEL).filter(function(k){return SEL[k]&&findCand(k)})}
function bkBar(list){
  var ar=lang==="ar",cs={};list.forEach(function(a){var c=a.job_company||"";if(c)cs[c]=(cs[c]||0)+1});
  var o='<option value="">'+(ar?"كل الشركات":"All companies")+'</option>'+Object.keys(cs).sort().map(function(c){return'<option value="'+esc(c)+'"'+(BK.co===c?" selected":"")+'>'+esc(c)+' ('+cs[c]+')</option>'}).join("");
  return'<div class="card" id="bkbar"><div class="name">&#9993; '+(ar?"رسالة إنترفيو لمجموعة":"Bulk interview message")+'</div>'+
  '<div class="mute" style="margin-top:4px">'+(ar?"اختار الشركة ودوس “حدد”، أو علّم المرشحين بإيدك. التحديد بيشتغل على المرشحين الظاهرين دلوقتي.":"Pick a company and tap Select, or tick candidates by hand. Selection applies to the candidates shown now.")+'</div>'+
  '<div class="grid2"><select id="bk_co">'+o+'</select><input id="bk_n" type="number" min="1" inputmode="numeric" placeholder="'+(ar?"عدد معين (اختياري): أول N":"Only the first N (optional)")+'" value="'+esc(BK.n)+'"></div>'+
  '<div class="row" style="margin-top:8px"><select id="xl_p" style="width:auto"><option value="7">'+(ar?"آخر 7 أيام":"Last 7 days")+'</option><option value="30">'+(ar?"آخر 30 يوم":"Last 30 days")+'</option><option value="all">'+(ar?"كله":"All time")+'</option></select><button class="btn sm" data-xl="co">&#128202; '+(ar?"إكسل للشركة المختارة":"Excel: chosen company")+'</button><button class="btn sm" data-xl="all">&#128202; '+(ar?"إكسل كل الشركات":"Excel: all companies")+'</button></div>'+
  '<div class="row" style="margin-top:8px"><button class="btn sm" data-bkact="sel">&#9745; '+(ar?"حدد":"Select")+'</button><button class="btn sm" data-bkact="clr">'+(ar?"امسح التحديد":"Clear")+'</button><button class="btn sm pri" data-bkact="open">&#9993; '+(ar?"ابعت رسالة للمحددين":"Message selected")+' (<span id="bk_cnt">'+selIds().length+'</span>)</button></div></div>';
}
function confHit(a){var co=sdN(a.job_company),ti=sdN(a.job_title),hit=null;CONF.forEach(function(x){if(!hit&&sdN(x[0])===co&&sdN(x[1])===ti)hit=x});return hit}
function bkFields(){var e=$("bk_d");return{d:e?e.value.trim():"today"}}
function bkMsg(a,f){
  var first=String(a.full_name||"").trim().split(/\s+/)[0]||"",co=String(a.job_company||"").trim(),me1=String(S.me.full_name||"").trim().split(/\s+/)[0]||S.me.full_name,ti=String(a.job_title||"").trim();
  return "Hello"+(first?" "+first:"")+",\n\nThis is "+me1+" from the "+(co?co+" ":"")+"recruitment team. We reviewed your profile and would like to invite you to a short interview for the "+(ti?ti+" ":"")+"position.\n\n📅 Date: "+(f.d||"today")+"\n\nPlease confirm if this works for you, or let me know a better time.\n\nBest regards,\n"+me1+(co?" | "+co:"")}
function bkPreview(){var ids=selIds(),a=ids.length?findCand(ids[0]):null,p=$("bk_p");if(p)p.value=a?bkMsg(a,bkFields()):""}
function bkOpen(){
  var ar=lang==="ar",ids=selIds().filter(function(i){return waNum(findCand(i).phone).length>=8});
  var skipped=selIds().length-ids.length;
  if(!ids.length){toast(ar?"حدد مرشحين الأول":"Select candidates first");return}
  BK.ids=ids;BK.done={};BK.f=null;
  var first=findCand(ids[0]),h0=confHit(first),same=ids.every(function(i){return sdN(findCand(i).job_company)===sdN(first.job_company)});
  var m=document.createElement("div");m.className="bkm";m.id="bkm";
  m.innerHTML='<div class="bkb"><div class="row"><b>&#9993; '+(ar?"رسالة تحديد معاد الإنترفيو":"Interview schedule message")+'</b><button class="btn sm" data-bkact="close" style="margin-inline-start:auto">&#10005;</button></div>'+
  '<div id="bk_form"><div class="mute" style="margin-top:6px">'+ids.length+(ar?" مرشح محدد":" candidates selected")+(skipped?" ("+skipped+(ar?" بدون رقم صالح اتشالوا)":" without a valid phone skipped)"):"")+'</div>'+
  '<label class="mute">'+(ar?"اليوم (بيظهر في الرسالة)":"Day (shown in the message)")+'</label><input id="bk_d" dir="auto" value="today">'+
  '<label class="mute">'+(ar?"معاينة (أول مرشح)":"Preview (first candidate)")+'</label><textarea id="bk_p" rows="12" readonly dir="ltr" style="text-align:left"></textarea>'+
  '<button class="btn pri" data-bkact="start" style="margin-top:10px;width:100%">'+(ar?"ابدأ الإرسال":"Start sending")+'</button></div><div id="bk_q" style="display:none"></div></div>';
  document.body.appendChild(m);bkPreview()}
function bkQueue(){
  var ar=lang==="ar",n=BK.ids.length,d=BK.ids.filter(function(i){return BK.done[i]}).length,q=$("bk_q");if(!q)return;
  q.innerHTML='<div class="row" style="margin:8px 0"><b>'+d+' / '+n+'</b><span class="mute">'+(ar?"دوس “التالي”، واتساب هيفتح بالرسالة جاهزة، دوس إرسال وارجع هنا.":"Tap Next, WhatsApp opens with the message ready, press send, then come back here.")+'</span></div>'+
  (d<n?'<button class="btn pri" data-bkact="next" style="width:100%;margin-bottom:8px">&#9654; '+(ar?"التالي":"Next")+'</button>':'<div class="card" style="margin-bottom:8px">&#9989; '+(ar?"خلصت الكل":"All done")+'</div>')+
  BK.ids.map(function(i){var a=findCand(i);if(!a)return"";var dn=BK.done[i];return'<div class="bkq'+(dn?" done":"")+'"><span style="flex:1">'+esc(a.full_name)+'<br><span class="mute" dir="ltr">'+esc(a.phone)+'</span></span><button class="btn sm'+(dn?"":" pri")+'" data-bksend="'+i+'">'+(dn?"&#10003; ":"&#128172; ")+(ar?(dn?"اتبعتت":"ابعت"):(dn?"Sent":"Send"))+'</button></div>'}).join("")}
function bkSend(id){var a=findCand(id);if(!a||!BK.f)return;window.open("https://wa.me/"+waNum(a.phone)+"?text="+encodeURIComponent(bkMsg(a,BK.f)),"_blank");BK.done[id]=1;bkQueue()}
document.addEventListener("click",async function(e){
  var b=e.target.closest("[data-bkact],[data-bksend]");if(!b)return;var ar=lang==="ar",act=b.dataset.bkact;
  if(b.dataset.bksend){bkSend(b.dataset.bksend);return}
  if(act==="sel"){
    var pool=appsList().filter(function(a){return(!BK.co||a.job_company===BK.co)&&waNum(a.phone).length>=8}),n=parseInt(BK.n,10);
    if(n>0)pool=pool.slice(0,n);SEL={};pool.forEach(function(a){SEL[a.id]=true});renderList();
    toast(pool.length+(ar?" مرشح اتحدد":" selected"));return}
  if(act==="clr"){SEL={};renderList();return}
  if(act==="open"){bkOpen();return}
  if(act==="close"){var m=$("bkm");if(m)m.remove();return}
  if(act==="next"){var nx=BK.ids.filter(function(i){return!BK.done[i]})[0];if(nx)bkSend(nx);return}
  if(act==="start"){
    BK.f=bkFields();
    $("bk_form").style.display="none";$("bk_q").style.display="block";bkQueue();return}
});
document.addEventListener("change",function(e){var t=e.target;
  if(t.dataset&&t.dataset.bk){SEL[t.dataset.bk]=t.checked;var c=$("bk_cnt");if(c)c.textContent=selIds().length;return}
  if(t.id==="bk_co"){BK.co=t.value;renderList()}});
document.addEventListener("input",function(e){var t=e.target;if(t.id==="bk_n"){BK.n=t.value;return}if(t.id&&t.id.indexOf("bk_")===0&&t.id!=="bk_p")bkPreview()});
document.addEventListener("click",async function(e){
  var b=e.target.closest("[data-wconf],[data-wat],[data-wsend],[data-cndel],[data-act],[data-tab],[data-f],[data-copy],[data-toggle],[data-voice],[data-del],[data-ren],[data-vst],[data-vf],[data-nperm],[data-pdl],[data-pdh],[data-vls],[data-bell],[data-rv],[data-pp],[data-anpost],[data-andel],[data-cand],[data-rf]");if(!b)return;
  if(b.dataset.anpost){var at=$("an_t").value.trim(),ab2=$("an_b").value.trim();if(at.length<2||ab2.length<2){toast(lang==="ar"?"اكتب العنوان والخبر":"Write a title and message");return}var ar3=await sb.rpc("post_announcement",{p_title:at,p_body:ab2});if(ar3.error){toast(ar3.error.message);return}await loadAnns();renderList();toast(lang==="ar"?"اتنشر واتبعت للكل":"Posted");return}
  if(b.dataset.andel){if(!confirm(lang==="ar"?"تمسح الخبر ده؟":"Delete this announcement?"))return;var dd=await sb.from("announcements").delete().eq("id",b.dataset.andel).select();if(dd.error||!dd.data||!dd.data.length){toast(dd.error?dd.error.message:"Not allowed");return}S.anns=S.anns.filter(function(x){return x.id!==b.dataset.andel});renderList();return}
  if(b.dataset.pp){var pp0=S.team.find(function(x){return x.id===b.dataset.pp});var pr0=await sb.from("profiles").update({can_panel:!pp0.can_panel}).eq("id",pp0.id).select();if(pr0.error||!pr0.data||!pr0.data.length){toast(pr0.error?pr0.error.message:"Not allowed");return}pp0.can_panel=!pp0.can_panel;render();return}
  if(b.dataset.rv){var rp=S.team.find(function(x){return x.id===b.dataset.rv});var rr2=await sb.from("profiles").update({can_review:!rp.can_review}).eq("id",rp.id).select();if(rr2.error||!rr2.data||!rr2.data.length){toast(rr2.error?rr2.error.message:"Not allowed");return}rp.can_review=!rp.can_review;renderList();toast(T("saved"));return}
  if(b.dataset.aiev){S.aiTried=S.aiTried||{};S.aiTried[b.dataset.aiev]=1;var ra=(S.vq||[]).find(function(x){return x.id===b.dataset.aiev});if(ra)ra.ai_status=null;renderList();S.aiFail=S.aiFail||{};delete S.aiFail[b.dataset.aiev];var rr=null;try{rr=await sb.functions.invoke("evaluate-voice",{body:{app_id:b.dataset.aiev}})}catch(x){rr={error:x}}if(rr&&rr.error)S.aiFail[b.dataset.aiev]=await errTxt(rr.error);await loadVQ();(S.vq||[]).forEach(function(a){if(S.aiFail[a.id]&&!a.ai_status){a.ai_status="error";a.ai_summary=S.aiFail[a.id]}});renderList();return}
  if(b.dataset.wconf){watConf(b.dataset.wconf);return}
  if(b.dataset.wat){S.wat=S.wat===b.dataset.wat?null:b.dataset.wat;render();return}
  if(b.dataset.wsend!==undefined){watSend(+b.dataset.wsend,b.dataset.wid);return}
  if(b.dataset.cndel){var cid=b.dataset.cn;var rdl=await sb.from("candidate_notes").delete().eq("id",b.dataset.cndel).select();if(rdl.error||!rdl.data||!rdl.data.length){toast(rdl.error?rdl.error.message:"Not allowed");return}S.cn[cid]=(S.cn[cid]||[]).filter(function(x){return x.id!==b.dataset.cndel});render();return}
  if(b.dataset.cand){openCand(b.dataset.cand);return}
  if(b.dataset.rf!==undefined){S.rf=b.dataset.rf;renderList();return}
  if(b.dataset.pf){S.pf=b.dataset.pf;renderList();return}
  if(b.dataset.pdh){if(!confirm(lang==="ar"?"تمسح السطر ده من التقرير؟":"Remove this line from the report?"))return;var dr=await sb.rpc("panel_daily_hide",{p_day:b.dataset.pdh,p_company:b.dataset.pdc,p_title:b.dataset.pdt});if(dr.error){toast(dr.error.message);return}await loadPD();render();return}
  if(b.dataset.pst){var pr=await sb.rpc("set_panel_status",{p_app:b.dataset.pid,p_status:b.dataset.pst});if(pr.error){toast(pr.error.message);return}var pa=(S.pq||[]).find(function(x){return x.id===b.dataset.pid});if(pa)pa.panel_status=b.dataset.pst;renderList();return}
  if(b.dataset.vf){S.vf=b.dataset.vf;renderList();return}
  if(b.dataset.pdl){var ds=await sb.storage.from("voice").createSignedUrl(b.dataset.pdl,3600,{download:true});if(ds.error){toast(ds.error.message);return}var pa=S.apps.find(function(x){return x.voice_path===b.dataset.pdl}),okm=await dlMp3(ds.data.signedUrl,(pa&&pa.full_name?pa.full_name:"voice"));if(!okm)location.href=ds.data.signedUrl;return}
  if(b.dataset.vls){var vin=document.querySelector('[data-vlin="'+b.dataset.vls+'"]'),vv=vin?vin.value.trim():"";if(!vv){toast(lang==="ar"?"الزق لينك Vocaroo":"Paste the Vocaroo link");return}var sr=await sb.rpc("set_voice_link",{p_app:b.dataset.vls,p_link:vv});if(sr.error){toast(sr.error.message);return}await loadPQ();renderList();toast(T("saved"));return}
  if(b.dataset.nperm){try{await Notification.requestPermission()}catch(x){}renderList();return}
  if(b.dataset.vst){var vid=b.dataset.vid,vta=document.querySelector('[data-vn="'+vid+'"]'),vnote=vta?vta.value:"";var vr=await sb.rpc("review_voice",{p_app:vid,p_status:b.dataset.vst,p_note:vnote});if(vr.error){toast(vr.error.message);return}var vq2=(S.vq||[]).find(function(x){return x.id===vid});if(vq2){vq2.voice_status=b.dataset.vst;vq2.voice_note=vnote||null;vq2.voice_reviewed_at=new Date().toISOString()}var va2=S.apps.find(function(x){return x.id===vid});if(va2){var vs3=b.dataset.vst;if(vs3==='accepted'&&['new','contacted','no_answer','rejected'].indexOf(va2.status)>-1)va2.status='accepted';else if(vs3==='rejected'&&['new','contacted','no_answer','accepted','interview'].indexOf(va2.status)>-1)va2.status='rejected';va2.voice_status=b.dataset.vst;va2.voice_note=vnote||null;va2.voice_reviewed_at=new Date().toISOString()}render();toast(vlabel(b.dataset.vst));return}
  if(b.dataset.ren){var um=S.team.find(function(x){return x.id===b.dataset.ren});var nn=prompt(lang==="ar"?"اسم اليونيت":"Unit name",um.unit_name||"");if(nn===null)return;nn=nn.trim().slice(0,60);var rn=await sb.from("profiles").update({unit_name:nn||null}).eq("id",um.id).select();if(rn.error||!rn.data||!rn.data.length){toast(rn.error?rn.error.message:"Not allowed");return}um.unit_name=nn||null;renderList();toast(T("saved"));return}
  if(b.dataset.del){var da=S.apps.find(function(x){return x.id===b.dataset.del});if(!da||!confirm(lang==="ar"?"متأكد إنك عايز تمسح "+da.full_name+"؟ هتلاقيه في العمليات > المحذوفات لمدة ٣٠ يوم.":"Delete "+da.full_name+"? This cannot be undone."))return;var dr=await sb.from("applications").delete().eq("id",da.id).select();if(dr.error||!dr.data||!dr.data.length){toast(dr.error?dr.error.message:"Not allowed");return}S.apps=S.apps.filter(function(x){return x.id!==da.id});render();toast(lang==="ar"?"اتمسح":"Deleted");return}
  if(b.dataset.per){S.per=b.dataset.per;renderList();return}
  if(b.dataset.voice){var vs=await sb.storage.from("voice").createSignedUrl(b.dataset.voice,3600);if(vs.error){toast(vs.error.message);return}var box=document.getElementById("v_"+b.dataset.vid);box.innerHTML='<audio controls autoplay preload="auto" style="width:100%" src="'+vs.data.signedUrl+'"></audio>';return}
  if(b.dataset.bell){var np=window.Notification?Notification.permission:"none";
    if(np==="default"){try{var rp=await Notification.requestPermission();if(rp==="granted"){toast(lang==="ar"?"تم تفعيل التنبيهات ✅":"Alerts enabled ✅");try{new Notification("Apex",{body:lang==="ar"?"التنبيهات شغالة":"Alerts are on"})}catch(e){}}else if(rp==="denied")toast(lang==="ar"?"التنبيهات مرفوضة. فعّلها من إعدادات المتصفح للموقع":"Alerts blocked. Enable them in browser site settings")}catch(x){}return}
    if(np==="denied"){toast(lang==="ar"?"التنبيهات مقفولة. فعّلها من إعدادات المتصفح للموقع":"Alerts are blocked. Enable them in browser site settings")}
    S.tab="nt";render();return}
  if(b.dataset.tab){S.tab=b.dataset.tab;S.gq="";if(S.tab==="vr")await loadVQ();if(S.tab==="pn")await loadPD();if(S.tab==="an")await loadAnns();render();return}
  if(b.dataset.f!==undefined&&b.classList.contains("chip")){S.filter=b.dataset.f;renderList();return}
  if(b.dataset.copy){copy(b.dataset.copy);return}
  if(b.dataset.toggle){var p=S.team.find(function(x){return x.id===b.dataset.toggle});if(!p)return;var ar6=lang==="ar";
    if(!confirm(ar6?"هتمسح "+p.full_name+" من السيستم نهائياً ومش هيقدر يدخل تاني.\nالكانديديتس والناس اللي تحته هيتنقلوا للمسؤول عنه.\nمتأكد؟":"Delete "+p.full_name+" from the system permanently? They will not be able to log in again.\nTheir candidates and team members move to their manager.\nContinue?"))return;
    var r=await sb.rpc("remove_member",{p_id:p.id});if(r.error){toast(r.error.message);return}
    toast(ar6?"اتمسح":"Deleted");await loadData();render();return}
  var a=b.dataset.act;
  if(a==="copylink")copy(base()+"index.html?ref="+S.me.ref_code);
  else if((a==="login"||a==="signup")&&(!$("em").value.trim()||!$("pw").value)){toast(lang==="en"?"Enter your email and password":"اكتب الإيميل وكلمة السر")}
  else if(a==="login"){var r1=await sb.auth.signInWithPassword({email:$("em").value.trim(),password:$("pw").value});if(r1.error)toast(r1.error.message);else boot()}
  else if(a==="signup"){var r2=await sb.auth.signUp({email:$("em").value.trim(),password:$("pw").value});if(r2.error)toast(r2.error.message);else if(!r2.data.session){S.msg=T("confirm");render()}else boot()}
  else if(a==="finish"){
    var nm=$("nm").value.trim(),cd=$("cd").value.trim();if(nm.length<2){toast(T("name"));return}
    var pd=$("ph").value.replace(/\D/g,"").replace(/^(0020|20)/,"0");if(pd.length===10&&pd[0]==="1")pd="0"+pd;
    if(!/^01[0125]\d{8}$/.test(pd)){toast(T("badPhone"));$("ph").focus();return}
    var r3=cd?await sb.rpc("redeem_invite",{p_code:cd,p_name:nm}):await sb.rpc("claim_owner",{p_name:nm});
    if(r3.error){toast(errMsg(r3.error));return}
    var r4=await sb.rpc("set_my_phone",{p_phone:pd});if(r4.error)toast(T("badPhone")+" ("+r4.error.message+")");
    boot();
  }
  else if(a==="candback"){closeCand()}
  else if(a==="sdoffer"){
    var oi=$("sd_offer").value;if(oi===""){toast(lang==="ar"?"اختار الأوفر":"Choose an offer");return}
    b.disabled=true;var of=SDOFF[+oi],orr=await upd(b.dataset.sdid,{job_company:of[0],job_title:of[1]});b.disabled=false;
    if(orr){render();toast(lang==="ar"?"اتحدد الأوفر":"Offer assigned")}
  }
  else if(a==="sdopen"){S.sdOpen=S.sdOpen===S.cand?null:S.cand;render()}
  else if(a==="sdsave"){
    var sdid=b.dataset.sdid,sdap=S.apps.find(function(x){return x.id===sdid}),sdo={},sdok=false;
    document.querySelectorAll("[data-sdl]").forEach(function(i){var v=i.value.trim();if(v)sdo[i.getAttribute("data-sdl")]=v;if(/phone|^number$/i.test(i.getAttribute("data-sdl"))&&v)sdok=true});
    if(!sdok){toast(lang==="ar"?"اكتب رقم التليفون":"Enter the phone number");return}
    b.disabled=true;
    var sdr=await upd(sdid,{sheet_data:sdo});
    b.disabled=false;
    if(sdr){S.sdOpen=null;render();toast(lang==="ar"?"اتحفظ واتبعت للشيت":"Saved and sent to the sheet")}
  }
  else if(a==="addcand"){S.addOpen=!S.addOpen;recReset();renderList();if(S.addOpen){recUI();if($("ac_n"))$("ac_n").focus()}}
  else if(a==="recstart")await recStart();
  else if(a==="recstop")recStop();
  else if(a==="recdel"){recReset();recUI()}
  else if(a==="saveadd"){
    var ar8=lang==="ar",nm8=$("ac_n").value.trim(),ph8=$("ac_p").value.trim(),dg8=ph8.replace(/\D/g,""),vl8=$("ac_v").value.trim();
    if(nm8.length<2||dg8.length<8){toast(ar8?"اكتب الاسم ورقم صحيح":"Enter a name and a valid phone");return}
    if(S.apps.some(function(x){return String(x.phone||"").replace(/\D/g,"")===dg8})){toast(ar8?"الرقم ده مسجّل قبل كده":"This phone is already registered");return}
    try{var dq=await sb.rpc("check_duplicate",{p_phone:ph8});if(dq.data&&dq.data.length){var d0=dq.data[0];toast((ar8?"الرقم ده مسجّل قبل كده: ":"Phone already registered: ")+d0.full_name+(d0.recruiter_name?" ("+d0.recruiter_name+")":"")+" · "+stl(d0.status));return}}catch(x){}
    if(REC.mr&&REC.mr.state==="recording"){toast(ar8?"أوقف التسجيل الأول":"Stop the recording first");return}
    if(vl8&&!/^https:\/\/(www\.)?(vocaroo\.com|voca\.ro)\//i.test(vl8)){toast(ar8?"لينك vocaroo غير صحيح":"Invalid vocaroo link");return}
    if(!REC.blob&&!vl8){toast(ar8?"الفويس مطلوب: سجّل أو الصق لينك":"Voice note required: record or paste a link");return}
    var btn8=document.querySelector('[data-act="saveadd"]');if(btn8)btn8.disabled=true;
    var row8={full_name:nm8.slice(0,120),phone:ph8.slice(0,30),age:parseInt($("ac_a").value,10)||null,english_level:$("ac_l").value||null,graduation:$("ac_g").value||null,location:$("ac_c").value.trim().slice(0,120)||null,night_shifts:$("ac_s").value||null,voice_link:vl8||null,notes:$("ac_t").value.trim()||null,recruiter_id:S.me.id,status:"new"};
    if(REC.blob){
      var ct8=(REC.blob.type||"audio/webm").split(";")[0],ex8=ct8.indexOf("mp4")>-1?"m4a":"webm",path8="team/"+S.me.id+"_"+Date.now()+"."+ex8;
      var up8=await sb.storage.from("voice").upload(path8,REC.blob,{contentType:ct8});
      if(up8.error){toast(up8.error.message);if(btn8)btn8.disabled=false;return}
      row8.voice_path=path8;row8.voice_secs=REC.secs;
    }
    var r8=await sb.from("applications").insert(row8).select().single();
    if(r8.error){toast(r8.error.message);if(btn8)btn8.disabled=false;return}
    S.apps.unshift(r8.data);S.addOpen=false;recReset();render();toast(T("saved"));
  }
  else if(a==="sfsave"){
    var ar5=lang==="ar",pts=[];if(S.filter)pts.push(stl(S.filter));if(S.q)pts.push(S.q);if(S.fday)pts.push(S.fday==="today"?(ar5?"النهاردة":"Today"):(ar5?"آخر ٧ أيام":"Last 7 days"));
    if(!pts.length){toast(ar5?"اختار فلتر أو اكتب بحث الأول":"Set a filter or search first");return}
    var rsf=await sb.from("saved_filters").insert({user_id:S.me.id,name:pts.join(" · ").slice(0,60),filter:{f:S.filter,q:S.q,d:S.fday||""}}).select().single();
    if(rsf.error){toast(rsf.error.message);return}S.sf=(S.sf||[]).concat([rsf.data]);renderList();toast(T("saved"));
  }
  else if(a==="sfdel"){var sel=$("sf_sel");if(!sel||!sel.value){toast(lang==="ar"?"اختار فلتر من القايمة الأول":"Pick a saved filter first");return}
    var rdf=await sb.from("saved_filters").delete().eq("id",sel.value);if(rdf.error){toast(rdf.error.message);return}S.sf=S.sf.filter(function(x){return x.id!==sel.value});renderList();
  }
  else if(a==="cnadd"){
    var cid9=b.dataset.id,tx9=($("cn_t")||{value:""}).value.trim();if(!tx9)return;
    var rcn=await sb.from("candidate_notes").insert({app_id:cid9,author_id:S.me.id,author_name:S.me.full_name,kind:"note",body:tx9.slice(0,2000)}).select().single();
    if(rcn.error){toast(rcn.error.message);return}S.cn=S.cn||{};S.cn[cid9]=[rcn.data].concat(S.cn[cid9]||[]);render();
  }
  else if(a==="saveprof"){
    var ar7=lang==="ar",ag=$("pf_age").value.trim(),agn=ag?parseInt(ag,10):null;
    if(ag&&(!(agn>=16&&agn<=80))){toast(ar7?"السن غير صحيح":"Invalid age");return}
    var pr7={p_phone:$("pf_phone").value.trim(),p_wallet:$("pf_wallet").value.trim(),p_leader:$("pf_leader").value.trim(),p_um:$("pf_um").value.trim(),p_email:$("pf_mail").value.trim(),p_age:agn};
    var rs7=await sb.rpc("update_my_profile",pr7);if(rs7.error){toast(rs7.error.message);return}
    var up7={phone:pr7.p_phone||null,wallet_number:pr7.p_wallet||null,leader_name:pr7.p_leader||null,unit_manager_name:pr7.p_um||null,contact_email:pr7.p_email||null,age:agn};
    S.pd=S.pd||{};up7.user_id=S.me.id;S.pd[S.me.id]=up7;toast(T("saved"));
  }
  else if(a==="distribute"){
    var ar2=lang==="ar",ow=ownerId(),fr=function(r){return S.team.filter(function(x){return x.role===r&&x.parent_id===ow})};
    var ums=S.team.filter(function(x){return x.role==="unit_manager"&&x.active});if(!ums.length){toast(ar2?"مفيش Unit Manager":"No unit managers");return}
    var ntl=fr("team_leader").length,nrc=fr("recruiter").length;if(!ntl&&!nrc){return}
    if(!confirm(ar2?"هيتوزع "+ntl+" تيم ليدر و"+nrc+" ريكروتر على اليونتات. تكمّل؟":"Distribute "+ntl+" team leaders and "+nrc+" recruiters across units?"))return;
    var cnt=function(id,r){return S.team.filter(function(x){return x.parent_id===id&&x.role===r}).length},fail=0;
    async function mv(p,par){var rr=await sb.rpc("change_role",{p_id:p.id,p_role:p.role,p_parent:par.id});if(rr.error)fail++;else p.parent_id=par.id}
    for(var t of fr("team_leader")){ums.sort(function(x,y){return cnt(x.id,"team_leader")-cnt(y.id,"team_leader")});await mv(t,ums[0])}
    var tls=S.team.filter(function(x){return x.role==="team_leader"&&x.active&&x.parent_id!==ow});
    for(var r of fr("recruiter")){
      var pool=tls.length?tls:ums;pool.sort(function(x,y){return cnt(x.id,"recruiter")-cnt(y.id,"recruiter")});await mv(r,pool[0])
    }
    toast(fail?(ar2?"فشل "+fail+" نقل":fail+" failed"):(ar2?"اتوزعوا":"Done"));render();
  }
  else if(a==="mkinvite"){
    var role=$("ir").value,par=$("ip").value;if(!par)return;
    var r4=await sb.from("invite_codes").insert({role:role,parent_id:par,created_by:S.me.id}).select().single();
    if(r4.error)toast(r4.error.message);else{S.invites.unshift(r4.data);renderList()}
  }
});
document.addEventListener("change",async function(e){
  var t=e.target;
  if(t.id==="ir"){fillParents();return}
  if(t.dataset.role||t.dataset.par){
    var pid=t.dataset.role||t.dataset.par,pr=S.team.find(function(x){return x.id===pid}),patch={};
    var nr=t.dataset.role?t.value:pr.role,np=t.dataset.par?t.value:pr.parent_id,ar=lang==="ar";
    var kids=S.team.filter(function(x){return x.parent_id===pid&&RANK[x.role]<=RANK[nr]});
    if(kids.length){toast(ar?"الشخص ده تحته ناس، انقلهم الأول":"This person has people under them, move them first");renderList();return}
    var par=S.team.find(function(x){return x.id===np});
    if(!par||RANK[par.role]>=RANK[nr]){np=S.me.id}
    var rr=await sb.rpc("change_role",{p_id:pid,p_role:nr,p_parent:np});
    if(rr.error)toast(rr.error.message);else{pr.role=nr;pr.parent_id=np;toast(T("saved"))}
    renderList();return;
  }
  if(t.id==="ac_p"){var dd=$("ac_dup");if(dd){dd.textContent="";if(t.value.replace(/\D/g,"").length>=8){try{var dr0=await sb.rpc("check_duplicate",{p_phone:t.value});if(dr0.data&&dr0.data.length){var x0=dr0.data[0];dd.textContent=(lang==="ar"?"⚠️ الرقم ده موجود: ":"⚠️ Already exists: ")+x0.full_name+(x0.recruiter_name?" ("+x0.recruiter_name+")":"")+" · "+stl(x0.status)}}catch(x){}}}return}
  if(t.id==="sf_sel"){var sf=(S.sf||[]).find(function(x){return x.id===t.value});if(sf){S.filter=sf.filter.f||"";S.q=sf.filter.q||"";S.fday=sf.filter.d||"";renderList()}return}
  if(t.id==="sf_day"){S.fday=t.value;renderList();return}
  if(t.dataset.fu){if(await upd(t.dataset.fu,{followup_at:t.value?new Date(t.value).toISOString():null}))toast(T("saved"));return}
  if(t.dataset.st){if(await upd(t.dataset.st,{status:t.value})){renderList();if(S.cand){render();loadNotes(S.cand)}}}
  else if(t.dataset.rc){if(await upd(t.dataset.rc,{recruiter_id:t.value||null})){toast(T("saved"));if(S.cand)render()}}
  else if(t.dataset.iv){if(await upd(t.dataset.iv,{interview_at:t.value?new Date(t.value).toISOString():null}))toast(T("saved"))}
  else if(t.dataset.nt){if(await upd(t.dataset.nt,{notes:t.value}))toast(T("saved"))}
});
document.addEventListener("input",function(e){if(e.target.id==="gq"){S.gq=e.target.value;applyGQ();return}
if(e.target.id==="tq"){S.tq=e.target.value;var pos2=e.target.selectionStart;renderList();var q2=$("tq");if(q2){q2.focus();try{q2.setSelectionRange(pos2,pos2)}catch(x){}}return}
if(e.target.id==="q"){S.q=e.target.value;var el=$("list"),pos=e.target.selectionStart;renderList();var q=$("q");if(q){q.focus();try{q.setSelectionRange(pos,pos)}catch(x){}}}});
$("lg").onclick=function(){lang=lang==="ar"?"en":"ar";try{localStorage.setItem("apexLang",lang)}catch(e){}render()};
$("out").onclick=async function(){await sb.auth.signOut();S.session=null;S.me=null;render()};
if(sb)sb.auth.onAuthStateChange(function(ev){if(ev==="SIGNED_OUT"){S.session=null;S.me=null;render()}});
boot();
