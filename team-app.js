function render(){
  if(S.cand&&!findCand(S.cand)){S.cand=null;try{if(/#cand=/.test(location.hash))history.replaceState(null,"",location.pathname+location.search)}catch(x){}}
  document.documentElement.lang=lang;document.documentElement.dir=lang==="ar"?"rtl":"ltr";
  $("ttl").textContent=T("title");$("lg").textContent=T("lang");$("out").textContent=T("logout");
  $("out").style.display=S.session?"":"none";$("bellb").style.display=(S.session&&S.me)?"inline-block":"none";
  var h="";
  if(!sb)h='<div class="card bad">'+T("noCfg")+'</div>';
  else if(!S.session)h=authView();
  else if(!S.me)h=completeView();
  else h=S.cand?candView():appView();
  $("app").innerHTML=h;
  if(S.me){renderList();setNtCount()}
}
function authView(){
  return '<div class="card box"><img src="apex-logo-144.png" alt="Apex Recruiting" style="width:150px;height:150px;border-radius:16px;display:block;margin:0 auto 14px;border:1px solid var(--line)"><h2>'+T("login")+'</h2>'+(urlCode?'<p class="ok">'+T("code")+': <b>'+esc(urlCode)+'</b></p>':'')+
  '<label>'+T("email")+'</label><input id="em" type="email" autocomplete="email" dir="ltr">'+
  '<label>'+T("password")+'</label><input id="pw" type="password" autocomplete="current-password" dir="ltr">'+
  (S.msg?'<p class="ok">'+esc(S.msg)+'</p>':'')+
  '<div class="row" style="margin-top:14px"><button class="btn pri" data-act="login">'+T("login")+'</button><button class="btn" data-act="signup">'+T("signup")+'</button></div></div>';
}
function completeView(){
  return '<div class="card box"><h2>'+T("finish")+'</h2><label>'+T("name")+'</label><input id="nm">'+
  '<label>'+T("phone")+'</label><input id="ph" type="tel" inputmode="tel" dir="ltr" autocomplete="tel" required maxlength="20" placeholder="01012345678">'+
  '<label>'+T("code")+'</label><input id="cd" dir="ltr" value="'+esc(urlCode)+'"><p class="mute">'+T("ownerHint")+'</p>'+
  '<button class="btn pri" data-act="finish">'+T("finish")+'</button></div>';
}
function appView(){
  var me=S.me,h='<div class="card"'+(S.tab==="home"?' style="display:none"':'')+'><div class="name">'+esc(me.full_name)+' <span class="badge">'+T("ro")[me.role]+'</span></div>'+
  '<p class="mute" style="margin:8px 0 2px">'+T("myLink")+'</p><div class="link" dir="ltr">'+esc(base()+"index.html?ref="+me.ref_code)+'</div>'+
  '<button class="btn sm" data-act="copylink">'+T("copy")+'</button></div>';
  h+='<div class="tabs">'+'<button class="tab'+(S.tab==="home"?" on":"")+'" data-tab="home">&#127968; '+(lang==="ar"?"الرئيسية":"Home")+'</button>'+'<button class="tab'+(S.tab==="apps"?" on":"")+'" data-tab="apps">'+T("cand")+' ('+S.apps.length+')</button>'+
  '<button class="tab'+(S.tab==="team"?" on":"")+'" data-tab="team">'+T("team")+' ('+S.team.length+')</button>'+
  (isBoss()?'<button class="tab'+(S.tab==="pri"?" on":"")+'" data-tab="pri">&#11088; '+(lang==="ar"?"الأولوية":"Priority")+'</button>':'')+
  (isRev()?'<button class="tab'+(S.tab==="vr"?" on":"")+'" data-tab="vr">&#127908; '+(lang==="ar"?"مراجعة الفويس":"Voice review")+' ('+(S.vq||[]).filter(function(a){return(a.voice_status||"pending")==="pending"}).length+')</button>':'')+
  (S.me?'<a class="tab" href="commission.html" style="text-decoration:none;color:inherit">&#128176; '+(lang==="ar"?"الكوميشن":"Commission")+'</a><a class="tab" href="ops.html" style="text-decoration:none;color:inherit">&#9881;&#65039; '+(lang==="ar"?"العمليات":"Operations")+(S.fuc?' <b style="background:var(--acc);border-radius:99px;padding:0 7px;font-size:12px">'+S.fuc+'</b>':'')+'</a>':'')+
  (S.me&&(S.me.role==="owner"||S.me.role==="admin")?'<a class="tab" href="training.html" style="text-decoration:none;color:inherit">&#127891; '+(lang==="ar"?"التدريب":"Training")+'</a>':'')+
  (canPanel()?'<button class="tab'+(S.tab==="pn"?" on":"")+'" data-tab="pn">&#128202; '+(lang==="ar"?"تقرير البانل":"Panel daily")+' ('+dTodayCnt()+')</button>':'')+
  (RANK[me.role]<=1?'<button class="tab'+(S.tab==="wk"?" on":"")+'" data-tab="wk">&#128202; '+(lang==="ar"?"تقرير الأسبوع":"Weekly report")+'</button>':'')+
  '<a class="tab" href="chat" target="_blank" rel="noopener" style="text-decoration:none">&#128172; '+(lang==="ar"?"الشات":"Chat")+'</a>'+
  (isBoss()?'<button class="tab'+(S.tab==="iq"?" on":"")+'" data-tab="iq">&#10067; '+(lang==="ar"?"بنك الأسئلة":"Questions")+'</button>':'')+
  (isBoss()?'<button class="tab'+(S.tab==="cl"?" on":"")+'" data-tab="cl">&#128279; '+(lang==="ar"?"لينكات الشركات":"Company links")+'</button>':'')+
(RANK[me.role]<=1?'<button class="tab'+(S.tab==="cp"?" on":"")+'" data-tab="cp">&#128279; '+(lang==="ar"?"بوابة العميل":"Client Portal")+'</button>':'')+
  (RANK[me.role]<=1?'<button class="tab'+(S.tab==="amb"?" on":"")+'" data-tab="amb">&#127891; '+(lang==="ar"?"سفراء الجامعات":"Ambassadors")+'</button>':'')+
'<button class="tab'+(S.tab==="acad"?" on":"")+'" data-tab="acad">&#127891; '+(lang==="ar"?"الأكاديمية":"Academy")+'</button>'+
'<button class="tab'+(S.tab==="lb"?" on":"")+'" data-tab="lb">&#127942; '+(lang==="ar"?"الترتيب":"Leaderboard")+'</button>'+
'<button class="tab'+(S.tab==="rr"?" on":"")+'" data-tab="rr">&#129309; '+(lang==="ar"?"أحضر 10":"Bring 10")+'</button>'+
  '<a class="tab" href="achievements.html" style="text-decoration:none;color:inherit">&#127941; '+(lang==="ar"?"الإنجازات":"Achievements")+'</a>'+
'<button class="tab'+(S.tab==="jl"?" on":"")+'" data-tab="jl">&#128279; '+(lang==="ar"?"لينكات الوظايف":"Job links")+'</button>'+
  '<button class="tab'+(S.tab==="me"?" on":"")+'" data-tab="me">&#128100; '+(lang==="ar"?"بروفايلي":"Profile")+'</button>'+
  '<button class="tab'+(S.tab==="an"?" on":"")+'" data-tab="an">&#128226; '+(lang==="ar"?"الأخبار":"News")+'</button>'+
  (INV[me.role].length?'<button class="tab'+(S.tab==="inv"?" on":"")+'" data-tab="inv">'+T("invites")+'</button>':'')+'</div>';
  if(S.tab==="vr"||S.tab==="nt"||S.tab==="inv")h+='<input id="gq" type="search" autocomplete="off" placeholder="&#128269; '+(lang==="ar"?"ابحث...":"Search...")+'" value="'+esc(S.gq||"")+'" style="margin-bottom:10px">';
  h+='<div id="list"></div>';return h;
}
function renderList(){
  if(S.tab==="vr")setTimeout(autoEval,0);
  var el=$("list");if(!el)return;
  if(S.tab==="jl"){jlInit();return}
  if(S.tab==="home"){homeRender();return}
  if(S.tab==="amb"){ambRender();return}
  if(S.tab==="acad"){acadRender();return}
  if(S.tab==="iq"){iqRender();if(!IQ.rows&&!IQ.busy)iqLoad();return}
  if(S.tab==="rr"){rrRender();return}
  if(S.tab==="pri"){tpRender();if(!TP.rows&&!TP.busy)tpLoad();return}
  if(S.tab==="cl"){clRender();if((!CL.rows||CL.err)&&!CL.busy)clLoad();return}
if(S.tab==="cp"){cpRender();if((!S.cp.rows||S.cp.err)&&!S.cp.busy)cpLoad();return}
if(S.tab==="lb"){lbRender();if(!LB.data&&!LB.busy)lbLoad();return}
  if(S.tab==="wk"){wkRender();if(!WK.data&&!WK.busy&&!WK.err)wkLoad();return}
  if(S.tab==="apps")el.innerHTML=appsHTML();else if(S.tab==="vr")el.innerHTML=voiceHTML();else if(S.tab==="pn")el.innerHTML=dailyHTML();else if(S.tab==="an")el.innerHTML=annHTML();else if(S.tab==="me")el.innerHTML=profHTML();else if(S.tab==="nt"){el.innerHTML=notifHTML();var un=S.notifs.filter(function(n){return!n.read}).map(function(n){return n.id});if(un.length)sb.from("notifications").update({read:true}).in("id",un).then(function(){S.notifs.forEach(function(n){n.read=true});setNtCount()})}else if(S.tab==="team")el.innerHTML=teamHTML();else el.innerHTML=invHTML();
  applyGQ();
}
function applyGQ(){
  var el=$("list");if(!el||!(S.tab==="vr"||S.tab==="nt"||S.tab==="inv"))return;
  var q=(S.gq||"").trim().toLowerCase();
  Array.prototype.forEach.call(el.children,function(c){if(!c.classList.contains("card")||c.querySelector("#ir"))return;c.style.display=(!q||c.textContent.toLowerCase().indexOf(q)>-1)?"":"none"});
}

var REC={mr:null,chunks:[],blob:null,secs:0,t0:0,tm:null,stream:null,url:null};
function opts(a,sel){return a.map(function(o){return'<option value="'+esc(o[0])+'">'+esc(o[1])+'</option>'}).join("")}
function addFormHTML(){
  var ar=lang==="ar",L=function(e,a){return'<label class="mute" style="display:block;margin-top:8px">'+(ar?a:e)+'</label>'};
  var lv=[["","—"],["A1-A2",ar?"مبتدئ (A1-A2)":"Beginner (A1-A2)"],["B1",ar?"متوسط (B1)":"Intermediate (B1)"],["B2",ar?"فوق المتوسط (B2)":"Upper-intermediate (B2)"],["C1",ar?"متقدم (C1)":"Advanced (C1)"],["C2",ar?"إتقان (C2)":"Fluent (C2)"]];
  var gr=[["","—"],["Graduated",ar?"خريج":"Graduated"],["Final year",ar?"سنة التخرج":"Final-year student"],["Student",ar?"طالب":"Student"],["Not studying",ar?"غير دارس":"Not studying"]];
  var ns=[["","—"],["yes",ar?"أيوه":"Yes"],["no",ar?"لا":"No"]];
  return'<div style="margin-top:10px">'+L("Name","الاسم")+'<input id="ac_n" autocomplete="off">'+
  L("Phone","رقم الموبايل")+'<input id="ac_p" type="tel" dir="ltr" autocomplete="off"><div id="ac_dup" class="mute" style="color:#ff6b6b"></div>'+
  L("Age","السن")+'<input id="ac_a" type="number" inputmode="numeric" min="16" max="70" dir="ltr">'+
  L("Language","اللغة")+'<input value="English" disabled>'+
  L("Language level","مستوى اللغة")+'<select id="ac_l">'+opts(lv)+'</select>'+
  L("Graduation status","حالة التخرج")+'<select id="ac_g">'+opts(gr)+'</select>'+
  L("Location","المنطقة / المدينة")+'<input id="ac_c" autocomplete="off">'+
  L("Are you okay with rotational night shifts?","موافق على الشيفتات الليلية بالتناوب؟")+'<select id="ac_s">'+opts(ns)+'</select>'+
  '<p class="mute" style="margin-top:12px">'+(ar?"فويس نوت: عرّف بنفسك عشان نوزّعك على أنسب أوفر. سجّل هنا أو الصق لينك من vocaroo.com":"Voice note: introduce yourself so we can allocate you to the most suitable offer. Record here, or paste a link from vocaroo.com")+'</p>'+
  '<div id="ac_rec"></div>'+
  '<input id="ac_v" dir="ltr" placeholder="https://vocaroo.com/..." autocomplete="off" style="margin-top:6px">'+
  L("Notes (optional)","ملاحظات (اختياري)")+'<textarea id="ac_t"></textarea>'+
  '<p class="mute">'+(ar?"هيتسجّل كتقديم عام من غير أوفر معيّن.":"Saved as a general application, with no specific offer.")+'</p>'+
  '<button class="btn pri" data-act="saveadd">'+(ar?"حفظ":"Save")+'</button></div>';
}
function recReset(){try{if(REC.mr&&REC.mr.state!=="inactive"){REC.mr.onstop=null;REC.mr.stop()}}catch(x){}try{if(REC.stream)REC.stream.getTracks().forEach(function(t){t.stop()})}catch(x){}clearInterval(REC.tm);if(REC.url)URL.revokeObjectURL(REC.url);REC={mr:null,chunks:[],blob:null,secs:0,t0:0,tm:null,stream:null,url:null}}
function mmss(n){return Math.floor(n/60)+":"+("0"+(n%60)).slice(-2)}
function recUI(){
  var el=$("ac_rec");if(!el)return;var ar=lang==="ar";
  if(REC.mr&&REC.mr.state==="recording")el.innerHTML='<div class="row"><span class="ok">● '+(ar?"بيسجّل ":"Recording ")+mmss(Math.round((Date.now()-REC.t0)/1000))+'</span><button class="btn sm" data-act="recstop">'+(ar?"إيقاف":"Stop")+'</button></div>';
  else if(REC.blob){if(!REC.url)REC.url=URL.createObjectURL(REC.blob);el.innerHTML='<audio controls src="'+REC.url+'" style="width:100%"></audio><div class="row"><span class="mute">'+mmss(REC.secs)+'</span><button class="btn sm" data-act="recdel">'+(ar?"إعادة التسجيل":"Re-record")+'</button></div>'}
  else el.innerHTML='<button class="btn sm" data-act="recstart">&#127908; '+(ar?"سجّل فويس":"Record voice note")+'</button>';
}
async function recStart(){
  var ar=lang==="ar";
  if(!navigator.mediaDevices||!window.MediaRecorder){toast(ar?"المتصفح مش بيدعم التسجيل، استخدم لينك vocaroo":"Recording not supported, use a vocaroo link");return}
  try{REC.stream=await navigator.mediaDevices.getUserMedia({audio:true})}catch(x){toast(ar?"اسمح باستخدام الميكروفون":"Please allow the microphone");return}
  var mime=MediaRecorder.isTypeSupported("audio/webm")?"audio/webm":(MediaRecorder.isTypeSupported("audio/mp4")?"audio/mp4":"");
  REC.chunks=[];REC.blob=null;
  REC.mr=mime?new MediaRecorder(REC.stream,{mimeType:mime}):new MediaRecorder(REC.stream);
  REC.mr.ondataavailable=function(e){if(e.data&&e.data.size)REC.chunks.push(e.data)};
  REC.mr.onstop=function(){clearInterval(REC.tm);REC.stream.getTracks().forEach(function(t){t.stop()});REC.secs=Math.max(1,Math.round((Date.now()-REC.t0)/1000));REC.blob=new Blob(REC.chunks,{type:REC.mr.mimeType||mime||"audio/webm"});recUI()};
  REC.t0=Date.now();REC.mr.start();
  REC.tm=setInterval(function(){if(Date.now()-REC.t0>=90000){recStop();return}recUI()},500);recUI();
}
function recStop(){if(REC.mr&&REC.mr.state==="recording")REC.mr.stop()}

var CONF=[["TTC","US Telesales","Makram Ebid, Nasr City","","CoreHires"],["Total Trip Planners","Back Office","Masr El Gedida","","Menna"],["Crystal Reach","Telesales","6th of October","","Menna"],["Leadbull","Canadian Telesales [HVAC]","Zahraa El Maadi","https://maps.app.goo.gl/SKZHRHsYNo5htKDF9?g_st=aw","Menna"],["Geeky CX","Debt Settlement Sales","Sheikh Zayed","","Adventures"],["Geeky CX","English Customer Service (Inbound/Outbound)","Sheikh Zayed","","Adventures"],["Geeky CX","English Back Office (Admin work & Emails)","Sheikh Zayed","","Adventures"],["ACES","Cold-calling Telesales Agent","Abbassia, Syndicate of Applicators, 15th floor","","Hiring genius"],["TTEC","English Customer Service","Maadi Technology Park","","Mosla Pioneers"],["TTEC","Dutch Sales Exp","Maadi","","Mosla Pioneers"],["TTEC","Portuguese Sales Exp","Maadi Technology Village","https://maps.app.goo.gl/HBHLJSy4XxejTmXA8?g_st=iw","Mosla Pioneers"],["TTEC","Spanish Sales Exp","Maadi","","Mosla Pioneers"],["TTEC","French Sales Exp","Maadi","","Mosla Pioneers"],["Alorica","English US Customer Support / Airline","Sheikh Zayed","","Mosla Pioneers"],["eClerx","Customer Support","Maadi Technology Park","https://share.google/OQ5mIFnPA3ucWGBvL","Hiring genius / Mosla Pioneers"],["Geeky CX","Spanish Customer Service","Sheikh Zayed","","Adventures"],["Cxperts","Staffing Sales / Lead Generation","Mall El Boustan, Downtown/Tahrir","https://maps.app.goo.gl/EMd68voFzbBEHvuJ9","CoreHires"],["Teleperformance","English Call Center","","","Hiring genius / Mosla Pioneers"],["Teleperformance","French Technical Support – Voice (Bilingual)","City Walk","","Mosla Pioneers"],["Teleperformance","French Technical Support – Voice & Email (Bilingual)","One Kattameya","","Mosla Pioneers"],["Telephonic","French & English Bilingual Customer Service","Nasr City","","Mosla Pioneers"],["LPM","Sales Agent / Telesales","6th of October","https://maps.app.goo.gl/yA2Rra6EbGLGqBMu8?g_st=iw","Menna"],["LTS","Hotel Surveys – Outbound","El Nozha, Cairo","","Mosla Pioneers"],["LTS","Sales Agent – Inbound Vacation Packages","Sheraton-ElMatar","","Mosla Pioneers"],["Alorica","French Bilingual Customer Service","Sheikh Zayed","","Mosla Pioneers"],["Atain","English Travel Advisor – GDS","Maadi Technology Park","https://maps.app.goo.gl/fG33WfEKBPR67nd37","Mosla Pioneers"],["Atain","French Travel Advisor – GDS","Maadi Technology Park","https://maps.app.goo.gl/fG33WfEKBPR67nd37","Mosla Pioneers"],["Minister Fitness Pharma","Sales Agent","New Cairo, 1st Settlement","https://maps.app.goo.gl/4612ueGNYwJ2eiqZ7?st=ic","Mosla Pioneers"],["Vintrin Clinic","Sales Representative – Night/Overnight","Heliopolis","","Mosla Pioneers"],["WINIRIX","Appointment Setter","Nasr City","","Mosla Pioneers"],["TTEC","Italian Sales Exp","Maadi Technology Park","","Mosla Pioneers"],["UCC","Call Center Agent – US Account","Zahraa El Maadi","https://maps.app.goo.gl/ZMzDEjL14QQ78UmS8","Scale hire"],["Contact Center Source","Lead Verification Agent (Sales)","Nasr City","https://share.google/MywwdbjHZ906S60dn","CoreHires"],["Dial Expert","US Financial Advisor / Closer Account","One Katameya, Cairo","",""],["Concentrix","Italian Account (Morning Shift)","Online interview","",""],["Concentrix","Spanish Account – Amazon","6th of October","",""],["Concentrix","HSBC Account","Online interview (work location: Smart Village)","",""],["Concentrix","Vodafone Account (Morning Shift)","Online interview (work location: 6th of October)","",""],["Concentrix","Walmart Account (Morning Shift)","Online interview (work location: New Cairo & 6th of October)","",""],["Concentrix","Dutch Account (Morning Shift)","Online interview (work location: New Cairo)","",""],["Concentrix","German Account – Online Shopping (Fixed Morning Shift)","New Cairo","",""]];
function confMsg(a){
  var co=sdN(a.job_company),ti=sdN(a.job_title),hit=null;
  CONF.forEach(function(x){if(!hit&&sdN(x[0])===co&&sdN(x[1])===ti)hit=x});
  var offer=hit?hit[0]+" – "+hit[1]:[a.job_company,a.job_title].filter(Boolean).join(" – ");
  var iv=a.interview_at?new Date(a.interview_at):null,tz={timeZone:"Africa/Cairo"};
  var date=iv?iv.toLocaleDateString("en-GB",{timeZone:"Africa/Cairo",weekday:"long",day:"numeric",month:"long"}):"____";
  var time=iv?iv.toLocaleTimeString("en-US",{timeZone:"Africa/Cairo",hour:"numeric",minute:"2-digit"}):"____";
  var t="*Hello 👋🏻*\n\nHope you’re doing great! This is *"+S.me.full_name+"*, HR Recruiter at *Apex Recruitment Agency*. 🩶\n\n";
  t+="Your interview"+(offer?" for *"+offer+"*":"")+" is scheduled for:\n\n📅 *Date:* "+date+"\n⏰ *Time:* "+time+"\n";
  if(hit&&hit[2])t+="📍 *Location:* "+hit[2]+"\n";
  if(hit&&hit[3])t+="\n🗺️ *Google Maps:* "+hit[3]+"\n";
  t+="\n*Just let me know that you’ll be able to make it by replying “Confirmed 👍” 😊*\n\n";
  if(hit&&hit[4])t+="Also, please mention that you were recruited by *“"+hit[4]+"”* and make sure to write it on the application.\n\n";
  t+="And if anything comes up or you need to reschedule, feel free to let me know.";
  return t;
}
function watConf(id){var a=findCand(id);if(!a)return;window.open("https://wa.me/"+waNum(a.phone)+"?text="+encodeURIComponent(confMsg(a)),"_blank")}
function watHTML(a){var ar=lang==="ar";return'<div class="card" style="margin-top:6px"><div class="mute">'+(ar?"اختار رسالة وتتفتح على واتساب:":"Pick a message to open in WhatsApp:")+'</div><div class="row" style="flex-wrap:wrap;margin-top:6px;gap:6px"><button class="btn sm pri" data-wconf="'+a.id+'">&#9989; Confirmation</button>'+(S.tpl||[]).map(function(t,i){return'<button class="btn sm" data-wsend="'+i+'" data-wid="'+a.id+'">'+esc(t.title)+'</button>'}).join("")+'</div></div>'}
function watSend(i,id){var a=findCand(id);if(!a||!S.tpl[i])return;var vals={name:a.full_name,offer:[a.job_company,a.job_title].filter(Boolean).join(" · "),time:a.interview_at?new Date(a.interview_at).toLocaleString("ar-EG",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}):"",recruiter:S.me.full_name};
  var tx=S.tpl[i].body.replace(/\{(\w+)\}/g,function(m,k){return vals[k]!=null?vals[k]:m});window.open("https://wa.me/"+waNum(a.phone)+"?text="+encodeURIComponent(tx),"_blank")}
function findCand(id){return S.apps.find(function(x){return x.id===id})||(S.vq||[]).find(function(x){return x.id===id})||null}
function ncid(n){if(n.app_id&&findCand(n.app_id))return n.app_id;var m=S.apps.filter(function(x){return x.full_name===n.cand_name});return m.length===1?m[0].id:""}
function loadNotes(id){sb.from("candidate_notes").select("*").eq("app_id",id).order("created_at",{ascending:false}).limit(100).then(function(r){S.cn=S.cn||{};S.cn[id]=r.data||[];if(S.cand===id)render()},function(){})}
function cnHTML(a){
  var ar=lang==='ar',L=(S.cn||{})[a.id],full=S.apps.find(function(x){return x.id===a.id});
  var fv=full&&full.followup_at?ivVal(full.followup_at):'';
  var h='<div class="card"><div class="name" style="font-size:16px">&#128221; '+(ar?'السجل والمتابعة':'Timeline & follow-up')+'</div>'+
   '<label class="mute" style="display:block;margin-top:8px">'+(ar?'ذكّرني بالمتابعة في':'Remind me to follow up at')+'</label><input type="datetime-local" data-fu="'+a.id+'" value="'+fv+'" dir="ltr" style="width:100%">'+
   '<textarea id="cn_t" placeholder="'+(ar?'اكتب ملاحظة (مكالمة، رد المرشح…)':'Add a note (call, reply…)')+'" style="margin-top:8px"></textarea><div style="margin-top:6px"><button class="btn sm" data-act="cnadd" data-id="'+a.id+'">'+(ar?'إضافة':'Add')+'</button></div>';
  if(!L)return h+'<p class="mute">...</p></div>';
  if(!L.length)return h+'<p class="mute">'+(ar?'مفيش حاجة لسه.':'Nothing yet.')+'</p></div>';
  return h+L.map(function(n){var st=n.kind==='status';return'<div style="border-top:1px dashed var(--bd);padding:6px 0"><div class="mute">'+esc(n.author_name||'')+' · '+fmt(n.created_at)+(n.kind==='call'?' · '+(ar?'اتصال':'Call'):'')+'</div><div'+(st?' class="mute"':'')+' style="white-space:pre-wrap">'+(st?'&#128260; ':'')+esc(n.body)+'</div>'+((n.kind==='note'||n.kind==='call')&&(n.author_id===S.me.id||isBoss())?'<button class="btn sm" data-cndel="'+n.id+'" data-cn="'+a.id+'" style="color:#ff6b6b;margin-top:4px">&#10005;</button>':'')+'</div>'}).join('')+'</div>'}
function openCand(id){S.candScroll=window.scrollY;S.cand=id;loadNotes(id);try{history.pushState({c:id},"","#cand="+id)}catch(x){}render();window.scrollTo(0,0)}
function cpReasonLabel(c){var ar=lang==="ar",m={language:ar?"اللغة":"Language level",experience:ar?"الخبرة":"Experience",location:ar?"المكان":"Location",dates:ar?"المواعيد":"Dates",not_suitable:ar?"مش مناسب":"Not suitable",other:ar?"غيره":"Other"};return m[c]||c}
async function cpLoad(){if(S.cp.busy)return;S.cp.busy=true;try{var r=await sb.rpc("portal_decisions");S.cp.rows=(r.data&&r.data.length)?r.data:[];S.cp.err=r.error?r.error.message:""}catch(e){S.cp.rows=[]}S.cp.busy=false;if(S.tab==="cp")cpRender()}
/* ===== Bring 10: recruiter referral rewards panel ===== */
function rrBase(){return base()+"join?rr="+esc(S.me.ref_code||"");}
function rrOpen(){window.open(rrBase(),"_blank","noopener")}
function rrCopy(){copy(rrBase());toast(ar?"اتنسخ لينك التجنيد":"Recruit link copied")}
function rrWa(){
  var ar=lang==="ar";
  var txt=ar?"انضموا لفريق ريكروترز ايجينسي Apex واستخدموا لينكك الخاص:\n"+rrBase()+"\nمكافأة على كل تعيين مؤكد بعد فترة الضمان.":"Join Apex recruiter team using your personal link:\n"+rrBase()+"\nReward for every confirmed hire after the guarantee period.";
  window.open("https://wa.me/?text="+encodeURIComponent(txt),"_blank","noopener")}
async function rrData(){
  var r=await Promise.all([
    sb.rpc("recruit_stats",{p_sponsor:S.me.id}),
    sb.rpc("recruit_rewards_named",{p_sponsor:S.me.id}),
    sb.from("reward_settings").select("amount,max_monthly_recruits,note").eq("id",1).maybeSingle()]);
  return {stats:r[0].data||{},rewards:r[1].data||[],settings:(r[2].data||{amount:0,max_monthly_recruits:0,note:""})};
}
async function rrRender(){
  var el=$("list");if(!el)return;var ar=lang==="ar";
  var d=await rrData();
  var st=d.stats,rc=d.rewards,se=d.settings,me=S.me;
  var owner=me.role==="owner"||me.role==="admin";
  var h='<div class="card"><div class="name">&#129309; '+(ar?"أحضر 10 — مكافآت تجنيد الريكروترز":"Bring 10 — Recruiter referral rewards")+'</div>';
  h+='<div class="mute" style="margin-top:6px">'+(ar?"لينك التجنيد الخاص بك (كل من يسجل من خلاله يُحسب لك مجنّد):":"Your recruit link (everyone who signs up through it counts as your recruit):")+'</div>';
  h+='<div class="row" style="margin-top:6px;flex-wrap:wrap;gap:8px"><div class="link" style="flex:1;min-width:240px">'+esc(rrBase())+'</div>'+
    '<button class="btn sm pri" data-act="rrcopy">&#128203; '+ar?"نسخ":"Copy"+'</button>'+
    '<button class="btn sm" data-act="rrwa">&#128172; '+ar?"واتساب":"WhatsApp"+'</button></div>';
  h+='<div class="kpis" style="margin-top:10px"><div class="kpi"><b>'+(st.total||0)+'</b><span>'+ar?"مجنّدون":"Recruits"+'</span></div><div class="kpi"><b>'+(st.first_hires||0)+'</b><span>'+ar?"أول تعيين":"First hires"+'</span></div><div class="kpi"><b>'+(st.pending||0)+'</b><span>'+ar?"معلقة":"Pending"+'</span></div><div class="kpi"><b>'+(st.earned||0)+'</b><span>'+ar?"مستحقة":"Earned"+'</span></div></div>';
  h+='<div style="margin-top:10px"><b>'+ar?"المكافآت":"Rewards"+'</b></div>';
  if(!rc.length)h+='<p class="mute" style="margin-top:6px">'+ar?"مفيش مكافآت لسه.":"No rewards yet."+'</p>';
  else{
    h+='<table style="width:100%;border-collapse:collapse;font-size:14px"><thead><tr style="text-align:start"><th>'+ar?"تاريخ":"Date"+'</th><th>'+ar?"المجنّد":"Recruit"+'</th><th>'+ar?"الحالة":"Status"+'</th><th>'+ar?"المبلغ":"Amount"+'</th></tr></thead><tbody>';
    rc.forEach(function(r){
      var stt=ar?(r.status==="earned"?"مستحقة":(r.status==="paid"?"مدفوعة":(r.status==="cancelled"?"ملغاة":"قيد الانتظار"))):r.status;
      h+='<tr><td style="padding:6px 4px">'+fmt(r.created_at||'')+'</td><td style="padding:6px 4px">'+esc(r.recruit_name||'')+'</td><td style="padding:6px 4px"><span class="pill '+(r.status==="paid"?"ok":(r.status==="earned"?"warn":""))+'">'+stt+'</span></td><td style="padding:6px 4px;text-align:end">'+(r.amount||0)+' EGP</td></tr>';
    });
    h+='</tbody></table>';
  }
  if(owner){
    h+='<div style="margin-top:14px"><hr style="border:none;border-top:1px solid var(--line);margin:8px 0"><div class="name">'+ar?"تعديل إعدادات المكافآت (المالك فقط)":"Edit reward settings (owner only)"+'</div>'+
      '<label class="mute" style="margin-top:6px;display:block">'+ar?"المبلغ للمجنّد الواحد (جنيه مصري)":"Amount per recruit (EGP)"+'</label><input id="rr_amt" type="number" value="'+(se.amount||0)+'" style="width:140px;margin-top:4px">'+
      '<label class="mute" style="margin-top:10px;display:block">'+ar?"الحد الأقصى للمجنّدين في الشهر (صفر = بدون حد)":"Max recruits per month (0 = unlimited)"+'</label><input id="rr_cap" type="number" value="'+(se.max_monthly_recruits||0)+'" style="width:140px;margin-top:4px">'+
      '<button class="btn sm pri" data-act="rrsave" style="margin-top:10px">'+ar?"حفظ":"Save"+'</button><p class="hint" style="margin-top:6px">'+ar?"لا تظهر أرقام الدخل على أي صفحة عامة.":"Income figures are never shown on public pages."+'</p></div>';
  }
  h+='</div>';el.innerHTML=h;
  document.querySelectorAll("[data-act=rrcopy]").forEach(function(b){b.addEventListener("click",rrCopy)});
  document.querySelectorAll("[data-act=rrwa]").forEach(function(b){b.addEventListener("click",rrWa)});
  var bs=document.querySelectorAll("[data-act=rrsave]");if(bs.length)bs[0].addEventListener("click",async function(){
    var amt=+($("rr_amt")||{}).value||0,cap=+($("rr_cap")||{}).value||0;
    var r=await sb.rpc("save_reward_settings",{p_amount:amt,p_max_monthly:cap});
    if(r.error){toast(r.error.message);return}toast(ar?"اتحفظت الإعدادات":"Settings saved");rrRender();
  });
}
function cpRender(){
  var el=$("list");if(!el)return;var ar=lang==="ar",h="";
  if(S.cp.err)h+='<div class="mute" style="color:#ff8a80;margin-top:6px">'+esc(S.cp.err)+'</div>';
  h+='<div class="card"><div class="name">'+(ar?"بوابة العميل":"Client Portal")+'</div><div class="mute" style="margin-top:4px">'+(ar?"ردود العملاء على المرشحين المتشاركين (قبول/رفض/حفظ).":"Client decisions on shared candidates (Accept/Reject/Hold).")+'</div>';
  if(S.cp.rows&&S.cp.rows.length){
    S.cp.rows.forEach(function(c){
      var s=c.decision||"pending",rc=c.reason_code||"",rt=c.reason_text||"",cname=c.candidate_name||c.name||"-";
      var lbl=ar?(s==="accepted"?"قبول":(s==="rejected"?"رفض":"حفظ")):(s==="accepted"?"Accept":(s==="rejected"?"Reject":"Hold"));
      h+='<div class="card" style="margin-top:8px"><div style="display:flex;justify-content:space-between;gap:10px"><b style="flex:1">'+esc(cname)+'</b><span class="decision-chip '+(s==="accepted"?"acc":(s==="rejected")?"rej":"hold")+'">'+lbl+'</span></div>';
      h+='<div class="mu" style="margin-top:4px">'+esc(c.job||"")+' · '+esc(c.company||"")+'</div>';
      if(rc||rt){h+='<div class="mu" style="margin-top:4px">'+esc(cpReasonLabel(rc))+(rt?" — "+esc(rt):"")+'</div>';}
      h+='<div class="mu" style="margin-top:4px">'+(c.decided_at?fmt(c.decided_at):"")+'</div>';
      h+='</div>';
    });
  }else{h+='<p class="mute">'+(ar?"مفيش ردود لسه":"No client decisions yet")+'</p>';}
  el.innerHTML=h
}

function acadRender(){
  var ar=lang==="ar",h='',me=S.me;
  h+='<div class="card" style="padding:24px;"><div class="name">&#127891; '+(ar?'الأكاديمية':'Academy')+'</div>';
  h+='<div class="mute" style="margin-top:8px">'+(ar?'جاري التحميل...':'Loading...')+'</div></div>';
  document.getElementById('list').innerHTML=h;
  // Mock data simulation:
  setTimeout(()=>{
    var h2='<div class="card"><div class="name">'+(ar?'مرحباً بك في أكاديمية إيجينسي':'Welcome to Apex Academy')+'</div>';
    h2+='<p class="mute">'+(ar?'الدروس والكورسات هتظهر هنا.':'Courses and lessons will appear here.')+'</p>';
    h2+='<div class="acts"><button class="btn pri" data-act="academyStart">'+(ar?'ابدأ التدريب':'Start Training')+'</button></div></div>';
    document.getElementById('list').innerHTML=h2;
  }, 500);
}
