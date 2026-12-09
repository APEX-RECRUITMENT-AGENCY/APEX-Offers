async function boot(){
  if(!sb){render();return}
  var r=await sb.auth.getSession();S.session=r.data.session;S.me=null;
  if(S.session){
    var p=await sb.from("profiles").select("*").eq("id",S.session.user.id).maybeSingle();
    S.me=p.data;if(S.me){await loadData();S.tab="home";if(/#voice|tab=vr/.test(location.hash+location.search)&&isRev())S.tab="vr";if(/#links/.test(location.hash))S.tab="jl";var cm=/#cand=([\w-]+)/.exec(location.hash);if(cm&&findCand(cm[1]))S.cand=cm[1]}
  }
  render();
}
async function loadData(){
  var a=await Promise.all([
    sb.from("profiles").select("*").order("created_at"),
    sb.from("applications").select("*").order("created_at",{ascending:false}).limit(1000),
    INV[S.me.role].length?sb.from("invite_codes").select("*").order("created_at",{ascending:false}).limit(200):Promise.resolve({data:[]})]);
  S.team=a[0].data||[];S.apps=a[1].data||[];S.invites=a[2].data||[];
  S.pd={};try{var pdr=await sb.from("profile_details").select("*");(pdr.data||[]).forEach(function(x){S.pd[x.user_id]=x})}catch(e){}
  var nr=await sb.from("notifications").select("*").order("created_at",{ascending:false}).limit(60);S.notifs=nr.data||[];
  try{var tr0=await sb.from("msg_templates").select("*").order("sort");S.tpl=tr0.data||[]}catch(e){S.tpl=[]}
  try{var sf0=await sb.from("saved_filters").select("*").order("created_at");S.sf=sf0.data||[]}catch(e){S.sf=[]}
  await loadAnns();await loadVQ();await loadPQ();await loadPD();loadSdOff().then(function(){if(S.cand)loadNotes(S.cand)});loadTOff();startPoll();
  try{sb.rpc("followup_count").then(function(r){if(!r.error&&(r.data||0)!==(S.fuc||0)){S.fuc=r.data||0;render()}})}catch(e){}
}
var pollT=null;
function canDis(p){var m=S.me.role;if(!p||p.id===S.me.id||p.role==="owner")return false;if(m==="owner")return true;return RANK[p.role]>RANK[m]&&m!=="recruiter"}
function isTop(){return isBoss()}
function isBoss(){return!!S.me&&(S.me.role==="owner"||S.me.role==="admin")}
function ownerId(){var o=S.team.find(function(x){return x.role==="owner"});return o?o.id:S.me.id}
function isRev(){return isBoss()||(!!S.me&&S.me.can_review===true)}
function canAnn(){return!!S.me&&(S.me.role==="owner"||S.me.role==="admin")}
async function loadAnns(){var r=await sb.from("announcements").select("*").order("created_at",{ascending:false}).limit(100);if(!r.error&&r.data)S.anns=r.data}
function annHTML(){
  var ar=lang==="ar",h='';
  if(canAnn())h+='<div class="card"><div class="name">&#128226; '+(ar?"خبر جديد لكل الفريق":"New announcement to everyone")+'</div><label class="mute">'+(ar?"العنوان":"Title")+'</label><input id="an_t" maxlength="120"><label class="mute">'+(ar?"الخبر":"Message")+'</label><textarea id="an_b" rows="4" maxlength="3000"></textarea><button class="btn pri" style="margin-top:10px" data-anpost="1">'+(ar?"انشر وابعت إشعار للكل":"Post and notify everyone")+'</button></div>';
  if(!S.anns.length)return h+'<p class="mute">'+(ar?"مفيش أخبار لسه.":"No announcements yet.")+'</p>';
  S.anns.forEach(function(a){
    h+='<div class="card"><div class="row"><span class="name" style="flex:1">&#128226; '+esc(a.title)+'</span><span class="mute">'+fmt(a.created_at)+'</span></div><div style="margin-top:6px;white-space:pre-wrap">'+esc(a.body)+'</div><div class="row" style="margin-top:8px"><span class="mute" style="flex:1">'+esc(a.author_name||"")+'</span>'+(canAnn()?'<button class="btn sm" data-anpin="'+a.id+'">&#128204; '+(a.pinned?(lang==="ar"?"إلغاء التثبيت":"Unpin"):(lang==="ar"?"تثبيت":"Pin"))+'</button> <button class="btn sm" data-andel="'+a.id+'" style="color:#ff6b6b">&#128465;</button>':'')+'</div></div>';
  });
  return h;
}
async function loadVQ(){if(!isRev()){S.vq=[];return}var r=await sb.rpc("voice_queue");if(!r.error&&r.data)S.vq=r.data}
function unreadN(){return S.notifs.filter(function(n){return!n.read}).length}
function setNtCount(){var e=$("ntc");if(e){e.textContent=unreadN()?unreadN():"";var bt=$("bellb");if(bt){bt.classList.toggle("has",!!unreadN());bt.classList.toggle("on",S.tab==="nt")}}document.title=(unreadN()?"("+unreadN()+") ":"")+"Apex Team"}
function startPoll(){
  if(pollT)return;
  pollT=setInterval(async function(){
    if(!S.me||document.hidden)return;
    var r=await sb.from("notifications").select("*").order("created_at",{ascending:false}).limit(60);
    if(r.error||!r.data)return;
    var old={};S.notifs.forEach(function(n){old[n.id]=1});
    var fresh=r.data.filter(function(n){return!old[n.id]&&!n.read});
    S.notifs=r.data;
    if(fresh.length){
      var f=fresh[0];toast("\ud83d\udd14 "+nTitle(f));
      try{if(window.Notification&&Notification.permission==="granted")new Notification("Apex",{body:nTitle(f)})}catch(e){}
      if(S.tab==="nt")renderList();
    }
    setNtCount();
  },20000);
}
function vlabel(k){var ar=lang==="ar",m={pending:ar?"في الانتظار":"Pending",accepted:ar?"مقبول":"Accepted",rejected:ar?"مرفوض":"Rejected",repeat:ar?"إعادة":"Repeat",dup_lang:ar?"تكرار ولغة معلّقة":"Duplicate and language pending",duplicate:ar?"مكرر":"Duplicate",lang_pending:ar?"لغة معلّقة":"Language pending",awaiting_client:ar?"مستني تأكيد العميل":"Awaiting client validation"};return m[k]||k}
function nTitle(n){var ar=lang==="ar",k=n.kind;if(k&&k.indexOf("st_")===0){var sk=k.slice(3);return(SI[sk]||"\ud83d\udd14")+" "+(ar?"حالة ":"Status of ")+(n.cand_name||"")+": "+(T("st")[sk]||sk)}if(k==="announcement")return"\ud83d\udce2 "+(n.cand_name||"");return(k==="accepted"?"\u2705 ":k==="rejected"?"\u274c ":(k==="dup_lang"||k==="lang_pending"||k==="awaiting_client")?"\u23f3 ":"\ud83d\udd01 ")+(ar?"الفويس نوت بتاع ":"Voice note of ")+(n.cand_name||"")+": "+vlabel(k)}
function voiceBtn1(a,lbl){var ar=lang==="ar";if(a.voice_link&&/^https:\/\/(www\.)?(vocaroo\.com|voca\.ro)\//i.test(a.voice_link))return'<a class="btn sm" href="'+esc(a.voice_link)+'" target="_blank" rel="noopener noreferrer">&#127908; '+(ar?"افتح لينك Vocaroo":"Open Vocaroo link")+'</a>';if(a.voice_path)return'<button class="btn sm" data-voice="'+esc(a.voice_path)+'" data-vid="'+a.id+'">&#127908; '+lbl+(a.voice_secs?" ("+a.voice_secs+"s)":"")+'</button> <button class="btn sm" data-pdl="'+esc(a.voice_path)+'">&#11015; '+(ar?"تحميل":"Download")+'</button>';return''}
function voiceBtn(a,lbl){var h=voiceBtn1(a,lbl);if(!(a.voice_path2||a.voice_link2))return h;var ar=lang==="ar",L=a.voice_lang||"2",b2;
  if(a.voice_link2&&/^https:\/\/(www\.)?(vocaroo\.com|voca\.ro)\//i.test(a.voice_link2))b2='<a class="btn sm" href="'+esc(a.voice_link2)+'" target="_blank" rel="noopener noreferrer">&#127908; '+esc(L)+' Vocaroo</a>';
  else b2='<button class="btn sm" data-voice="'+esc(a.voice_path2)+'" data-vid="'+a.id+'_2">&#127908; '+esc(L)+'</button> <button class="btn sm" data-pdl="'+esc(a.voice_path2)+'">&#11015; '+esc(L)+'</button>';
  return h+'<div class="row" id="v_'+a.id+'_2" style="width:100%;margin-top:6px">'+b2+'</div>'}
function aiBox(a){
  var ar=lang==="ar";
  if(!a.voice_path)return'';
  if(a.ai_status==="done"){
    var d=a.ai_detail||{},rc={accept:ar?"يُنصح بالقبول":"Suggest accept",review:ar?"محتاج مراجعتك":"Needs your review",reject:ar?"يُنصح بالرفض":"Suggest reject"},ic=a.ai_reco==="accept"?"\ud83d\udfe2":a.ai_reco==="reject"?"\ud83d\udd34":"\ud83d\udfe1";
    return'<div class="mute" style="margin:8px 0;padding:8px;border:1px solid var(--line);border-radius:10px">'+ic+' <b>\ud83e\udd16 '+esc(a.ai_level||"")+' \u00b7 '+(a.ai_score||0)+'/100 \u00b7 '+(rc[a.ai_reco]||"")+'</b>'+
      '<div>'+esc(a.ai_summary||"")+'</div>'+
      '<div>'+(ar?"طلاقة ":"Fluency ")+(d.fluency||"-")+' \u00b7 '+(ar?"نطق ":"Pron. ")+(d.pronunciation||"-")+' \u00b7 '+(ar?"قواعد ":"Grammar ")+(d.grammar_vocab||"-")+' \u00b7 '+(ar?"وضوح ":"Clarity ")+(d.clarity||"-")+'</div>'+
      ((d.flags&&d.flags.length)?'<div>\u26a0\ufe0f '+esc(d.flags.join(", "))+'</div>':'')+
      (d.main_language?'<div>\ud83d\udde3\ufe0f '+esc(d.main_language)+((d.other_languages&&d.other_languages.length)?' \u00b7 '+esc(d.other_languages.map(function(o){return o.language+" "+o.cefr}).join(", ")):'')+'</div>':'')+
      (d.transcript?'<details style="margin-top:6px"><summary>'+(ar?"النص المفرّغ":"Transcript")+'</summary><div dir="auto" style="white-space:pre-wrap;margin-top:4px">'+esc(d.transcript)+'</div></details>':'')+'</div>'}
  if(a.ai_status==="error")return'<div class="mute" style="margin:8px 0">\u26a0\ufe0f '+(ar?"التقييم التلقائي فشل: ":"AI evaluation failed: ")+esc(a.ai_summary||"")+' <button class="btn sm" data-aiev="'+a.id+'">'+(ar?"جرّب تاني":"Retry")+'</button></div>';
  return'<div class="mute" style="margin:8px 0">\ud83e\udd16 '+(ar?"جاري التقييم التلقائي...":"AI evaluation running...")+'</div>'}
async function errTxt(e){var c=e&&e.context&&e.context.status,d="";try{if(e&&e.context&&e.context.json){var j=await e.context.json();d=j&&(j.error||j.message||j.msg)||""}}catch(x){}return (c?"HTTP "+c+" ":"")+String(d||(e&&e.message)||e||"error").slice(0,160)}
async function autoEval(){
  if(S.aiBusy||!sb||!isRev())return;
  var todo=(S.vq||[]).filter(function(a){return a.voice_path&&!a.ai_status&&(a.voice_status||"pending")==="pending"&&!(S.aiTried||{})[a.id]}).slice(0,3);
  if(!todo.length)return;
  S.aiBusy=true;S.aiTried=S.aiTried||{};S.aiFail=S.aiFail||{};
  for(var i=0;i<todo.length;i++){S.aiTried[todo[i].id]=1;var fr=null;try{fr=await sb.functions.invoke("evaluate-voice",{body:{app_id:todo[i].id}})}catch(e){fr={error:e}}if(fr&&fr.error)S.aiFail[todo[i].id]=await errTxt(fr.error)}
  S.aiBusy=false;await loadVQ();(S.vq||[]).forEach(function(a){if(S.aiFail[a.id]&&!a.ai_status){a.ai_status="error";a.ai_summary=S.aiFail[a.id]}});if(S.tab==="vr")renderList();autoEval()}
async function loadPQ(){if(!S.me||S.me.role!=="owner"){S.pq=[];return}var r=await sb.rpc("panel_queue");if(!r.error&&r.data)S.pq=r.data}
function pvHTML(a){var ar=lang==="ar";
  if(a.voice_path2||a.voice_link2){var L=a.voice_lang||"2",x2=a.voice_link2?'<a class="btn sm" href="'+esc(a.voice_link2)+'" target="_blank" rel="noopener noreferrer">&#127908; '+esc(L)+' Vocaroo</a>':'<button class="btn sm" data-pdl="'+esc(a.voice_path2)+'">&#11015; '+esc(L)+'</button>';return pvHTML1(a)+'<div class="row" style="margin-top:6px">'+x2+'</div>'}
  return pvHTML1(a)}
function pvHTML1(a){var ar=lang==="ar";
  if(a.voice_link)return'<div class="row" style="margin-top:8px"><a class="btn sm" href="'+esc(a.voice_link)+'" target="_blank" rel="noopener noreferrer">&#127908; '+(ar?"لينك Vocaroo":"Vocaroo link")+'</a></div>';
  if(!a.voice_path)return'';
  return'<div style="margin-top:8px"><div class="row"><button class="btn sm" data-pdl="'+esc(a.voice_path)+'">&#11015; '+(ar?"نزّل الفويس":"Download audio")+'</button><a class="btn sm" href="https://vocaroo.com/" target="_blank" rel="noopener noreferrer">&#127908; '+(ar?"افتح Vocaroo":"Open Vocaroo")+'</a></div>'+
  '<div class="row" style="margin-top:6px"><input data-vlin="'+a.id+'" dir="ltr" placeholder="https://voca.ro/..." style="flex:1;min-width:0"><button class="btn sm pri" data-vls="'+a.id+'">'+(ar?"حفظ":"Save")+'</button></div></div>'}
function plabel(k){var ar=lang==="ar",m={pending:ar?"لسه متضافش":"Not added yet",missing:ar?"لسه ناقص تفاصيل":"Missing details",added:ar?"Added \u2705":"Added \u2705"};return m[k]||k}

function canPanel(){return !!S.me&&(S.me.role==="owner"||S.me.can_panel===true)}
async function loadPD(){if(!canPanel()){S.pd=[];return}var r=await sb.rpc("panel_daily");if(!r.error&&r.data)S.pd=r.data}
function dKey(d){return String(d).slice(0,10)}
function dToday(){return new Date().toLocaleDateString("en-CA",{timeZone:"Africa/Cairo"})}
function dTodayCnt(){var t=dToday(),n=0;(S.pd||[]).forEach(function(r){if(dKey(r.day)===t)n+=Number(r.cnt)});return n}
function dailyHTML(){
  var ar=lang==="ar",list=S.pd||[],t=dToday(),days={},order=[];
  list.forEach(function(r){var k=dKey(r.day);if(!days[k]){days[k]=[];order.push(k)}days[k].push(r)});
  if(!order.length)return"<p class=\"mute\">"+(ar?"لسه محدش اتعمله كل الداتا.":"Nobody has had All the data done yet.")+"</p>";
  var h="";
  order.forEach(function(k){
    var tot=0;days[k].forEach(function(r){tot+=Number(r.cnt)});
    h+="<div class=\"card\"><div class=\"row\"><span class=\"name\" style=\"flex:1\">"+(k===t?(ar?"النهاردة":"Today"):esc(k))+"</span><span class=\"badge\">"+tot+" "+(ar?"شخص":"people")+"</span></div>";
    days[k].forEach(function(r){
      h+="<div class=\"row\" style=\"margin-top:8px\"><div style=\"flex:1\"><b>"+esc((r.job_company||"")+(r.job_title?" · "+r.job_title:"")||(ar?"تقديم عام":"General application"))+"</b> <span class=\"mute\">× "+r.cnt+"</span><div class=\"mute\">"+esc(r.names||"")+"</div></div>"+
      (S.me.role==="owner"?"<button class=\"btn sm\" data-pdh=\""+k+"\" data-pdc=\""+esc(r.job_company||"")+"\" data-pdt=\""+esc(r.job_title||"")+"\">&#128465; "+(ar?"مسح":"Delete")+"</button>":"")+"</div>";
    });
    h+="</div>";
  });
  return h}
function panelHTML(){
  var ar=lang==="ar",list=(S.pq||[]).slice(),cnt={};
  list.forEach(function(a){var k=a.panel_status||"pending";cnt[k]=(cnt[k]||0)+1});
  var h='<div class="chips">'+["pending","missing","added"].map(function(k){return'<button class="chip'+(S.pf===k?" on":"")+'" data-pf="'+k+'">'+plabel(k)+' '+(cnt[k]||0)+'</button>'}).join("")+'</div>';
  var rows=list.filter(function(a){return(a.panel_status||"pending")===S.pf});
  if(!rows.length)return h+'<p class="mute">'+(ar?"مفيش حد هنا.":"Nobody here.")+'</p>';
  rows.forEach(function(a){
    h+='<div class="card"><div class="row"><span class="name" style="flex:1">'+esc(a.full_name)+'</span><span class="mute">'+fmt(a.voice_reviewed_at)+'</span></div>'+
    '<div class="mute">'+esc(a.job_company||"")+' · '+esc(a.job_title||"")+'</div>'+
    '<div class="mute">&#128222; '+esc(a.phone||"")+' · '+(ar?"الريكروتر: ":"Recruiter: ")+esc(a.recruiter_name||(ar?"غير معيّن":"Unassigned"))+'</div>'+
    pvHTML(a)+'<div class="row" style="margin-top:8px">'+["added","missing","pending"].map(function(k){return'<button class="btn sm'+((a.panel_status||"pending")===k?" on":"")+'" data-pst="'+k+'" data-pid="'+a.id+'">'+plabel(k)+'</button>'}).join("")+'</div></div>';
  });
  return h}
function voiceHTML(){
  var ar=lang==="ar",list=(S.vq||[]).slice(),cnt={};
  list.forEach(function(a){var vs0=a.voice_status||"pending";cnt[vs0]=(cnt[vs0]||0)+1});
  var h='<div class="chips">'+["pending","duplicate","lang_pending","awaiting_client","accepted","rejected","repeat"].concat((cnt.dup_lang||S.vf==="dup_lang")?["dup_lang"]:[]).map(function(k){return'<button class="chip'+(S.vf===k?" on":"")+'" data-vf="'+k+'">'+vlabel(k)+' '+(cnt[k]||0)+'</button>'}).join("")+'</div>';
  var rows=list.filter(function(a){return(a.voice_status||"pending")===S.vf});
  if(!rows.length)return h+'<p class="mute">'+(ar?"مفيش فويس نوت هنا.":"No voice notes here.")+'</p>';
  rows.sort(function(a,b){return S.vf==="pending"?new Date(a.created_at)-new Date(b.created_at):new Date(b.voice_reviewed_at||b.created_at)-new Date(a.voice_reviewed_at||a.created_at)});
  rows.forEach(function(a){
    h+='<div class="card"><div class="row"><span class="name lnk" data-cand="'+a.id+'" style="flex:1">'+esc(a.full_name)+'</span><span class="mute">'+fmt(a.created_at)+'</span></div>'+
    '<div class="mute">'+((a.job_company||a.job_title)?esc(a.job_company||"")+' · '+esc(a.job_title||""):(ar?"تقديم عام":"General application"))+'</div>'+
    '<div class="mute">'+(ar?"الريكروتر: ":"Recruiter: ")+'<b>'+esc(rname(a)||(ar?"غير معيّن":"Unassigned"))+'</b>'+(a.english_level?' · '+esc(a.english_level):'')+'</div>'+
    '<div class="row" style="margin:8px 0" id="v_'+a.id+'">'+voiceBtn(a,ar?"شغّل الفويس":"Play voice")+'</div>'+
    aiBox(a)+
    (a.experience?'<div class="mute">'+(ar?"الخبرة: ":"Experience: ")+esc(a.experience)+'</div>':'')+
    '<textarea data-vn="'+a.id+'" placeholder="'+(ar?"ملاحظة للريكروتر (اختياري)":"Note for the recruiter (optional)")+'" style="margin-top:8px">'+esc(a.voice_note||"")+'</textarea>'+
    '<div class="row" style="margin-top:8px"><button class="btn sm" data-vst="accepted" data-vid="'+a.id+'">&#9989; '+vlabel("accepted")+'</button><button class="btn sm" data-vst="rejected" data-vid="'+a.id+'">&#10060; '+vlabel("rejected")+'</button><button class="btn sm" data-vst="repeat" data-vid="'+a.id+'">&#128257; '+vlabel("repeat")+'</button><button class="btn sm" data-vst="duplicate" data-vid="'+a.id+'">&#128101; '+vlabel("duplicate")+'</button><button class="btn sm" data-vst="lang_pending" data-vid="'+a.id+'">&#9203; '+vlabel("lang_pending")+'</button><button class="btn sm" data-vst="awaiting_client" data-vid="'+a.id+'">&#9203; '+vlabel("awaiting_client")+'</button></div></div>';
  });
  return h;
}
function notifHTML(){
  var ar=lang==="ar",h='';
  if(window.Notification&&Notification.permission==="default")h+='<button class="btn sm" data-nperm="1" style="margin-bottom:10px">&#128276; '+(ar?"فعّل تنبيهات الجهاز":"Enable device alerts")+'</button>';
  if(!S.notifs.length)return h+'<p class="mute">'+(ar?"مفيش إشعارات.":"No notifications.")+'</p>';
  S.notifs.forEach(function(n){
    h+='<div class="card" style="'+(n.read?'':'border-color:var(--acc)')+'"><div class="row"><span class="name'+(n.kind!=="announcement"&&ncid(n)?' lnk" data-cand="'+ncid(n)+'"':'"')+' style="flex:1">'+esc(nTitle(n))+'</span><span class="mute">'+fmt(n.created_at)+'</span></div>'+
    '<div class="mute">'+esc(n.job||"")+'</div>'+(n.note?'<div style="margin-top:6px">'+esc(n.note)+'</div>':'')+
    (n.kind==="repeat"?'<div class="mute" style="margin-top:6px">'+(ar?"كلّم المرشح يسجّل فويس تاني ويقدّم من جديد.":"Ask the candidate to record again and re-apply.")+'</div>':'')+'</div>';
  });
  return h;
}
