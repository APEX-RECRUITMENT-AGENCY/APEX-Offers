/* Status lock (screen side). The real lock is in the database (status_lock.sql); this only makes the screen honest:
   - people who may not change status see the status list disabled with a short note
   - the owner gets a small "🔒 Status permission" button to switch the permission on/off per person.
   Adds elements only. Load after the other scripts. */
(function(){
if(window.__apexLock)return;window.__apexLock=1;
var ME=null,OPEN=false,TEAM=[];
function ar(){try{if(typeof lang!=="undefined")return lang==="ar"}catch(e){}try{return(localStorage.getItem("apexLang")||document.documentElement.lang)==="ar"}catch(e){return false}}
function tx(a,e){return ar()?a:e}
function cl(){try{return(typeof sb!=="undefined"&&sb)?sb:null}catch(e){return null}}
function esc(x){return String(x==null?"":x).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
var RL={owner:["أونر","Owner"],admin:["أدمن","Admin"],unit_manager:["مدير وحدة","Unit manager"],team_leader:["تيم ليدر","Team leader"],recruiter:["ريكروتر","Recruiter"],senior_recruiter:["سينيور","Senior"]};
function allowed(){return !!ME&&(ME.role==="owner"||ME.role==="admin"||ME.can_review===true||ME.can_status===true)}
var st=document.createElement("style");st.textContent=".apxLk{color:#9a9ea3;font-size:13px;margin-top:4px}"+
"#apxLkB{position:fixed;z-index:880;bottom:calc(14px + env(safe-area-inset-bottom,0px));inset-inline-end:max(12px,env(safe-area-inset-right,0px));min-height:44px;padding:8px 14px;border-radius:24px;border:1px solid #5a1c1f;background:#1a1112;color:#f0d6d6;font:700 14px system-ui,sans-serif;display:none;cursor:pointer;box-shadow:0 4px 16px #0008}"+
"#apxLkS{position:fixed;inset:0;z-index:1000;background:#000a;display:none;align-items:flex-end;justify-content:center}#apxLkS.on{display:flex}"+
"#apxLkS .sh{width:100%;max-width:520px;max-height:88vh;overflow:auto;background:#101012;color:#eee;border-radius:18px 18px 0 0;padding:16px 16px calc(18px + env(safe-area-inset-bottom,0px));font:15px system-ui,sans-serif}"+
"#apxLkS .r{display:flex;align-items:center;gap:10px;padding:10px;border-radius:10px;margin-bottom:6px;background:#17171a;border:1px solid #2b2d31}#apxLkS .r span.n{flex:1;min-width:0}"+
"#apxLkS button{min-height:44px;border-radius:10px;border:1px solid #333;background:#1a1a1d;color:#ddd;font:600 14px system-ui,sans-serif;padding:6px 14px;cursor:pointer}#apxLkS button.on{background:#12301f;border-color:#2f8a50;color:#6fd08c}#apxLkS .x{width:100%;margin-top:8px}";
document.head.appendChild(st);
var B=document.createElement("button");B.id="apxLkB";B.type="button";document.body.appendChild(B);
var S2=document.createElement("div");S2.id="apxLkS";document.body.appendChild(S2);

async function loadMe(){var c=cl();if(!c)return;
  try{var s=await c.auth.getSession();var u=s&&s.data&&s.data.session&&s.data.session.user;if(!u){ME=null;B.style.display="none";return}
    var r=await c.from("profiles").select("role,can_review,can_status").eq("id",u.id).maybeSingle();ME=r&&r.data||null}catch(e){ME=null}
  B.textContent="🔒 "+tx("صلاحية تغيير الحالة","Status permission");B.style.display=(ME&&ME.role==="owner")?"block":"none";apply()}
function apply(){
  if(!ME||allowed())return;
  document.querySelectorAll("select[data-st]").forEach(function(s){
    if(s.disabled)return;s.disabled=true;
    var n=document.createElement("div");n.className="apxLk";n.textContent="🔒 "+tx("تغيير الحالة من الأونر أو الأدمن بس","Only the owner or admin can change the status");
    s.parentNode.insertBefore(n,s.nextSibling)})}
new MutationObserver(function(){if(ME)apply()}).observe(document.documentElement,{childList:true,subtree:true});

async function draw(){
  var h='<div class="sh"><h3 style="margin:0 0 6px">🔒 '+tx("مين يقدر يغيّر حالة المرشح؟","Who can change a candidate's status?")+'</h3><div style="color:#9a9ea3;font-size:13px;margin-bottom:10px">'+tx("الأونر والأدمن دايمًا يقدروا. شغّل الزرار لأي حد تاني عايز تدّيه الصلاحية.","Owner and admin always can. Switch on anyone else you want to allow.")+'</div>';
  TEAM.forEach(function(p){var fixed=p.role==="owner"||p.role==="admin"||p.can_review===true;
    h+='<div class="r"><span class="n">'+esc(p.full_name||"")+' <span style="color:#9a9ea3;font-size:13px">'+esc(RL[p.role]?tx(RL[p.role][0],RL[p.role][1]):p.role)+'</span></span>'+
      (fixed?'<span style="color:#9a9ea3;font-size:13px">'+tx(p.can_review===true&&p.role!=="owner"&&p.role!=="admin"?"مراجع":"دايمًا","Always")+'</span>':'<button data-lk="'+esc(p.id)+'" class="'+(p.can_status?"on":"")+'">'+(p.can_status?tx("مسموح ✅","Allowed ✅"):tx("ممنوع","Blocked"))+'</button>')+'</div>'});
  S2.innerHTML=h+'<button class="x" data-lkc="1">'+tx("إغلاق","Close")+'</button></div>'}
B.addEventListener("click",async function(){var c=cl();if(!c)return;OPEN=true;S2.classList.add("on");S2.innerHTML='<div class="sh">…</div>';
  var r=await c.from("profiles").select("id,full_name,role,can_review,can_status,active").order("full_name");
  TEAM=((r&&r.data)||[]).filter(function(p){return p.active!==false});draw()});
S2.addEventListener("click",async function(e){
  if(e.target===S2||e.target.closest("[data-lkc]")){S2.classList.remove("on");return}
  var b=e.target.closest("[data-lk]");if(!b)return;var c=cl(),id=b.getAttribute("data-lk"),p=TEAM.filter(function(x){return x.id===id})[0];if(!c||!p)return;
  b.disabled=true;var r=await c.from("profiles").update({can_status:!p.can_status}).eq("id",id).select("id,can_status");
  if(r.error||!r.data||!r.data.length){b.disabled=false;b.textContent=tx("ما اتحفظش","Not saved");return}
  p.can_status=r.data[0].can_status;draw()});
(function wait(i){if(cl()){loadMe();try{cl().auth.onAuthStateChange(function(){setTimeout(loadMe,400)})}catch(e){}return}if(i<40)setTimeout(function(){wait(i+1)},250)})(0);
})();
