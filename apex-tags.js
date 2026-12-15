/* Apex name tags: shows a small tag next to a recruiter's name everywhere in the app:
   level icon + best (or pinned) badge + live title + streak. Also: badge notifications and a one-tap "Congrats".
   Needs tags/tags.sql (team_tags, cheer_badge). Safe by design: if the server part is missing, nothing is shown and nothing breaks.
   It only ADDS a small element after a name; it never changes or removes the app's own text. Load it AFTER the other scripts. */
(function(){
if(window.__apexTags)return;window.__apexTags=1;
var BADGES={junior_senior:["🏅","ترقية سينيور","Senior"],first_hire:["🎯","أول تعيين","First hire"],top_week:["🏆","أسطورة الأسبوع","Top of the week"],sniper:["🎯","القنّاص","Sniper"],tl_badge:["🎖️","ترقية تيم ليدر","Team Leader"],um_badge:["🎖️","ترقية يونيت مانجر","Unit Manager"],streak_7:["🔥","استمرارية ٧ أيام","7-day streak"],top_month:["🏆","أسطورة الشهر","Top of the month"],ach_h50:["🏭","٥٠ تعيين","50 Hires"],ach_apps100:["📥","١٠٠ تقديم","100 Applications"],ach_apps1000:["📚","١٠٠٠ تقديم","1000 Applications"],ach_express:["⚡","إكسبرس","Express"],ach_bolt:["💥","برق","Bolt"],ach_w10:["🗼","١٠ في أسبوع","10 in a Week"],ach_retention:["💎","الوفاء","Retention"],ach_variety:["🌐","التنويع","Variety"],ach_week4:["📆","الانتظام","Consistent"],ach_goal3:["🎯","على الهدف","On Goal"],ach_rescuer:["🚑","المنقذ","Rescuer"],ach_first100:["📊","أول ١٠٠","First to 100"],team_bond:["🤝","الواحد","Team Bond"],season_team:["🎌","أبطال الموسم","Team Champions"],academy_grad:["🎓","خريج الأكاديمية","Academy Graduate"],academy_exam:["📜","ناجح في امتحان أبيكس","Exam Passed"],team_month:["🏅","فريق الشهر","Team of the Month"]};
var TITLES={week_star:["🌟","نجم الأسبوع","Star of the Week"],month_legend:["🏆","أسطورة الشهر","Legend of the Month"],legend_90d:["👑","الأسطورة","The Legend"]};
var LV={recruiter:["🥉","جونيور","Junior"],senior_recruiter:["🥈","سينيور","Senior"],team_leader:["🥇","تيم ليدر","Team Leader"],unit_manager:["🎖️","يونيت مانجر","Unit Manager"]};
var MAP=null,MAPAT=0,LOADING=false,BUSY=false,TTL=180000;
function ar(){return(document.documentElement.lang||"en")==="ar"}
function tx(a,e){return ar()?a:e}
function client(){try{return(typeof sb!=="undefined"&&sb)?sb:null}catch(e){return null}}
function esc2(x){return String(x==null?"":x).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}

/* ---------- data ---------- */
async function loadMap(force){
  var c=client();if(!c||LOADING)return;if(!force&&MAP&&Date.now()-MAPAT<TTL)return;
  LOADING=true;
  try{
    var s=await c.auth.getSession();if(!s||!s.data||!s.data.session){LOADING=false;return}
    var r=await c.rpc("team_tags");
    MAP=(!r.error&&r.data&&typeof r.data==="object")?r.data:{};MAPAT=Date.now();
  }catch(e){MAP=MAP||{};MAPAT=Date.now()}
  LOADING=false;decorate();
}
window.apexTagsRefresh=function(){loadMap(true)};

/* ---------- tag ---------- */
function items(t){
  var o=[],l=LV[t.lv];if(l)o.push(l[0]);
  if(t.bi)o.push(t.bi);
  (t.t||[]).slice(0,1).forEach(function(k){if(TITLES[k])o.push(TITLES[k][0])});
  if(t.s>=3)o.push("🔥"+t.s);
  return o;
}
function tagEl(name,t){
  var it=items(t);if(!it.length)return null;
  var s=document.createElement("span");s.className="apx-tag";s.setAttribute("data-apxn",name);s.setAttribute("role","button");s.tabIndex=0;
  s.title=detail(name,t).replace(/<[^>]+>/g," ").replace(/\s+/g," ");
  s.textContent=" "+it.join(" ");return s;
}
function detail(name,t){
  var L=LV[t.lv],h=[];
  if(L)h.push(L[0]+" "+tx(L[1],L[2]));
  if(t.b){var b=BADGES[t.b]||[t.bi,t.bar,t.ben];h.push((t.pin?"📌 ":"")+(b[0]||"")+" "+tx(b[1]||t.bar,b[2]||t.ben))}
  (t.t||[]).forEach(function(k){if(TITLES[k])h.push(TITLES[k][0]+" "+tx(TITLES[k][1],TITLES[k][2]))});
  if(t.s>=3)h.push("🔥 "+t.s+" "+tx("أيام نشاط","active days"));
  if(t.nb>1)h.push(tx("إجمالي الشارات: ","Total badges: ")+t.nb);
  return name+" — "+h.join(" · ");
}

/* ---------- decorate: add a tag after every text node that is exactly a known name ---------- */
var SKIP={SCRIPT:1,STYLE:1,TEXTAREA:1,INPUT:1,OPTION:1,SELECT:1,NOSCRIPT:1,TITLE:1};
function decorate(root){
  if(!MAP||BUSY)return;BUSY=true;
  try{
    var keys=Object.keys(MAP);if(!keys.length){BUSY=false;return}
    var w=document.createTreeWalker(root||document.body,NodeFilter.SHOW_TEXT,null),n,todo=[];
    while((n=w.nextNode())){
      var p=n.parentNode;if(!p||SKIP[p.nodeName]||(p.closest&&p.closest("[data-notag],.apx-tag,[contenteditable=true]")))continue;
      var v=n.nodeValue;if(!v||v.length>80)continue;
      v=v.replace(/\s+/g," ").trim();if(!v||!MAP.hasOwnProperty(v))continue;
      if(n.nextSibling&&n.nextSibling.className==="apx-tag")continue;
      todo.push([n,v]);
    }
    todo.forEach(function(x){var el=tagEl(x[1],MAP[x[1]]);if(el)x[0].parentNode.insertBefore(el,x[0].nextSibling)});
  }catch(e){}
  BUSY=false;
  try{obs&&obs.takeRecords()}catch(e){}
}
var timer=null,obs=null;
function schedule(){clearTimeout(timer);timer=setTimeout(function(){if(!MAP||Date.now()-MAPAT>TTL)loadMap();else decorate()},160)}

/* ---------- popover ---------- */
function closePop(){var o=document.getElementById("apxPop");if(o)o.remove()}
function openPop(name){
  var t=MAP&&MAP[name];if(!t)return;closePop();
  var d=document.createElement("div");d.id="apxPop";d.setAttribute("data-notag","1");
  var L=LV[t.lv],rows=[];
  if(L)rows.push(["<b>"+L[0]+"</b>",esc2(tx(L[1],L[2]))]);
  if(t.b){var b=BADGES[t.b]||[t.bi,t.bar,t.ben];rows.push(["<b>"+esc2(b[0]||"")+"</b>",esc2(tx(b[1]||t.bar,b[2]||t.ben))+(t.pin?" 📌":"")])}
  (t.t||[]).forEach(function(k){if(TITLES[k])rows.push(["<b>"+TITLES[k][0]+"</b>",esc2(tx(TITLES[k][1],TITLES[k][2]))])});
  if(t.s>=3)rows.push(["<b>🔥</b>",t.s+" "+tx("أيام نشاط متتالية","active days in a row")]);
  d.innerHTML='<div class="apx-pn">'+esc2(name)+'</div>'+rows.map(function(r){return'<div class="apx-pr">'+r[0]+'<span>'+r[1]+'</span></div>'}).join("")+
    (t.nb>1?'<div class="apx-pm">'+tx("إجمالي الشارات: ","Total badges: ")+t.nb+'</div>':'')+'<button type="button" data-apxclose="1">'+tx("تمام","OK")+'</button>';
  document.body.appendChild(d);
}
document.addEventListener("click",function(e){
  var c=e.target.closest&&e.target.closest("[data-apxclose]");if(c){closePop();return}
  var t=e.target.closest&&e.target.closest(".apx-tag");
  if(t){e.preventDefault();e.stopPropagation();openPop(t.getAttribute("data-apxn"));return}
  if(!(e.target.closest&&e.target.closest("#apxPop")))closePop();
},true);
document.addEventListener("keydown",function(e){if(e.key==="Escape")closePop();if((e.key==="Enter"||e.key===" ")&&e.target.classList&&e.target.classList.contains("apx-tag")){e.preventDefault();openPop(e.target.getAttribute("data-apxn"))}});

/* ---------- congratulations (notifications tab of the team app) ---------- */
function cheered(id){try{return!!localStorage.getItem("apxCheer:"+id)}catch(e){return false}}
function cheerBlock(){
  var list=(typeof S!=="undefined"&&S.notifs||[]).filter(function(n){return n.kind==="badge_cheer"&&!cheered(n.id)}).slice(0,5);
  if(!list.length)return"";
  return list.map(function(n){
    return'<div class="card" data-notag="1" style="border-color:var(--acc)"><div class="row"><span class="name" style="flex:1">🎉 '+esc2(n.cand_name||"")+" "+tx("أخد شارة جديدة","earned a new badge")+'</span></div><div class="mute">'+esc2(n.note||"")+'</div>'+
      '<button class="btn sm pri" style="margin-top:8px" data-apxcheer="'+esc2(n.id)+'">🎉 '+tx("مبروك!","Congrats!")+'</button></div>';
  }).join("");
}
document.addEventListener("click",async function(e){
  var b=e.target.closest&&e.target.closest("[data-apxcheer]");if(!b)return;
  var id=b.getAttribute("data-apxcheer"),c=client();if(!c)return;b.disabled=true;
  try{
    var r=await c.rpc("cheer_badge",{p_notif:String(id)});if(r.error)throw r.error;
    if(r.data==="ok"||r.data==="not found"){try{localStorage.setItem("apxCheer:"+id,"1")}catch(x){}
      if(typeof toast==="function")toast(r.data==="ok"?tx("اتبعتت التهنئة 🎉","Congrats sent 🎉"):tx("التهنئة دي اتبعتت قبل كده","Already handled"));
      var card=b.closest(".card");if(card)card.remove()}
    else{if(typeof toast==="function")toast(r.data==="daily limit reached"?tx("وصلت للحد اليومي للتهاني (3).","Daily limit reached (3)."):String(r.data));b.disabled=false}
  }catch(x){if(typeof toast==="function")toast((x&&x.message)||"Error");b.disabled=false}
},true);
function wrapGlobals(){
  if(typeof nTitle==="function"&&!nTitle.__apx){
    var _nt=nTitle;
    nTitle=function(n){
      if(n&&n.kind==="badge_new")return"🏆 "+tx("مبروك! أخدت شارة جديدة","You earned a new badge!");
      if(n&&n.kind==="badge_cheer")return"🎉 "+(n.cand_name||"")+tx(" أخد شارة جديدة"," earned a new badge");
      return _nt.apply(this,arguments);
    };nTitle.__apx=1;
  }
  if(typeof notifHTML==="function"&&!notifHTML.__apx){
    var _nh=notifHTML;
    notifHTML=function(){var h=_nh.apply(this,arguments);try{return cheerBlock()+h}catch(e){return h}};notifHTML.__apx=1;
  }
}

/* ---------- styles + start ---------- */
var st=document.createElement("style");
st.textContent=".apx-tag{display:inline-block;margin-inline-start:6px;padding:1px 7px;border-radius:99px;font-size:.78em;font-weight:600;line-height:1.5;white-space:nowrap;vertical-align:middle;cursor:pointer;background:rgba(217,22,22,.14);border:1px solid rgba(217,22,22,.45);color:inherit}"+
".apx-tag:focus-visible{outline:2px solid #fff}"+
"#apxPop{position:fixed;z-index:90;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));max-width:420px;margin:0 auto;background:#141416;color:#f2f2f3;border:1px solid #d91616;border-radius:14px;padding:14px 16px;box-shadow:0 10px 40px rgba(0,0,0,.6);font-size:15px}"+
"#apxPop .apx-pn{font-weight:800;margin-bottom:8px}#apxPop .apx-pr{display:flex;gap:10px;align-items:center;padding:4px 0}#apxPop .apx-pr b{width:28px;text-align:center;font-size:18px}.apx-pm{color:#a5a5ab;font-size:13px;margin-top:6px}"+
"#apxPop button{margin-top:10px;min-height:40px;width:100%;border-radius:10px;border:1px solid #2a2a2e;background:none;color:inherit;font-size:15px;cursor:pointer}";
document.head.appendChild(st);
wrapGlobals();
try{obs=new MutationObserver(function(){if(!BUSY)schedule()});obs.observe(document.body,{childList:true,subtree:true})}catch(e){}
(function boot(i){var c=client();if(c){loadMap();return}if(i<40)setTimeout(function(){boot(i+1)},250)})(0);
/* names appear after login; when the app re-renders we refresh the cache every few minutes */
setInterval(function(){if(!document.hidden)loadMap()},TTL);
})();
