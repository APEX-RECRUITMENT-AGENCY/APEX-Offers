/* Apex Academy: tab, welcome screen, referral-link gate, certificate card.
   Needs the Supabase functions from academy/academy.sql (academy_overview, academy_lesson,
   academy_submit_quiz, academy_welcome_seen). Loaded AFTER the other team-*.js files.
   It wraps a few existing functions instead of editing them (render, renderList, appView, jlInit, nTitle),
   so the rest of the app stays untouched. All grading happens on the server. */
(function(){
var AC={ov:null,busy:false,err:"",view:"home",lesson:null,ans:[],res:null,sub:false,uid:null,welcome:false,cel:false,wasPassed:null};
window.AC=AC;
function ar(){return lang==="ar"}
function tx(a,e){return ar()?a:e}
function pick(o,k){return ar()?o[k+"_ar"]:o[k+"_en"]}
/* the referral link stays hidden until the core course is finished (exempt people and non-recruiters are never locked) */
function locked(){var m=S.me;return !!(m&&m.role==="recruiter"&&m.training_exempt===false&&!m.academy_passed_at)}
window.acadLocked=locked;

/* ---------- styles (use the existing team.css tokens) ---------- */
var st=document.createElement("style");
st.textContent=[
".ac-hero{display:flex;gap:16px;align-items:center;flex-wrap:wrap}",
".ac-ring{--p:0;width:84px;height:84px;border-radius:50%;background:conic-gradient(var(--acc) calc(var(--p)*1%),var(--tag) 0);display:flex;align-items:center;justify-content:center;flex:none}",
".ac-ring>span{width:64px;height:64px;border-radius:50%;background:var(--card);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:18px}",
".ac-bar{height:8px;border-radius:99px;background:var(--tag);overflow:hidden;margin:8px 0}",
".ac-bar>i{display:block;height:100%;background:linear-gradient(90deg,#a50f0f,#f02a2a);border-radius:99px}",
".ac-lsn{display:flex;gap:10px;align-items:center;width:100%;text-align:start;background:none;border:0;border-top:1px solid var(--line);padding:12px 2px;cursor:pointer;color:var(--ink)}",
".ac-lsn[disabled]{opacity:.45;cursor:not-allowed}",
".ac-lsn .ic{width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:var(--tag);flex:none;font-size:15px}",
".ac-lsn.ok .ic{background:color-mix(in srgb,var(--ok) 22%,transparent);color:var(--ok)}",
".ac-lsn .t{flex:1;min-width:0}",
".ac-body{line-height:1.9;font-size:16px}",
".ac-body p{margin:0 0 12px}",
".ac-li{display:flex;gap:10px;margin:0 0 10px}",
".ac-li b{flex:none;width:26px;height:26px;border-radius:50%;background:var(--acc);color:#fff;display:flex;align-items:center;justify-content:center;font-size:13px}",
".ac-q{border-top:1px solid var(--line);padding:14px 0}",
".ac-opt{display:flex;gap:10px;align-items:flex-start;padding:10px 12px;margin:6px 0;border:1px solid var(--line);border-radius:10px;cursor:pointer}",
".ac-opt input{width:auto;margin-top:4px;flex:none}",
".ac-opt:has(input:checked){border-color:var(--acc);background:color-mix(in srgb,var(--acc) 12%,transparent)}",
".ac-res.good{color:var(--ok)}.ac-res.bad{color:var(--bad)}",
".ac-lock{border:1px dashed var(--acc);border-radius:12px;padding:12px;margin-top:8px}",
".ac-ov{position:fixed;inset:0;z-index:80;display:flex;align-items:center;justify-content:center;padding:16px;overflow:auto;background:radial-gradient(800px 420px at 50% 0,rgba(217,22,22,.35),transparent 65%),rgba(8,8,9,.96);animation:acIn .5s ease both}",
".ac-ov-in{width:min(520px,100%);text-align:center;margin:auto}",
".ac-ov-in img{width:84px;height:84px;border-radius:20px;border:1px solid #8a8f94;box-shadow:0 0 34px rgba(217,22,22,.55);animation:acFloat 4s ease-in-out infinite}",
".ac-ov-in h1{font-size:30px;margin:16px 0 6px}",
".ac-steps{display:grid;gap:10px;margin:20px 0;text-align:start}",
".ac-step{display:flex;gap:12px;align-items:center;background:var(--card);border:1px solid var(--line);border-inline-start:3px solid var(--acc);border-radius:14px;padding:12px 14px;animation:acUp .5s ease both}",
".ac-step:nth-child(2){animation-delay:.12s}.ac-step:nth-child(3){animation-delay:.24s}",
".ac-step b.n{flex:none;width:34px;height:34px;border-radius:50%;background:linear-gradient(180deg,#f02a2a,#a50f0f);color:#fff;display:flex;align-items:center;justify-content:center}",
".ac-big{width:100%;padding:14px;font-size:17px;border-radius:12px}",
".ac-skip{background:none;border:0;color:var(--mute);margin-top:12px;cursor:pointer;padding:8px}",
"@keyframes acIn{from{opacity:0}to{opacity:1}}@keyframes acUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}@keyframes acFloat{50%{transform:translateY(-6px)}}",
"@media(prefers-reduced-motion:reduce){.ac-ov,.ac-step,.ac-ov-in img{animation:none}}"
].join("\n");
document.head.appendChild(st);

/* ---------- data ---------- */
async function load(){
  if(AC.busy||!sb||!S.me)return;
  AC.busy=true;AC.err="";
  try{var r=await sb.rpc("academy_overview");if(r.error)throw r.error;AC.ov=r.data;AC.uid=S.me.id}catch(e){AC.err=(e&&e.message)||"error"}
  AC.busy=false;
  if(S.tab==="acad"&&$("list"))acadRender();
  maybeWelcome();
}
async function reloadMe(){
  try{var p=await sb.from("profiles").select("*").eq("id",S.me.id).maybeSingle();if(p.data)S.me=Object.assign(S.me,p.data)}catch(e){}
}
function core(){return ((AC.ov&&AC.ov.courses)||[]).filter(function(c){return c.is_core})}
function overall(){var t=0,d=0;core().forEach(function(c){t+=c.total;d+=c.done});return{t:t,d:d,p:t?Math.round(d*100/t):0}}
function nextLesson(){
  var cs=(AC.ov&&AC.ov.courses)||[],i,j,l;
  for(i=0;i<cs.length;i++)for(j=0;j<cs[i].lessons.length;j++){l=cs[i].lessons[j];if(!l.passed&&!l.locked)return l}
  return null;
}
function firstName(){return String((S.me&&S.me.full_name)||"").trim().split(/\s+/)[0]||""}

/* ---------- academy tab ---------- */
function bodyHTML(t){
  return String(t||"").split(/\n+/).map(function(l){
    var m=/^(\d+)\.\s+(.*)$/.exec(l);
    return m?'<div class="ac-li"><b>'+m[1]+'</b><span>'+esc(m[2])+'</span></div>':'<p>'+esc(l)+'</p>';
  }).join("");
}
function homeHTML(){
  var o=AC.ov,m=o.me,ov=overall(),nx=nextLesson(),h="";
  h+='<div class="card"><div class="ac-hero"><div class="ac-ring" style="--p:'+ov.p+'"><span>'+ov.p+'%</span></div><div style="flex:1;min-width:200px">'+
     '<div class="name">'+tx("الأكاديمية","Apex Academy")+'</div>'+
     '<div class="mute">'+(m.link_unlocked?tx("خلّصت التدريب الأساسي. لينكك شغال.","Core training done. Your referral link is active."):
        tx("خلّص التدريب الأساسي عشان لينك الإحالة بتاعك يتفعّل.","Finish the core training to activate your referral link."))+'</div>'+
     (nx?'<button class="btn pri" style="margin-top:10px" data-ac="open" data-id="'+esc(nx.id)+'">'+(ov.d?tx("كمّل من حيث وقفت","Continue where you left off"):tx("ابدأ التدريب","Start training"))+'</button>':'')+
     '</div></div>'+(m.inviter?'<div class="mute" style="margin-top:10px">&#129309; '+tx("اللي دعاك: ","Invited by: ")+'<b>'+esc(m.inviter.name)+'</b></div>':'')+'</div>';
  (o.certificates||[]).forEach(function(c){
    var cs=(o.courses||[]).filter(function(x){return x.id===c.course_id})[0];
    h+='<div class="card"><div class="name">&#127941; '+tx("شهادة إتمام","Certificate")+(cs?': '+esc(pick(cs,"title")):"")+'</div>'+
       '<div class="mute">'+fmt(c.issued_at)+' · <span dir="ltr">'+esc(c.code)+'</span></div>'+
       '<button class="btn sm" style="margin-top:8px" data-copy="'+esc(base()+"cert.html?c="+c.code)+'">'+tx("انسخ لينك الشهادة","Copy certificate link")+'</button></div>';
  });
  (o.courses||[]).forEach(function(c){
    var p=c.total?Math.round(c.done*100/c.total):0;
    h+='<div class="card"><div class="row"><span style="font-size:26px">'+esc(c.icon||"")+'</span><div style="flex:1;min-width:0"><div class="name">'+esc(pick(c,"title"))+
       (c.is_core?' <span class="badge">'+tx("أساسي","Core")+'</span>':'')+'</div><div class="mute">'+esc(pick(c,"desc")||"")+'</div></div><span class="mute">'+c.done+'/'+c.total+'</span></div>'+
       '<div class="ac-bar"><i style="width:'+p+'%"></i></div>';
    c.lessons.forEach(function(l){
      h+='<button class="ac-lsn'+(l.passed?" ok":"")+'"'+(l.locked?" disabled":"")+' data-ac="open" data-id="'+esc(l.id)+'"><span class="ic">'+(l.passed?"&#10003;":l.locked?"&#128274;":"&#9654;")+'</span>'+
         '<span class="t">'+esc(pick(l,"title"))+'<div class="mute">'+l.est_minutes+' '+tx("دقايق","min")+(l.best_score?' · '+l.best_score+'/'+l.total:'')+'</div></span></button>';
    });
    h+='</div>';
  });
  return h;
}
function lessonHTML(){
  var L=AC.lesson,res=AC.res,h='<div class="card"><button class="btn sm" data-ac="back">'+(ar()?"&rarr;":"&larr;")+' '+tx("رجوع","Back")+'</button>'+
    '<div class="name" style="margin-top:12px">'+esc(pick(L,"title"))+'</div><div class="mute">'+L.est_minutes+' '+tx("دقايق قراية","min read")+'</div><div class="ac-body" style="margin-top:12px">'+bodyHTML(pick(L,"body"))+'</div></div>';
  h+='<div class="card"><div class="name">'+tx("اختبر نفسك","Quick quiz")+'</div>';
  L.questions.forEach(function(q,i){
    var opts=ar()?q.options_ar:q.options_en,r=res&&res.results[i];
    h+='<div class="ac-q"><div style="font-weight:700">'+(i+1)+'. '+esc(pick(q,"q"))+'</div>';
    opts.forEach(function(o,k){h+='<label class="ac-opt"><input type="radio" name="acq'+i+'" value="'+k+'"'+(AC.ans[i]===k?" checked":"")+(res?" disabled":"")+'><span>'+esc(o)+'</span></label>'});
    if(r)h+='<div class="ac-res '+(r.correct?"good":"bad")+'" style="margin-top:6px"><b>'+(r.correct?"&#10003; "+tx("صح","Correct"):"&#10007; "+tx("غلط","Wrong"))+'</b> '+esc((ar()?r.explain_ar:r.explain_en)||"")+'</div>';
    h+='</div>';
  });
  if(!res)h+='<button class="btn pri" data-ac="submit"'+(AC.sub?" disabled":"")+'>'+tx("سلّم","Submit")+'</button>';
  else{
    h+='<div class="ac-res '+(res.passed?"good":"bad")+'" style="font-weight:800;font-size:18px;margin:10px 0">'+(res.passed?"&#127881; ":"")+res.score+'/'+res.total+' · '+(res.passed?tx("نجحت","Passed"):tx("محتاج تحاول تاني (لازم 2 من 3)","Try again (you need 2 of 3)"))+'</div>';
    if(res.passed){var nx=nextLesson();h+=nx?'<button class="btn pri" data-ac="open" data-id="'+esc(nx.id)+'">'+tx("الدرس اللي بعده","Next lesson")+'</button> ':'';h+='<button class="btn" data-ac="back">'+tx("للأكاديمية","Back to Academy")+'</button>'}
    else h+='<button class="btn pri" data-ac="retry">'+tx("حاول تاني","Try again")+'</button>';
  }
  return h+'</div>';
}
function acadRender(){
  var el=$("list");if(!el)return;
  if(!AC.ov||AC.uid!==S.me.id){
    if(!AC.busy&&!AC.err)load();
    el.innerHTML=AC.err?'<div class="card bad">'+(/function|does not exist|schema cache/i.test(AC.err)?tx("الأكاديمية لسه ما اتفعّلتش على السيرفر.","The Academy is not set up on the server yet."):esc(AC.err))+
      '<div style="margin-top:8px"><button class="btn sm" data-ac="retryload">'+tx("حاول تاني","Retry")+'</button></div></div>':'<div class="card mute">'+tx("بيحمّل...","Loading...")+'</div>';
    return;
  }
  el.innerHTML=AC.view==="lesson"&&AC.lesson?lessonHTML():homeHTML();
}
window.acadRender=acadRender;

/* ---------- welcome + celebration overlays ---------- */
function overlay(id,html){
  var o=document.getElementById(id);if(o)o.remove();
  o=document.createElement("div");o.id=id;o.className="ac-ov";o.setAttribute("role","dialog");o.setAttribute("aria-modal","true");
  o.innerHTML='<div class="ac-ov-in">'+html+'</div>';document.body.appendChild(o);
}
function closeOv(id){var o=document.getElementById(id);if(o)o.remove()}
function maybeWelcome(){
  var m=S.me;if(!AC.ov||!m||AC.welcome)return;
  if(m.training_exempt===false&&m.welcomed_at===null&&AC.ov.me&&!AC.ov.me.welcomed){
    AC.welcome=true;
    var cs=core(),n=0,mins=0;cs.forEach(function(c){c.lessons.forEach(function(l){n++;mins+=l.est_minutes})});
    var inv=AC.ov.me.inviter;
    overlay("acWelcome",
      '<img src="apex-logo-144.png" alt="Apex"><h1>'+tx("أهلًا "+esc(firstName())+" 👋","Welcome, "+esc(firstName())+" 👋")+'</h1>'+
      '<p class="mute" style="font-size:16px">'+(inv?(ar()?'دعاك <b>'+esc(inv.name)+'</b> عشان تنضم لفريق Apex. ':'<b>'+esc(inv.name)+'</b> invited you to join the Apex team. '):'')+tx("خلّينا نبدأ صح.","Let's get you started right.")+'</p>'+
      '<div class="ac-steps">'+
      '<div class="ac-step"><b class="n">1</b><div><b>'+tx("اتعلّم","Learn")+'</b><div class="mute">'+tx(n+" دروس قصيرة، حوالي "+mins+" دقيقة","About "+mins+" minutes, "+n+" short lessons")+'</div></div></div>'+
      '<div class="ac-step"><b class="n">2</b><div><b>'+tx("امتحن","Test yourself")+'</b><div class="mute">'+tx("3 أسئلة بعد كل درس","3 questions after each lesson")+'</div></div></div>'+
      '<div class="ac-step"><b class="n">3</b><div><b>'+tx("خد لينكك","Get your link")+'</b><div class="mute">'+tx("لينك الإحالة بتاعك بيتفعّل بعد ما تخلّص","Your referral link activates when you finish")+'</div></div></div></div>'+
      '<button class="btn pri ac-big" data-ac="wstart">'+tx("ابدأ التدريب","Start training")+'</button>'+
      '<button class="ac-skip" data-ac="wclose">'+tx("بعدين","Later")+'</button>');
  }
}
async function welcomeSeen(){
  closeOv("acWelcome");
  try{await sb.rpc("academy_welcome_seen");S.me.welcomed_at=new Date().toISOString()}catch(e){}
}
function maybeCelebrate(){
  var m=S.me,key="apexAcadCel:"+(m&&m.id);if(!m||!m.academy_passed_at||m.role!=="recruiter"||m.training_exempt!==false)return;
  var seen=false;try{seen=!!localStorage.getItem(key)}catch(e){}
  if(seen||AC.cel)return;
  AC.cel=true;try{localStorage.setItem(key,"1")}catch(e){}
  overlay("acCel",'<div style="font-size:64px">&#127881;</div><h1>'+tx("مبروك "+esc(firstName())+"!","Congratulations, "+esc(firstName())+"!")+'</h1>'+
    '<p class="mute" style="font-size:16px">'+tx("خلّصت الأكاديمية ولينكك اتفعّل. تقدر تبدأ تشارك الأوفرز دلوقتي.","You finished the Academy and your referral link is now active. You can start sharing offers.")+'</p>'+
    '<div style="margin-top:18px;display:grid;gap:10px"><button class="btn pri ac-big" data-ac="celgo">'+tx("شوف لينكك","See my link")+'</button><button class="btn ac-big" data-ac="celcert">'+tx("شهادتي","My certificate")+'</button></div>');
}

/* ---------- clicks ---------- */
document.addEventListener("click",async function(e){
  var b=e.target.closest("[data-ac]");if(!b)return;
  var a=b.dataset.ac;
  if(a==="open"){
    b.disabled=true;
    try{var r=await sb.rpc("academy_lesson",{p_lesson:b.dataset.id});if(r.error)throw r.error;AC.lesson=r.data;AC.ans=[];AC.res=null;AC.view="lesson";S.tab="acad";render();window.scrollTo(0,0)}
    catch(x){toast((x&&x.message)==="locked"?tx("الدرس مقفول، خلّص اللي قبله.","Locked. Finish the previous lesson."):((x&&x.message)||"Error"));b.disabled=false}
    return}
  if(a==="back"){AC.view="home";AC.res=null;render();return}
  if(a==="retry"){AC.res=null;AC.ans=[];render();return}
  if(a==="retryload"){AC.err="";load();acadRender();return}
  if(a==="submit"){
    var n=AC.lesson.questions.length,ans=[],i,v;
    for(i=0;i<n;i++){v=document.querySelector('input[name="acq'+i+'"]:checked');if(!v){toast(tx("جاوب على كل الأسئلة","Answer every question"));return}ans.push(+v.value)}
    AC.ans=ans;AC.sub=true;acadRender();
    try{
      var was=!!S.me.academy_passed_at;
      var r2=await sb.rpc("academy_submit_quiz",{p_lesson:AC.lesson.id,p_answers:ans});if(r2.error)throw r2.error;
      AC.res=r2.data;AC.sub=false;
      AC.busy=false;await load();               /* refresh progress + locks */
      if(r2.data.passed&&r2.data.academy_complete&&!was){await reloadMe();render();maybeCelebrate()}
      else acadRender();
    }catch(x){AC.sub=false;toast((x&&x.message)||"Error");acadRender()}
    return}
  if(a==="wstart"){welcomeSeen();S.tab="acad";AC.view="home";render();return}
  if(a==="wclose"){welcomeSeen();return}
  if(a==="go"){S.tab="acad";AC.view="home";render();return}
  if(a==="celgo"){closeOv("acCel");S.tab="apps";render();return}
  if(a==="celcert"){closeOv("acCel");S.tab="acad";AC.view="home";render();return}
});

/* ---------- hooks into the existing app (wrappers, no edits to other files) ---------- */
var _render=render;
render=function(){
  _render.apply(this,arguments);
  if(S.me&&sb){
    if(AC.uid&&AC.uid!==S.me.id){AC.ov=null;AC.uid=null;AC.welcome=false;AC.cel=false;closeOv("acWelcome");closeOv("acCel")}
    if(!AC.ov&&!AC.busy&&!AC.err&&(S.me.training_exempt===false||S.tab==="acad"))load();
  }else{closeOv("acWelcome");closeOv("acCel")}
};
var _renderList=renderList;
renderList=function(){
  if(S.tab==="acad"){acadRender();return}
  _renderList.apply(this,arguments);
  if(S.tab==="home"&&locked()){
    var el=$("list"),ov=overall(),p=AC.ov?ov.p:0;
    if(el)el.insertAdjacentHTML("afterbegin",'<div class="card"><div class="name">&#128218; '+tx("كمّل الأكاديمية","Finish the Academy")+'</div><div class="mute">'+tx("لينك الإحالة بتاعك هيتفعّل بعد التدريب الأساسي.","Your referral link activates after the core training.")+'</div>'+
      '<div class="ac-bar"><i style="width:'+p+'%"></i></div><button class="btn pri sm" data-ac="go">'+tx("افتح الأكاديمية","Open the Academy")+'</button></div>');
  }
};
var _appView=appView;
appView=function(){
  var h=_appView.apply(this,arguments);
  if(locked()){
    h=h.replace(/<p class="mute" style="margin:8px 0 2px">[\s\S]*?data-act="copylink">[^<]*<\/button>/,
      '<div class="ac-lock"><div style="font-weight:700">&#128274; '+tx("لينك الإحالة مقفول","Referral link locked")+'</div><div class="mute">'+tx("خلّص الأكاديمية الأول عشان لينكك يتفعّل.","Finish the Academy first to activate your link.")+
      '</div><button class="btn pri sm" style="margin-top:8px" data-ac="go">'+tx("افتح الأكاديمية","Open the Academy")+'</button></div>');
  }
  h=h.replace(/(<button class="tab(?: on)?" data-tab="apps">)/,'<button class="tab'+(S.tab==="acad"?" on":"")+'" data-tab="acad">&#128218; '+tx("الأكاديمية","Academy")+'</button>$1');
  return h;
};
if(typeof jlInit==="function"){
  var _jl=jlInit;
  jlInit=function(){
    if(locked()){var el=$("list");if(el)el.innerHTML='<div class="card"><div class="ac-lock"><div style="font-weight:700">&#128274; '+tx("لينكات الوظايف مقفولة لحد ما تخلّص الأكاديمية","Job links unlock after the Academy")+
      '</div><button class="btn pri sm" style="margin-top:8px" data-ac="go">'+tx("افتح الأكاديمية","Open the Academy")+'</button></div></div>';return}
    return _jl.apply(this,arguments);
  };
}
if(typeof nTitle==="function"){
  var _nt=nTitle;
  nTitle=function(n){
    if(n&&n.kind==="academy_done")return"🎓 "+(n.cand_name||"")+tx(" خلّص الأكاديمية"," finished the Academy");
    if(n&&n.kind==="academy_pass")return"🎉 "+tx("مبروك! خلّصت الأكاديمية","Congratulations! You finished the Academy");
    return _nt.apply(this,arguments);
  };
}
/* if a session is already open when this file loads, repaint once */
if(S.me)render();
})();
