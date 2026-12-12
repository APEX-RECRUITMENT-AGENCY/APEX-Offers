var HM={fu:[],goal:null,day:null,q:0,ta:0,t:0,busy:false};
function hmToday(){var d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
async function homeLoad(){
  if(HM.busy)return;HM.busy=true;
  var td=hmToday(),mo=td.slice(0,7)+"-01",jobs=[];
  jobs.push(sb.rpc("followups").then(function(r){HM.fu=r.error?[]:(r.data||[])}));
  jobs.push(sb.rpc("goals_report",{p_month:mo}).then(function(r){var l=r.error?[]:(r.data||[]);HM.goal=l.find(function(x){return x.user_id===S.me.id})||null;HM.team=l.length?{target:l.reduce(function(s,x){return s+(x.target||0)},0),hires:l.reduce(function(s,x){return s+(x.hires||0)},0)}:null}));
  if(isBoss()||S.me.role==="team_leader"||S.me.role==="unit_manager")jobs.push(sb.rpc("daily_report",{p_day:td}).then(function(r){HM.day=r.error?null:r.data}));
  if(!isBoss())jobs.push(sb.rpc("my_progress").then(function(r){PROG=r.error?null:r.data}));
  if(isBoss()){
    jobs.push(sb.rpc("hire_reviews_report").then(function(r){CL.rev=r.error?null:r.data}));
    jobs.push(sb.rpc("open_questions_count").then(function(r){HM.q=r.error?0:(r.data||0)}));
    jobs.push(sb.rpc("open_team_apps_count").then(function(r){HM.ta=r.error?0:(r.data||0)}));
  }
  try{await Promise.all(jobs)}catch(e){}
  HM.busy=false;HM.t=Date.now();if(S.tab==="home")homeRender()}
function hmReason(r){var ar=lang==="ar",m={reminder:ar?"تذكير متابعة":"Follow-up reminder",interview_done:ar?"الإنترفيو خلص، سجّل النتيجة":"Interview done, record the result",accepted_idle:ar?"مقبول ومتحركش":"Accepted, no movement",idle_new:ar?"جديد من +يوم من غير مكالمة":"New 1+ day, not called",idle:ar?"ساكت +2 يوم":"Quiet 2+ days"};return m[r]||r}
function hmBox(n,t,go,col,bad){return'<'+(go?'button data-hgo="'+go+'"':'div')+' class="hc" style="text-align:center;padding:12px 6px;margin:0;'+(bad?"border-color:#5a1a1a;":"")+'font:inherit;color:inherit;width:100%;cursor:'+(go?"pointer":"default")+'"><div style="font-size:26px;font-weight:800;'+(col?"color:"+col:"")+'">'+n+'</div><div class="mute">'+t+'</div></'+(go?'button':'div')+'>'}
function hmWho(a,extra,btn){var ar=lang==="ar";return'<div class="ln"><div class="row" style="justify-content:space-between;gap:10px"><div style="flex:1;min-width:0"><b class="lnk" data-cand="'+a.id+'">'+esc(a.full_name)+'</b><div class="mute">'+(extra||"")+'</div></div>'+(btn||(a.phone?'<a class="btn sm pri" href="tel:'+esc(a.phone)+'">'+(ar?"اتصل":"Call")+'</a>':''))+'</div></div>'}
function hmJob(a){return esc(a.job||[a.job_company,a.job_title].filter(Boolean).join(" · "))}
function hmCard(title,right,body,bad){return'<div class="hc"'+(bad?' style="border-color:#5a1a1a"':'')+'><div class="row" style="justify-content:space-between"><b>'+title+'</b><span class="mute">'+(right||"")+'</span></div>'+body+'</div>'}
function hmBar(p,col){return'<div style="height:10px;background:#242428;border-radius:99px;margin-top:10px;overflow:hidden"><div style="width:'+p+'%;height:100%;background:'+(col||"#2ecc71")+';border-radius:99px"></div></div>'}
function hmDay(d){var x=new Date(d);return x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0")}
function hmTiles(b,c){c=c||3;var r=b.length%c;if(r&&b.length>c)b[b.length-1]=b[b.length-1].replace('style="','style="grid-column:span '+(c-r+1)+';');return'<div style="display:grid;grid-template-columns:repeat('+c+',1fr);gap:8px;margin:0 0 12px">'+b.join("")+'</div>'}
function homeRender(){
  var ar=lang==="ar",el=$("list");if(!el)return;
  if(!HM.t&&!HM.busy)homeLoad();else if(HM.t&&Date.now()-HM.t>60000&&!HM.busy)homeLoad();
  var boss=isBoss(),role=S.me.role,tl=(role==="team_leader"||role==="unit_manager"),me=S.me,h="",now=Date.now(),td=hmToday();
  var rec=!boss&&!tl,mine=rec?S.apps.filter(function(a){return a.recruiter_id===me.id}):S.apps;
  var fu=fuSorted(HM.fu||[]),newApps=mine.filter(function(a){return a.status==="new"}),acc=S.apps.filter(function(a){return a.status==="accepted"});
  var vq=isRev()?(S.vq||[]).filter(function(a){return(a.voice_status||"pending")==="pending"}):[];
  var iv=mine.filter(function(a){return a.interview_at&&hmDay(a.interview_at)===td&&a.status!=="rejected"}).sort(function(a,b){return new Date(a.interview_at)-new Date(b.interview_at)});
  var late=fu.filter(function(a){return a.reason!=="reminder"&&a.reason!=="idle_new"}).length;
  var greet=ar?(rec?"أهلاً يا ":"أهلاً يا ")+esc((me.full_name||"").split(" ")[0]):"Hi "+esc((me.full_name||"").split(" ")[0]);
  var pc=boss?"background:#2a2410;color:#ffd24d":tl?"background:#12233a;color:#4da3ff":"background:#2a1214;color:#ff6b6b";
  var sub=tl&&!boss?(ar?"فريقك: "+Math.max(0,S.team.filter(function(p){return p.active!==false&&p.id!==me.id}).length)+" ريكروترز":""):greet;
  h+='<div class="row" style="justify-content:space-between;margin-bottom:12px"><div><div style="font-weight:800;font-size:18px;letter-spacing:.04em">APEX <span style="color:#d91616">· '+(ar?"الرئيسية":"Home")+'</span></div><div class="mute">'+sub+'</div></div><div style="text-align:left"><span class="pill" style="'+pc+'">'+esc(T("ro")[role]||role)+'</span><div><button class="btn sm" data-act="copylink" style="margin-top:6px">'+(ar?"انسخ لينكك":"Copy my link")+'</button></div></div></div>';
  h+=pinnedHTML();
  /* ---------- follow-ups card (recruiter + owner: the people who make calls) ---------- */
  function fuCard(){var body='';
    body+='<div style="font-size:38px;font-weight:800;line-height:1.1;margin-top:4px">'+fu.length+'</div>';
    if(!fu.length)body+='<div class="mute" style="margin-top:6px">'+(HM.t?(ar?"مفيش حاجة متأخرة، تمام":"Nothing overdue"):(ar?"بنحمّل…":"Loading…"))+'</div>';
    fu.slice(0,3).forEach(function(a){var call=a.phone?'<a class="btn sm pri" href="tel:'+esc(a.phone)+'">'+(ar?"اتصل":"Call")+'</a>':'';body+=hmWho(a,hmJob(a)+" · "+hmReason(a.reason),'<div class="row" style="gap:6px;flex:none">'+call+'<button class="btn sm" data-hout="'+a.id+'">'+(ar?"النتيجة":"Result")+'</button><button class="btn sm" data-fudone="'+a.id+'" title="'+(ar?"خلصت، شيله من القايمة":"Done, remove")+'">&#10003;</button></div>')+(HM.out===a.id?outcomeBtns(a.id):'')});
    if(fu.length>3)body+='<div class="mute" style="margin-top:8px">+ '+(fu.length-3)+(ar?" كمان في تبويب المرشحين":" more")+'</div>';
    return'<div class="hc"'+(late?' style="border-color:#5a1a1a"':'')+'><div class="row" style="justify-content:space-between"><div style="font-weight:800;font-size:16px">'+(ar?"متابعات النهاردة":"Today’s follow-ups")+'</div>'+(late?'<span class="pill" style="background:#3a1212;color:#ff6b6b">'+late+(ar?" متأخرة":" late")+'</span>':'')+'</div>'+body+(boss&&fu.length?'<div style="margin-top:10px;text-align:center"><button class="btn sm" data-fuclear="1">'+(ar?"امسح القايمة كلها وابدأ من جديد":"Clear the whole list and start fresh")+'</button></div>':'')+'</div>'}
  function goalCard(g,lbl){if(!g||!g.target)return'';var p=Math.min(100,Math.round(g.hires*100/g.target)),dl=new Date(new Date().getFullYear(),new Date().getMonth()+1,0).getDate()-new Date().getDate();
    return hmCard(lbl,g.hires+(ar?" من ":" of ")+g.target+(ar?" تعيينات":" hires"),hmBar(p)+'<div class="mute" style="margin-top:6px">'+(ar?"فاضل "+Math.max(0,g.target-g.hires)+" تعيينات و"+dl+" أيام":Math.max(0,g.target-g.hires)+" left · "+dl+" days")+'</div>')}
  function voiceCard(){if(!vq.length)return'';return'<div class="hc" style="border-color:#4a2f6a"><div class="row" style="justify-content:space-between"><b>'+(ar?"مراجعة الفويس":"Voice review")+'</b><button class="btn sm pri" data-hgo="vr">'+(ar?"ابدأ المراجعة":"Start")+' ('+vq.length+')</button></div><div class="mute" style="margin-top:4px">'+(ar?"الأقدم مستني من ":"Oldest since ")+fmt(vq.slice().sort(function(a,b){return new Date(a.created_at)-new Date(b.created_at)})[0].created_at)+'</div></div>'}
  function callNow(){if(!newApps.length)return'';var l=newApps.map(function(a){return{a:a,sc:leadScore(a)}}).sort(function(x,y){return y.sc.n-x.sc.n}).slice(0,3),b='';
    l.forEach(function(x){var a=x.a,hrs=Math.max(0,Math.round((now-new Date(a.created_at))/36e5)),tags=x.sc.why.slice(0,2).join(" · ");b+=hmWho(a,(ar?"قدّم من ":"Applied ")+(hrs>=24?Math.round(hrs/24)+(ar?" يوم":" d"):hrs+(ar?" ساعة":" h"))+" · "+esc(a.job_company||"")+(tags?" · "+esc(tags):""),'<div class="row" style="gap:6px;flex:none">'+(a.phone?'<a class="btn sm pri" href="tel:'+esc(a.phone)+'">'+(ar?"اتصل":"Call")+'</a>':'')+'<button class="btn sm" data-hout="'+a.id+'">'+(ar?"النتيجة":"Result")+'</button></div>')+(HM.out===a.id?outcomeBtns(a.id):'')});
    return hmCard(ar?"اتصل بيهم دلوقتي":"Call now",ar?"مرتبين بالأولوية":"by priority",b)}
  function ivCard(){if(!iv.length)return'';var b='';iv.slice(0,3).forEach(function(a){b+=hmWho(a,new Date(a.interview_at).toLocaleTimeString(ar?"ar-EG":"en-US",{hour:"numeric",minute:"2-digit"})+" · "+hmJob(a))});return hmCard(ar?"إنترفيوهات النهاردة":"Today’s interviews",iv.length,b)}
  function rateCard(){var w=now-7*864e5,l=S.apps.filter(function(a){return a.call_rated_by===me.id&&a.call_rated_at&&new Date(a.call_rated_at)>w&&a.call_lang&&a.call_voice&&a.call_attitude});if(!l.length)return'';var av=l.reduce(function(s,a){return s+(a.call_lang+a.call_voice+a.call_attitude)/3},0)/l.length;
    return'<div class="hc row" style="justify-content:space-between"><div><b>'+(ar?"تقييماتك للمكالمات":"Your call ratings")+'</b><div class="mute">'+(ar?"آخر 7 أيام · ":"Last 7 days · ")+l.length+(ar?" تقييمات":" ratings")+'</div></div><div style="font-size:26px;font-weight:800;color:#f5b942">'+av.toFixed(1)+'<span class="mute" style="font-size:14px"> /5</span></div></div>'}
  var stuck=S.apps.filter(function(a){return a.status==="new"&&now-new Date(a.created_at)>864e5}),newToday=S.apps.filter(function(a){return hmDay(a.created_at)===td});
  var nm={};S.team.forEach(function(p){nm[p.id]=p.full_name});
  if(rec){
    if(typeof progCard==="function"&&PROG)h+=progCard();
    h+=fuCard();
    h+=hmTiles([hmBox(newApps.length,ar?"جداد ليك":"New for you","apps","#4da3ff"),hmBox(iv.length,ar?"إنترفيو النهاردة":"Interviews today","","#b57bff"),hmBox(mine.filter(function(a){return a.status==="contacted"}).length,ar?"مستني رد":"Awaiting reply","","#f5b942")]);
    h+=goalCard(HM.goal,ar?"هدف الشهر":"Monthly goal")+voiceCard()+callNow()+ivCard()+rateCard();
  }else if(tl&&!boss){
    h+=hmTiles([hmBox(newToday.length,ar?"تقديم جديد النهاردة":"New today","apps",""),hmBox(stuck.length,ar?"واقفين +24 ساعة":"Stuck 24h+","apps","#ff6b6b",stuck.length>0),hmBox(fu.length,ar?"متابعات متأخرة":"Overdue follow-ups","","#f5b942")]);
    var per=hmTeamAct(newToday,nm);
    if(per.length){var mx=Math.max.apply(null,per.map(function(r){return r.n}))||1,b='';per.slice(0,8).forEach(function(r){b+='<div class="ln row"><span style="width:78px">'+esc(r.name)+'</span><div style="height:8px;background:#242428;border-radius:99px;overflow:hidden;flex:1"><div style="width:'+Math.round(r.n*100/mx)+'%;height:100%;background:'+(r.n===0?"#2a2a2e":"#4da3ff")+';border-radius:99px"></div></div><b style="width:22px;text-align:left">'+r.n+'</b></div>'});h+=hmCard(ar?"نشاط الفريق النهاردة":"Team activity today",ar?"حركات":"actions",b)}
    if(stuck.length){var b2='';stuck.slice(0,3).forEach(function(a){var rn=nm[a.recruiter_id]||"";b2+=hmWho(a,(rn?(ar?"مع ":"With ")+esc(rn)+" · ":"")+(ar?"جديد من ":"new ")+Math.round((now-new Date(a.created_at))/864e5)+(ar?" يوم":" d"),a.recruiter_id?'<button class="btn sm pri" data-hnudge="'+a.id+'">'+(ar?"نبّه ":"Nudge ")+esc((rn||"").split(" ")[0])+'</button>':'')});h+=hmCard(ar?"واقفين من أكتر من 24 ساعة":"Stuck over 24h",ar?"اتحرك عليهم":"",b2,true)}
    h+=goalCard(HM.team,ar?"هدف الفريق هذا الشهر":"Team goal")+voiceCard();
  }else{
    h+=hmTiles([hmBox(HM.q,ar?"أسئلة محتاجة رد":"Questions to answer","ops","#ff6b6b",HM.q>0),hmBox(HM.ta,ar?"طلبات انضمام":"Join requests","team","#f5b942"),hmBox(fu.length,ar?"متابعات متأخرة":"Overdue follow-ups","","#4da3ff")]);
    h+=voiceCard()+fuCard()+callNow()+ivCard();
    var d=HM.day;if(d)h+=hmTiles([hmBox(d.new_apps,ar?"تقديم":"New","",""),hmBox(d.to_interview,ar?"إنترفيو":"Interview","","#b57bff"),hmBox(d.to_accepted,ar?"مقبول":"Accepted","","#2ecc71"),hmBox(d.to_hired,ar?"اتعيّن":"Hired","","#ffd24d")],4);
    if(acc.length){var b3='';acc.slice(0,3).forEach(function(a){b3+=hmWho(a,hmJob(a))});h+=hmCard(ar?"مقبولين مستنيين التحقق":"Accepted, awaiting validation",acc.length,b3)}
    var w=now-7*864e5,wk=S.apps.filter(function(a){return new Date(a.created_at)>w}),cm={};wk.forEach(function(a){var c=a.job_company||(ar?"تقديم عام":"General"),o=cm[c]||(cm[c]={n:0,h:0});o.n++;if(a.status==="hired")o.h++});
    var cl=Object.keys(cm).sort(function(a,b){return cm[b].n-cm[a].n}).slice(0,3);
    if(cl.length){var b4='';cl.forEach(function(c){b4+='<div class="ln row" style="justify-content:space-between"><span>'+esc(c)+'</span><span class="mute">'+cm[c].n+(ar?" تقديم · ":" apps · ")+cm[c].h+(ar?" معيّنين":" hired")+'</span></div>'});h+=hmCard(ar?"أقوى الشركات هذا الأسبوع":"Top companies this week","",b4)}
    if(CL.rev&&CL.rev.n)h+='<div class="hc row" style="justify-content:space-between"><div><b>'+(ar?"تقييم المرشحين للايجينسي":"Candidates rating the agency")+'</b><div class="mute">'+CL.rev.n+(ar?" تقييم":" ratings")+'</div></div><div style="font-size:26px;font-weight:800;color:#f5b942">'+CL.rev.avg+'<span class="mute" style="font-size:14px"> /5</span></div></div>';
    var tb='',per2=d&&d.per_recruiter&&d.per_recruiter.length?d.per_recruiter.slice().sort(function(a,b){return b.actions-a.actions}):[];
    if(per2.length)tb+='<div class="ln row" style="justify-content:space-between"><span>'+(ar?"الأنشط":"Most active")+'</span><span><b>'+esc(per2[0].name)+'</b> <span class="mute">· '+per2[0].actions+(ar?" حركة":" actions")+'</span></span></div>';
    if(d&&d.inactive&&d.inactive.length)tb+='<div class="ln row" style="justify-content:space-between"><span>'+(ar?"من غير نشاط النهاردة":"No activity today")+'</span><span class="pill" style="background:#3a1212;color:#ff6b6b">'+esc(d.inactive.join("، "))+'</span></div>';
    var sm={},amb=0;wk.forEach(function(a){var x=/\[src:([A-Za-z0-9_-]+)\]/.exec(a.experience||"");if(!x)return;if(x[1].indexOf("amb-")===0)amb++;else sm[x[1]]=(sm[x[1]]||0)+1});
    var sp=[];if(amb)sp.push((ar?"سفراء ":"Ambassadors ")+amb);Object.keys(sm).sort(function(a,b){return sm[b]-sm[a]}).slice(0,2).forEach(function(k){sp.push(esc(k)+" "+sm[k])});
    if(sp.length)tb+='<div class="ln row" style="justify-content:space-between"><span>'+(ar?"مصادر التقديم":"Sources")+'</span><span class="mute">'+sp.join(" · ")+'</span></div>';
    if(tb)h+='<div class="hc"><b>'+(ar?"الفريق":"Team")+'</b>'+tb+'</div>';
  }
  el.innerHTML=h}
function hmTeamAct(newToday,nm){var d=HM.day,out=[];if(d&&d.per_recruiter&&d.per_recruiter.length)out=d.per_recruiter.map(function(r){return{name:r.name,n:r.actions}});
  else{var c={};newToday.forEach(function(a){if(a.recruiter_id)c[a.recruiter_id]=(c[a.recruiter_id]||0)+1});out=S.team.filter(function(p){return p.role==="recruiter"||p.role==="senior_recruiter"}).map(function(p){return{name:p.full_name,n:c[p.id]||0}})}
  return out.sort(function(a,b){return b.n-a.n})}
document.addEventListener("click",async function(e){var b=e.target.closest("[data-hnudge]");if(!b)return;var a=findCand(b.dataset.hnudge);if(!a||!a.recruiter_id)return;b.disabled=true;
  var r=await sb.from("notifications").insert({user_id:a.recruiter_id,kind:"announcement",cand_name:(lang==="ar"?"تنبيه: ":"Nudge: ")+a.full_name,note:lang==="ar"?"المرشح ده واقف من أكتر من 24 ساعة، اتحرك عليه.":"This candidate has been waiting 24h+. Please follow up."});
  toast(r&&r.error?(lang==="ar"?"ماقدرتش أبعت التنبيه":"Could not send"):(lang==="ar"?"اتبعت التنبيه":"Nudge sent"))});
document.addEventListener("click",function(e){var b=e.target.closest("[data-hgo]");if(!b)return;var g=b.dataset.hgo;if(g==="ops"){location.href="ops.html";return}S.tab=g;S.cand=null;render()});
/* ---- smart search: type a sentence, it becomes filters (rules only; nothing is sent anywhere) ---- */
function nrm(s){return String(s||"").toLowerCase().replace(/[ً-ٟ]/g,"").replace(/[أإآ]/g,"ا").replace(/ة/g,"ه").replace(/ى/g,"ي")}
function sq(q){
  var raw=String(q||""),t=nrm(raw),chips=[],tests=[],ar=lang==="ar";
  function eat(re,label,fn){var m=re.exec(t);if(!m)return false;t=(t.slice(0,m.index)+" "+t.slice(m.index+m[0].length)).replace(/\s+/g," ");chips.push({raw:m[0].trim(),label:label(m)});tests.push(fn(m));return true}
  var N=function(x){return +String(x).replace(/[٠-٩]/g,function(d){return"٠١٢٣٤٥٦٧٨٩".indexOf(d)})};
  eat(/(?:^|\s)(?:اقل من|تحت|under|below|<)\s*([0-9٠-٩]{2})/,function(m){return(ar?"سن أقل من ":"Age under ")+N(m[1])},function(m){var n=N(m[1]);return function(a){var g=parseInt(a.age,10);return g>0&&g<n}});
  eat(/(?:^|\s)(?:اكتر من|فوق|over|above|>)\s*([0-9٠-٩]{2})(?!\d)(?!\s*(?:\/|من 5))/,function(m){return(ar?"سن أكبر من ":"Age over ")+N(m[1])},function(m){var n=N(m[1]);return function(a){var g=parseInt(a.age,10);return g>n}});
  var st=[["مقبول|accepted","accepted","مقبول","Accepted"],["اتعين|معين|hired|متعين","hired","اتعيّن","Hired"],["مرفوض|rejected","rejected","مرفوض","Rejected"],["انترفيو|interview","interview","إنترفيو","Interview"],["تم التواصل|contacted|اتواصل","contacted","تم التواصل","Contacted"],["جديد|جداد|new\\b","new","جديد","New"]];
  st.some(function(s){return eat(new RegExp("(?:^|\\s)(?:"+s[0]+")[^\\s]*"),function(){return ar?s[2]:s[3]},function(){return function(a){return a.status===s[1]}})});
  if(!eat(/(?:^|\s)(?:النهارده|اليوم|today)/,function(){return ar?"النهاردة":"Today"},function(){return function(a){return new Date(a.created_at).toDateString()===new Date().toDateString()}}))
  if(!eat(/(?:^|\s)(?:امبارح|yesterday)/,function(){return ar?"إمبارح":"Yesterday"},function(){return function(a){var d=new Date();d.setDate(d.getDate()-1);return new Date(a.created_at).toDateString()===d.toDateString()}}))
  if(!eat(/(?:^|\s)(?:الاسبوع|اسبوع|week)/,function(){return ar?"آخر 7 أيام":"Last 7 days"},function(){return function(a){return Date.now()-new Date(a.created_at)<=7*864e5}}))
  eat(/(?:^|\s)(?:الشهر|month)/,function(){return ar?"آخر 30 يوم":"Last 30 days"},function(){return function(a){return Date.now()-new Date(a.created_at)<=30*864e5}});
  [["جيز|giza|اكتوبر|october|زايد|zayed|دقي|dokki|6th","الجيزة","Giza"],["قاهر|cairo|مدينه نصر|nasr|معادي|maadi|مصر الجديده|heliopolis","القاهرة","Cairo"],["اسكندر|alex","الإسكندرية","Alexandria"]].some(function(c){return eat(new RegExp("(?:^|\\s)(?:ال)?(?:"+c[0]+")[^\\s]*"),function(){return ar?c[1]:c[2]},function(m){var re=new RegExp(c[0]);return function(a){return re.test(nrm(a.location))}})});
  eat(/(?:^|\s)(?:من غير خبره|بدون خبره|مفيش خبره|no experience|fresh)/,function(){return ar?"من غير خبرة":"No experience"},function(){return function(a){var x=String(a.experience||"").replace(/\[src:[^\]]*\]/g,"").trim();return !x||/^(no|none|n\/a|لا|مفيش|-)/i.test(x)}});
  eat(/(?:^|\s)(?:عنده خبره|ليه خبره|خبره|with experience)(?!\s*\w)/,function(){return ar?"عنده خبرة":"Has experience"},function(){return function(a){var x=String(a.experience||"").replace(/\[src:[^\]]*\]/g,"").trim();return x&&!/^(no|none|n\/a|لا|مفيش|-)/i.test(x)}});
  eat(/(?:^|\s)(?:انجليزي|english)\s*(?:كويس|قوي|ممتاز|strong|good)/,function(){return ar?"إنجليزي قوي":"Strong English"},function(){return function(a){return /(b2|c1|c2|advanced|fluent|upper|ممتاز|قوي|كويس)/i.test(nrm(a.english_level))}});
  eat(/(?:^|\s)(?:\b|)([abc][12])(?:\s|$)/,function(m){return(ar?"إنجليزي ":"English ")+m[1].toUpperCase()},function(m){var l=m[1];return function(a){return nrm(a.english_level).indexOf(l)>-1}});
  eat(/(?:^|\s)(?:تقييم|rating)\s*(?:المكالمه\s*)?(?:فوق|اكتر من|over|above|>)\s*([1-5](?:\.\d)?)/,function(m){return(ar?"تقييم أكبر من ":"Rating over ")+m[1]},function(m){var n=parseFloat(m[1]);return function(a){return a.call_lang&&a.call_voice&&a.call_attitude&&(a.call_lang+a.call_voice+a.call_attitude)/3>n}});
  var cos={};S.apps.forEach(function(a){if(a.job_company)cos[a.job_company]=1});
  Object.keys(cos).sort(function(a,b){return b.length-a.length}).some(function(c){var cn=nrm(c);if(cn.length<2)return false;var i=(" "+t+" ").indexOf(" "+cn+" ");if(i<0)return false;t=(" "+t+" ").replace(" "+cn+" "," ").trim();chips.push({raw:c,label:c});tests.push(function(a){return nrm(a.job_company)===cn});return true});
  var rest=(" "+t+" ").replace(/\s(?:في|ف|and|in|the|من|و|عند|ليهم|اللي)(?=\s)/g," ").replace(/\s+/g," ").trim();
  return{chips:chips,rest:rest,ok:function(a){for(var i=0;i<tests.length;i++)if(!tests[i](a))return false;return !rest||nrm(a.full_name+" "+a.phone+" "+a.job_company+" "+a.job_title).indexOf(rest)>-1}}}
function sqChipsHTML(){var p=sq(S.q);if(!p.chips.length)return"";return'<div class="row" style="margin:-4px 0 8px;gap:6px;flex-wrap:wrap"><span class="mute">'+(lang==="ar"?"فهمت:":"Understood:")+'</span>'+p.chips.map(function(c,i){return'<button class="chip on" data-sqx="'+i+'">'+esc(c.label)+' &times;</button>'}).join("")+'</div>'}
document.addEventListener("click",function(e){var b=e.target.closest("[data-sqx]");if(!b)return;var c=sq(S.q).chips[+b.dataset.sqx];if(!c)return;var low=S.q.toLowerCase(),i=low.indexOf(c.raw.toLowerCase());if(i<0){S.q="";}else S.q=(S.q.slice(0,i)+" "+S.q.slice(i+c.raw.length)).replace(/\s+/g," ").trim();renderList()});
/* ---- weekly Excel per company ---- */
function xlLoad(){return window.XLSX?Promise.resolve():new Promise(function(ok,no){var s=document.createElement("script");s.src="https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js";s.onload=ok;s.onerror=no;document.head.appendChild(s)})}
function xlRows(list){var tm={};S.team.forEach(function(p){tm[p.id]=p.full_name});return list.map(function(a){return{Name:a.full_name||"",Phone:a.phone||"",Job:a.job_title||"",Applied:a.created_at?new Date(a.created_at).toLocaleDateString("en-GB"):"",Interview:a.interview_at?new Date(a.interview_at).toLocaleString("en-GB",{day:"numeric",month:"short",hour:"numeric",minute:"2-digit"}):"",Status:a.status||"",Recruiter:tm[a.recruiter_id]||""}})}
async function xlExport(co,per){
  var ar=lang==="ar",days=per==="all"?99999:(per==="30"?30:7),now=Date.now();
  var inR=function(a){return now-new Date(a.created_at)<=days*864e5||(a.interview_at&&Math.abs(now-new Date(a.interview_at))<=days*864e5)};
  var cos=co?[co]:Object.keys(S.apps.reduce(function(m,a){if(a.job_company)m[a.job_company]=1;return m},{})).sort();
  var sheets=cos.map(function(c){return[c,S.apps.filter(function(a){return a.job_company===c&&inR(a)})]}).filter(function(x){return x[1].length});
  if(!sheets.length){toast(ar?"مفيش مرشحين في الفترة دي":"No candidates in that period");return}
  try{await xlLoad()}catch(e){toast(ar?"ماقدرتش أحمّل مكتبة الإكسل (النت؟)":"Could not load the Excel library");return}
  var wb=XLSX.utils.book_new(),sum=sheets.map(function(x){var l=x[1];return{Company:x[0],Candidates:l.length,Interview:l.filter(function(a){return a.interview_at||["interview","accepted","awaiting_client","validated","hired"].indexOf(a.status)>-1}).length,Accepted:l.filter(function(a){return["accepted","awaiting_client","validated","hired"].indexOf(a.status)>-1}).length,Hired:l.filter(function(a){return a.status==="hired"}).length}});
  XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(sum),"Summary");
  var used={Summary:1};
  sheets.forEach(function(x){var n=x[0].replace(/[\\\/\?\*\[\]:]/g," ").slice(0,28)||"Sheet",k=n,i=2;while(used[k])k=n.slice(0,26)+" "+(i++);used[k]=1;var ws=XLSX.utils.json_to_sheet(xlRows(x[1]));ws["!cols"]=[{wch:24},{wch:15},{wch:26},{wch:12},{wch:20},{wch:12},{wch:16}];XLSX.utils.book_append_sheet(wb,ws,k)});
  var d=new Date().toISOString().slice(0,10);XLSX.writeFile(wb,"Apex_"+(co?co.replace(/[^A-Za-z0-9_-]+/g,"_"):"All_Companies")+"_"+d+".xlsx");toast(ar?"اتنزّل الملف":"File downloaded")}
document.addEventListener("click",function(e){var b=e.target.closest("[data-xl]");if(!b)return;var p=$("xl_p"),c=b.dataset.xl==="co"?($("bk_co")||{}).value||BK.co||"":"";if(b.dataset.xl==="co"&&!c){toast(lang==="ar"?"اختار شركة الأول":"Pick a company first");return}xlExport(c,p?p.value:"7")});
/* ---- company links tab (owner/admin) + candidate ratings of the agency ---- */
var CL={rows:null,rev:null,busy:false};
function clBase(){return base()+"company.html?k="}
async function clLoad(){if(CL.busy)return;CL.busy=true;try{var r=await sb.from("company_links").select("*");CL.rows=r.error?[]:(r.data||[]);CL.err=r.error?r.error.message:"";var v=await sb.rpc("hire_reviews_report");CL.rev=v.error?null:v.data}catch(e){CL.rows=CL.rows||[]}CL.busy=false;if(S.tab==="cl")clRender()}
function clRender(){
  var el=$("list");if(!el)return;var ar=lang==="ar",h="";
  h+='<div class="card"><div class="name">&#128279; '+(ar?"لينكات الشركات":"Company links")+'</div><div class="mute" style="margin-top:4px">'+(ar?"لينك خاص لكل شركة تشوف منه مرشحينها وحالتهم. الاسم الأول وأول حرف بس، من غير تليفون ولا ملاحظات. تقدر توقف اللينك أو تغيّره في أي وقت.":"A private link per company to see its candidates and stages. First name + initial only; no phone or notes. You can turn off or change a link any time.")+'</div>'+(CL.err?'<div class="mute" style="color:#ff8a80;margin-top:6px">'+(ar?"شغّل ملف company_rating.sql في Supabase الأول.":"Run company_rating.sql in Supabase first.")+'<div dir="ltr" style="margin-top:4px;font-size:12px;opacity:.85">'+esc(CL.err)+'</div></div>':'')+'</div>';
  if(CL.rev&&CL.rev.n){h+='<div class="card"><div class="row" style="justify-content:space-between"><b>&#11088; '+(ar?"تقييم المرشحين للايجينسي":"Candidates rating the agency")+'</b><span style="font-size:22px;font-weight:800;color:#f5b942">'+CL.rev.avg+' <span class="mute" style="font-size:13px">/5 · '+CL.rev.n+'</span></span></div>'+(CL.rev.recent||[]).slice(0,5).map(function(x){return'<div style="padding:8px 0;border-top:1px solid var(--line)"><b>'+esc(x.name)+'</b> <span class="mute">'+esc(x.company||"")+'</span> <span style="color:#f5b942">'+"&#9733;".repeat(x.stars)+'</span>'+(x.comment?'<div class="mute">'+esc(x.comment)+(x.consent?(ar?" · مسموح ننشره":" · OK to publish"):"")+'</div>':'')+'</div>'}).join("")+'</div>'}
  var by={};(CL.rows||[]).forEach(function(r){by[nrm(r.company)]=r});
  var cos={};S.apps.forEach(function(a){if(a.job_company)cos[a.job_company]=(cos[a.job_company]||0)+1});
  Object.keys(cos).sort().forEach(function(c){var r=by[nrm(c)],url=r?clBase()+r.token:"";
    h+='<div class="card"><div class="row" style="justify-content:space-between"><b>'+esc(c)+'</b><span class="mute">'+cos[c]+(ar?" مرشح":" cand.")+(r&&!r.active?(ar?" · موقوف":" · off"):"")+'</span></div><div class="row" style="margin-top:6px"><button class="btn sm" data-wk="'+esc(c)+'">&#128172; '+(ar?"ملخص الأسبوع (واتساب)":"Weekly summary (WhatsApp)")+'</button></div>';
    if(r&&r.active)h+='<div class="link" dir="ltr" style="margin-top:8px;word-break:break-all">'+esc(url)+'</div><div class="row" style="margin-top:8px"><button class="btn sm pri" data-clact="copy" data-co="'+esc(c)+'">'+(ar?"نسخ":"Copy")+'</button><button class="btn sm" data-clact="wa" data-co="'+esc(c)+'">'+T("wa")+'</button><button class="btn sm" data-clact="new" data-co="'+esc(c)+'">'+(ar?"لينك جديد":"New link")+'</button><button class="btn sm" data-clact="off" data-co="'+esc(c)+'">'+(ar?"إيقاف":"Turn off")+'</button></div>';
    else h+='<div class="row" style="margin-top:8px"><button class="btn sm pri" data-clact="new" data-co="'+esc(c)+'">'+(ar?"اعمل لينك":"Create link")+'</button></div>';
    h+='</div>'});
  el.innerHTML=h}
document.addEventListener("click",async function(e){var b=e.target.closest("[data-clact]");if(!b)return;var c=b.dataset.co,act=b.dataset.clact,ar=lang==="ar",r=(CL.rows||[]).find(function(x){return nrm(x.company)===nrm(c)});
  if(act==="copy"&&r){copy(clBase()+r.token);return}
  if(act==="wa"&&r){window.open("https://wa.me/?text="+encodeURIComponent((ar?"ده لينك متابعة مرشحين "+c+" مع Apex:\n":"Your candidate report with Apex:\n")+clBase()+r.token),"_blank","noopener");return}
  if(act==="new"){if(r&&!confirm(ar?"اللينك القديم هيقف. تكمل؟":"The old link will stop working. Continue?"))return;var x=await sb.from("company_links").upsert({company:r?r.company:c,token:(crypto.randomUUID?crypto.randomUUID():null),active:true},{onConflict:"company"});if(x.error){toast(ar?"فشل. شغّل ملف SQL الأول":"Failed. Run the SQL file first");return}await clLoad();toast(ar?"تمام":"Done");return}
  if(act==="off"&&r){if(!confirm(ar?"توقف اللينك ده؟":"Turn this link off?"))return;await sb.from("company_links").update({active:false}).eq("company",r.company);await clLoad()}});
document.addEventListener("click",async function(e){var d=e.target.closest("[data-fudone]"),c=e.target.closest("[data-fuclear]");if(!d&&!c)return;var ar=lang==="ar";
  if(d){d.disabled=true;var r=await sb.rpc("dismiss_followups",{p_ids:[d.dataset.fudone]});if(r.error){d.disabled=false;toast(ar?"ماقدرتش أمسحه. شغّل ملف followup_clear.sql الأول":"Could not remove. Run followup_clear.sql first");return}
    HM.fu=(HM.fu||[]).filter(function(x){return x.id!==d.dataset.fudone});S.fuc=Math.max(0,(S.fuc||1)-1);homeRender();return}
  if(c){if(!confirm(ar?"هتمسح كل المتابعات الحالية؟ الناس الجداد اللي هيقدّموا بعد كده هيظهروا من جديد.":"Clear every current follow-up? New applicants from now on will show up again."))return;
    var r2=await sb.rpc("clear_all_followups");if(r2.error){toast(ar?"فشل. شغّل ملف followup_clear.sql الأول":"Failed. Run followup_clear.sql first");return}
    HM.fu=[];S.fuc=0;toast(ar?"اتمسحت. بداية جديدة":"Cleared. Fresh start");homeRender();render()}});
/* ---- offer requirements check, call outcomes, lead priority, merge duplicates, company weekly text ---- */
