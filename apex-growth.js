/* Apex Growth: "My month" (this month vs last month + activity streak), the team feed (hires, reached targets, streaks, owner cheers)
   and the Thursday weekly summary notification. Needs growth.sql. Adds elements only; silent if the SQL is missing. */
(function(){
if(window.__apexGrowth)return;window.__apexGrowth=1;
var ME=null,M=null,FEED=[],TEAM=[],OPEN=false,TAB="me",LAST=0,BUSY=false,MSG="";
function ar(){try{if(typeof lang!=="undefined")return lang==="ar"}catch(e){}try{return(localStorage.getItem("apexLang")||document.documentElement.lang)==="ar"}catch(e){return false}}
function tx(a,e){return ar()?a:e}
function cl(){try{return(typeof sb!=="undefined"&&sb)?sb:null}catch(e){return null}}
function esc(x){return String(x==null?"":x).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function boss(){return !!ME&&(ME.role==="owner"||ME.role==="admin")}
var st=document.createElement("style");st.textContent=
"#apxGr{position:fixed;z-index:880;bottom:calc(68px + env(safe-area-inset-bottom,0px));inset-inline-end:max(12px,env(safe-area-inset-right,0px));min-height:44px;padding:8px 14px;border-radius:24px;border:1px solid #8a6a1c;background:#241c0c;color:#ffd98a;font:700 14px system-ui,sans-serif;display:none;cursor:pointer;box-shadow:0 4px 14px #0008}"+
"#apxGrS{position:fixed;inset:0;z-index:1000;background:#000a;display:none;align-items:flex-end;justify-content:center}#apxGrS.on{display:flex}"+
"#apxGrS .sh{width:100%;max-width:560px;max-height:90vh;overflow:auto;background:#101012;color:#eee;border-radius:18px 18px 0 0;padding:16px 16px calc(18px + env(safe-area-inset-bottom,0px));font:15px system-ui,sans-serif}"+
"#apxGrS .c{background:#17171a;border:1px solid #2b2d31;border-left:3px solid #d91616;border-radius:12px;padding:12px;margin-bottom:10px}"+
"#apxGrS .g{display:grid;grid-template-columns:1fr auto auto;gap:6px 12px;align-items:center}"+
"#apxGrS .mu{color:#9a9ea3;font-size:13px}#apxGrS .up{color:#6fd08c}#apxGrS .dn{color:#ff8a80}"+
"#apxGrS .tb{display:flex;gap:6px;margin-bottom:10px}#apxGrS .tb button{flex:1}"+
"#apxGrS .fl{padding:10px 0;border-bottom:1px solid #26262a}#apxGrS .fl:last-child{border:0}"+
"#apxGrS button{min-height:44px;border-radius:10px;border:1px solid #333;background:#1a1a1d;color:#ddd;font:600 14px system-ui,sans-serif;padding:6px 12px;cursor:pointer}#apxGrS button.a{background:#d91616;border-color:#ff4a4a;color:#fff}"+
"#apxGrS input,#apxGrS select{width:100%;min-height:44px;background:#0a0a0b;color:#eee;border:1px solid #3a2a2c;border-radius:10px;padding:8px 10px;font:inherit;margin:4px 0 8px}";
document.head.appendChild(st);
var B=document.createElement("button");B.id="apxGr";B.type="button";document.body.appendChild(B);
var S=document.createElement("div");S.id="apxGrS";document.body.appendChild(S);

async function loadMe(){var c=cl();if(!c)return false;
  try{var s=await c.auth.getSession();var u=s&&s.data&&s.data.session&&s.data.session.user;if(!u){ME=null;M=null;paint();return false}
    var r=await c.from("profiles").select("role").eq("id",u.id).maybeSingle();ME=r&&r.data||{role:""};return true}catch(e){return false}}
async function load(force){var c=cl();if(!c||BUSY)return;if(!force&&Date.now()-LAST<60000)return;BUSY=true;
  try{if(!ME&&!(await loadMe())){BUSY=false;return}
    var r=await c.rpc("my_month");LAST=Date.now();M=(!r.error&&r.data&&r.data.this)?r.data:null;
    var f=await c.rpc("feed_recent");FEED=(!f.error&&Array.isArray(f.data))?f.data:[]}catch(e){M=null}
  BUSY=false;paint()}
function paint(){if(!M){B.style.display="none";return}
  B.style.display="block";B.textContent="📈 "+tx("شهري","My month")+(M.streak>0?" · 🔥"+M.streak:"");if(OPEN)draw()}
function delta(a,b){var d=a-b;if(!b&&!a)return'<span class="mu">–</span>';if(d>0)return'<span class="up">▲ '+d+'</span>';if(d<0)return'<span class="dn">▼ '+(-d)+'</span>';return'<span class="mu">=</span>'}
function ago(t){var d=new Date(t),n=new Date(),a=Math.floor((n-d)/864e5);if(a<=0)return tx("النهارده","Today");if(a===1)return tx("امبارح","Yesterday");return d.toISOString().slice(0,10)}
function line(f){var n=esc(f.name||"");
  if(f.kind==="hire")return"🎉 "+n+tx(" عمل تعيين"," got a hire")+(f.title?" · "+esc(f.title):"");
  if(f.kind==="target")return"🎯 "+n+tx(" حقق تارجت النهارده"," reached today's target");
  if(f.kind==="streak")return"🔥 "+n+": "+esc(f.title)+tx(" يوم نشاط متتالي"," day streak");
  if(f.kind==="cheer")return"👏 "+n+(f.note?": "+esc(f.note):"");return esc(f.kind||"")}
function draw(){
  var tabs='<div class="tb"><button data-t="me" class="'+(TAB==="me"?"a":"")+'">'+tx("شهري","My month")+'</button><button data-t="feed" class="'+(TAB==="feed"?"a":"")+'">'+tx("الفريق","Team")+'</button>'+(boss()?'<button data-t="cheer" class="'+(TAB==="cheer"?"a":"")+'">👏 '+tx("تشجيع","Cheer")+'</button>':"")+'</div>';
  var h='<div class="sh">'+tabs;
  if(TAB==="me"&&M){var T=M.this,L=M.last;
    h+='<div class="c"><div style="font-weight:700;margin-bottom:8px">'+tx("الشهر ده مقابل اللي فات","This month vs last month")+'</div><div class="g">'+
      [["📥",tx("تقديمات","Applications"),"apps"],["🎤",tx("إنترفيو","Interviews"),"interviews"],["✅",tx("اكسبتد","Accepted"),"accepted"],["🏆",tx("تعيين","Hired"),"hired"]].map(function(r){
        return'<span>'+r[0]+" "+r[1]+'</span><b>'+T[r[2]]+'</b>'+delta(T[r[2]],L[r[2]])}).join("")+'</div><div class="mu" style="margin-top:6px">'+tx("الشهر اللي فات: ","Last month: ")+L.apps+" / "+L.interviews+" / "+L.accepted+" / "+L.hired+'</div></div>'+
      '<div class="c"><div style="font-weight:700">🔥 '+tx("أيام النشاط المتتالية","Activity streak")+'</div><div style="font-size:26px;font-weight:800;margin:4px 0">'+M.streak+' <span class="mu" style="font-size:14px;font-weight:400">'+tx("يوم","days")+'</span></div><div class="mu">'+tx("أطول سلسلة: ","Best streak: ")+M.best+tx(" يوم · أيام نشاط الشهر ده: "," days · active days this month: ")+M.active_days+'/'+M.day+'</div><div class="mu" style="margin-top:6px">'+tx("اليوم بيتحسب لو جالك تقديم فيه.","A day counts when you received an application.")+'</div></div>'}
  else if(TAB==="feed"){h+=FEED.length?FEED.map(function(f){return'<div class="fl">'+line(f)+' <span class="mu">· '+ago(f.at)+'</span></div>'}).join(""):'<div class="mu">'+tx("لسه مفيش أخبار.","Nothing yet.")+'</div>'}
  else if(TAB==="cheer"&&boss()){h+='<div class="mu">'+tx("اختار حد واكتب له كلمة تشجيع. هتظهر للفريق وتوصله إشعار.","Pick someone and write a short cheer. The team sees it and he gets a notification.")+'</div><select id="apxGrU">'+TEAM.map(function(p){return'<option value="'+esc(p.id)+'">'+esc(p.full_name||"")+'</option>'}).join("")+'</select><input id="apxGrN" maxlength="200" placeholder="'+esc(tx("مثلًا: شغل جامد الأسبوع ده!","e.g. Great work this week!"))+'"><button class="a" data-send="1" style="width:100%">'+tx("ابعت","Send")+'</button>'+(MSG?'<div class="mu" style="margin-top:8px">'+esc(MSG)+'</div>':"")}
  S.innerHTML=h+'<button data-x="1" style="width:100%;margin-top:10px">'+tx("إغلاق","Close")+'</button></div>'}
B.addEventListener("click",async function(){OPEN=true;TAB="me";MSG="";S.classList.add("on");LAST=0;await load(true);draw()});
S.addEventListener("click",async function(e){
  if(e.target===S||e.target.closest("[data-x]")){OPEN=false;S.classList.remove("on");return}
  var t=e.target.closest("[data-t]");if(t){TAB=t.getAttribute("data-t");MSG="";
    if(TAB==="cheer"&&!TEAM.length){var c0=cl();var r0=await c0.from("profiles").select("id,full_name,active").order("full_name");TEAM=((r0&&r0.data)||[]).filter(function(p){return p.active!==false})}
    draw();return}
  var s=e.target.closest("[data-send]");if(s){var c=cl(),u=document.getElementById("apxGrU"),n=document.getElementById("apxGrN");if(!c||!u||!n||!n.value.trim())return;
    s.disabled=true;try{var r=await c.rpc("feed_cheer",{p_user:u.value,p_note:n.value});MSG=(r.error||r.data!=="ok")?tx("ما اتبعتش","Not sent"):tx("اتبعتت ✅","Sent ✅");if(!r.error&&r.data==="ok"){n.value="";LAST=0;await load(true)}}catch(x){MSG=tx("ما اتبعتش","Not sent")}draw()}});
function wrap(){if(typeof nTitle==="function"&&!nTitle.__apxg){var _n=nTitle;
  nTitle=function(n){
    if(n&&n.kind==="weekly_me")return"📈 "+tx("ملخص أسبوعك: ","Your week: ")+(n.note||"");
    if(n&&n.kind==="cheer")return"👏 "+tx("تشجيع من الإدارة: ","Cheer from management: ")+(n.note||"");
    return _n.apply(this,arguments)};nTitle.__apxg=1}}
setInterval(wrap,2000);wrap();
(function wait(i){if(cl()){load(true);try{cl().auth.onAuthStateChange(function(){ME=null;LAST=0;setTimeout(function(){load(true)},500)})}catch(e){}setInterval(function(){if(!document.hidden)load(false)},90000);return}if(i<40)setTimeout(function(){wait(i+1)},250)})(0);
})();
