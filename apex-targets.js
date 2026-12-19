/* Daily targets + rewards. Everyone sees today's target, the reward (EGP) and everybody's progress.
   Owner/admin: create targets, see winners, mark rewards as paid. Needs targets.sql. Adds elements only; silent if the SQL is missing. */
(function(){
if(window.__apexTargets)return;window.__apexTargets=1;
var ME=null,D=null,BOARD=null,OPEN=false,TAB="today",LAST=0,BUSY=false,MSG="";
function ar(){try{if(typeof lang!=="undefined")return lang==="ar"}catch(e){}try{return(localStorage.getItem("apexLang")||document.documentElement.lang)==="ar"}catch(e){return false}}
function tx(a,e){return ar()?a:e}
function cl(){try{return(typeof sb!=="undefined"&&sb)?sb:null}catch(e){return null}}
function esc(x){return String(x==null?"":x).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function boss(){return !!ME&&(ME.role==="owner"||ME.role==="admin")}
var st=document.createElement("style");st.textContent=
"#apxTg{position:fixed;z-index:890;bottom:calc(68px + env(safe-area-inset-bottom,0px));inset-inline-start:max(12px,env(safe-area-inset-left,0px));min-height:44px;padding:8px 14px;border-radius:24px;border:1px solid #2f8a50;background:#0f1f16;color:#9fe3b8;font:700 14px system-ui,sans-serif;display:none;cursor:pointer;box-shadow:0 4px 16px #0008}#apxTg.on{display:block}"+
"#apxTgS{position:fixed;inset:0;z-index:1000;background:#000a;display:none;align-items:flex-end;justify-content:center}#apxTgS.on{display:flex}"+
"#apxTgS .sh{width:100%;max-width:560px;max-height:90vh;overflow:auto;background:#101012;color:#eee;border-radius:18px 18px 0 0;padding:16px 16px calc(18px + env(safe-area-inset-bottom,0px));font:15px system-ui,sans-serif}"+
"#apxTgS .c{background:#17171a;border:1px solid #2b2d31;border-left:3px solid #d91616;border-radius:12px;padding:12px;margin-bottom:10px}"+
"#apxTgS .bar{height:12px;background:#26262a;border-radius:7px;overflow:hidden;margin:8px 0}#apxTgS .bar i{display:block;height:100%;background:linear-gradient(90deg,#a50f0f,#ff2a2a)}#apxTgS .bar i.ok{background:linear-gradient(90deg,#1f7a42,#3ecf8e)}"+
"#apxTgS .mu{color:#9a9ea3;font-size:13px}#apxTgS .row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}#apxTgS .sp{flex:1;min-width:0}"+
"#apxTgS .tb{display:flex;gap:6px;margin-bottom:10px}#apxTgS .tb button{flex:1}"+
"#apxTgS button{min-height:44px;border-radius:10px;border:1px solid #333;background:#1a1a1d;color:#ddd;font:600 14px system-ui,sans-serif;padding:6px 12px;cursor:pointer}#apxTgS button.a{background:#d91616;border-color:#ff4a4a;color:#fff}#apxTgS button.g{background:#12301f;border-color:#2f8a50;color:#6fd08c}"+
"#apxTgS input{width:100%;min-height:44px;background:#0a0a0b;color:#eee;border:1px solid #3a2a2c;border-radius:10px;padding:8px 10px;font:inherit;margin:4px 0 8px}#apxTgS label.k{display:flex;gap:8px;align-items:center;min-height:44px}#apxTgS label.k input{width:auto;min-height:0;margin:0}";
document.head.appendChild(st);
var B=document.createElement("button");B.id="apxTg";B.type="button";document.body.appendChild(B);
var S=document.createElement("div");S.id="apxTgS";document.body.appendChild(S);

async function loadMe(){var c=cl();if(!c)return false;
  try{var s=await c.auth.getSession();var u=s&&s.data&&s.data.session&&s.data.session.user;if(!u){ME=null;D=null;paint();return false}
    var r=await c.from("profiles").select("role").eq("id",u.id).maybeSingle();ME=r&&r.data||{role:""};return true}catch(e){return false}}
async function load(force){var c=cl();if(!c||BUSY)return;if(!force&&Date.now()-LAST<45000)return;BUSY=true;
  try{if(!ME&&!(await loadMe())){BUSY=false;return}
    var r=await c.rpc("targets_today");LAST=Date.now();D=(!r.error&&r.data&&r.data.targets)?r.data:null;
    if(boss()&&OPEN){var b=await c.rpc("target_board");BOARD=(!b.error&&b.data&&b.data.targets)?b.data:null}
  }catch(e){D=null}
  BUSY=false;paint();draw()}
function paint(){
  if(!D&&!boss()){B.classList.remove("on");return}
  var ts=D?D.targets:[];
  if(!ts.length){B.textContent=boss()?"🎯 "+tx("التارجت","Targets"):"";B.classList.toggle("on",boss());return}
  var t=ts[0],more=ts.length>1?" +"+(ts.length-1):"";
  B.textContent="🎯 "+t.mine+"/"+t.goal+(t.company?" "+t.company:"")+" · "+t.reward+" "+tx("ج","EGP")+more;B.classList.add("on")}

function today(){var h="";
  if(!D||!D.targets.length)return'<div class="c"><div class="mu">'+tx("مفيش تارجت النهارده.","No target today.")+'</div></div>';
  D.targets.forEach(function(t){var done=t.mine>=t.goal,pc=Math.min(100,Math.round(t.mine/t.goal*100));
    h+='<div class="c"><div class="row"><b class="sp">'+esc(t.title)+'</b><span style="color:#ffd24d;font-weight:800">'+t.reward+" "+tx("جنيه","EGP")+'</span></div>'+
      '<div class="mu">'+tx("الهدف: ","Goal: ")+t.goal+" "+tx("مقبول","accepted")+(t.company?" · "+esc(t.company):"")+(t.repeat?" · "+tx("كل يوم","every day"):"")+'</div>'+
      '<div class="bar"><i class="'+(done?"ok":"")+'" style="width:'+pc+'%"></i></div>'+
      '<div>'+(done?"🎉 "+tx("حققت التارجت!","Target reached!"):tx("إنت عملت ","You have ")+t.mine+" / "+t.goal)+'</div>';
    if(t.people&&t.people.length){h+='<div class="mu" style="margin-top:8px">'+tx("تقدّم الفريق النهارده","Team progress today")+'</div>';
      t.people.forEach(function(p){var ok=p.count>=t.goal;h+='<div class="row" style="padding:3px 0"><span class="sp">'+(ok?"🏆 ":"")+esc(p.name)+(p.me?" ("+tx("إنت","you")+")":"")+'</span><b style="color:'+(ok?"#6fd08c":"#eee")+'">'+p.count+"/"+t.goal+'</b></div>'})}
    h+='</div>'});
  if(D.wins&&D.wins.length){h+='<div class="c"><b>'+tx("مكافآتي (آخر ٣٠ يوم)","My rewards (last 30 days)")+'</b>';
    D.wins.forEach(function(w){h+='<div class="row" style="padding:4px 0"><span class="sp">'+esc(w.day)+" · "+esc(w.title)+'</span><b>'+w.reward+'</b><span class="mu">'+(w.status==="paid"?tx("اتدفعت ✅","Paid ✅"):tx("مستنية الدفع","Pending"))+'</span></div>'});h+='</div>'}
  return h}

function manage(){var h="";if(!BOARD)return'<div class="c mu">…</div>';
  h+='<div class="c"><b>'+tx("تارجت جديد","New target")+'</b>'+
   '<input id="tgT" placeholder="'+tx("العنوان (مثلًا: تارجت TTC)","Title (e.g. TTC target)")+'" maxlength="80">'+
   '<input id="tgC" placeholder="'+tx("الشركة (اختياري، مثلًا TTC)","Company (optional, e.g. TTC)")+'" maxlength="60">'+
   '<div class="row"><div class="sp"><div class="mu">'+tx("عدد المقبولين","Accepted needed")+'</div><input id="tgG" type="number" min="1" max="500" inputmode="numeric" value="5"></div>'+
   '<div class="sp"><div class="mu">'+tx("المكافأة (جنيه)","Reward (EGP)")+'</div><input id="tgR" type="number" min="0" max="100000" inputmode="numeric" value="200"></div></div>'+
   '<label class="k"><input id="tgD" type="checkbox"> '+tx("يتكرر كل يوم","Repeat every day")+'</label>'+
   '<button class="a" data-tg="save" style="width:100%">'+tx("حفظ التارجت","Save target")+'</button>'+(MSG?'<div class="mu" style="margin-top:6px">'+esc(MSG)+'</div>':"")+'</div>';
  h+='<div class="c"><b>'+tx("التارجتات","Targets")+'</b>';
  if(!BOARD.targets.length)h+='<div class="mu">'+tx("لسه مفيش.","None yet.")+'</div>';
  BOARD.targets.forEach(function(t){h+='<div class="row" style="padding:6px 0;border-top:1px solid #2b2d31"><div class="sp"><b>'+esc(t.title)+'</b><div class="mu">'+t.goal+" · "+t.reward+" "+tx("جنيه","EGP")+(t.company?" · "+esc(t.company):"")+(t.repeat?" · "+tx("كل يوم","daily"):"")+(t.today?"":" · "+tx("مش شغّال النهارده","not today"))+'</div></div>'+
    '<button data-tg="'+(t.active?"stop":"start")+'" data-id="'+t.id+'">'+(t.active?tx("وقّف","Stop"):tx("شغّل","Start"))+'</button><button data-tg="del" data-id="'+t.id+'">🗑</button></div>'});
  h+='</div><div class="c"><b>'+tx("مكافآت مستنية الدفع","Rewards waiting to be paid")+'</b>';
  if(!BOARD.pending.length)h+='<div class="mu">'+tx("مفيش.","None.")+'</div>';
  BOARD.pending.forEach(function(w){h+='<div class="row" style="padding:6px 0;border-top:1px solid #2b2d31"><div class="sp"><b>'+esc(w.name)+'</b><div class="mu">'+esc(w.day)+" · "+esc(w.title)+'</div></div><b>'+w.reward+'</b><button class="g" data-tg="pay" data-id="'+w.id+'">'+tx("اتدفعت","Paid")+'</button><button data-tg="rm" data-id="'+w.id+'">🗑</button></div>'});
  h+='<div class="mu" style="margin-top:8px">'+tx("اتدفع آخر ٣٠ يوم: ","Paid in the last 30 days: ")+BOARD.paid_30d+" "+tx("جنيه","EGP")+'</div></div>';
  return h}
function draw(){if(!OPEN)return;
  var h='<div class="sh"><h3 style="margin:0 0 10px">🎯 '+tx("تارجت اليوم","Today's target")+'</h3>';
  if(boss())h+='<div class="tb"><button data-tg="tab" data-t="today" class="'+(TAB==="today"?"a":"")+'">'+tx("النهارده","Today")+'</button><button data-tg="tab" data-t="manage" class="'+(TAB==="manage"?"a":"")+'">'+tx("إدارة","Manage")+'</button></div>';
  S.innerHTML=h+((boss()&&TAB==="manage")?manage():today())+'<button data-tg="close" style="width:100%">'+tx("إغلاق","Close")+'</button></div>'}
B.addEventListener("click",function(){OPEN=true;S.classList.add("on");draw();load(true)});
S.addEventListener("click",async function(e){
  if(e.target===S){OPEN=false;S.classList.remove("on");return}
  var b=e.target.closest("[data-tg]");if(!b)return;var a=b.getAttribute("data-tg"),c=cl(),id=b.getAttribute("data-id");
  if(a==="close"){OPEN=false;S.classList.remove("on");return}
  if(a==="tab"){TAB=b.getAttribute("data-t");draw();if(TAB==="manage")load(true);return}
  if(!c||!boss())return;b.disabled=true;var r;MSG="";
  try{
    if(a==="save"){var v=function(i){return document.getElementById(i)};var g=parseInt(v("tgG").value,10),rw=parseInt(v("tgR").value,10);
      if(!(g>=1)||!(rw>=0)){MSG=tx("اكتب عدد وجائزة صح","Enter a valid number and reward");b.disabled=false;draw();return}
      r=await c.rpc("target_save",{p:{title:v("tgT").value||tx("تارجت اليوم","Daily target"),company:v("tgC").value,goal:g,reward_egp:rw,repeat_daily:v("tgD").checked}});
      if(r.error)throw r.error;MSG=tx("اتحفظ ✅ وظاهر للكل","Saved ✅ visible to everyone")}
    else if(a==="stop"||a==="start"){r=await c.rpc("target_save",{p:{id:id,active:a==="start"}});if(r.error)throw r.error}
    else if(a==="del"){r=await c.rpc("target_delete",{p_id:id});if(r.error)throw r.error}
    else if(a==="pay"){r=await c.rpc("target_pay",{p_win:id,p_paid:true});if(r.error)throw r.error}
    else if(a==="rm"){r=await c.rpc("target_win_remove",{p_win:id});if(r.error)throw r.error}
  }catch(x){MSG=String((x&&x.message)||"Error").slice(0,160)}
  LAST=0;await load(true);draw()});

function wrap(){if(typeof nTitle==="function"&&!nTitle.__apxt){var _n=nTitle;
  nTitle=function(n){
    if(n&&n.kind==="target_hit")return"🎯🎉 "+tx("حققت التارجت! ","Target reached! ")+(n.note||"");
    if(n&&n.kind==="target_hit_boss")return"🎯 "+(n.cand_name||"")+tx(" حقق التارجت: "," reached the target: ")+(n.note||"");
    return _n.apply(this,arguments)};nTitle.__apxt=1}}
setInterval(wrap,2000);wrap();
(function wait(i){if(cl()){load(true);try{cl().auth.onAuthStateChange(function(){ME=null;LAST=0;setTimeout(function(){load(true)},500)})}catch(e){}setInterval(function(){if(!document.hidden)load(false)},60000);return}if(i<40)setTimeout(function(){wait(i+1)},250)})(0);
})();
