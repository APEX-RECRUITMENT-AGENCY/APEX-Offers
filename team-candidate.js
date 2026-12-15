function closeCand(){if(history.state&&history.state.c){history.back();return}S.cand=null;try{history.replaceState(null,"",location.pathname+location.search)}catch(x){}render();window.scrollTo(0,S.candScroll||0)}
window.addEventListener("popstate",function(){var m=/#cand=([\w-]+)/.exec(location.hash);S.cand=m?m[1]:null;if(S.me){render();window.scrollTo(0,m?0:(S.candScroll||0))}});
function rfChips(){
  var cnt={};S.team.forEach(function(p){cnt[p.role]=(cnt[p.role]||0)+1});
  return'<div class="chips"><button class="chip'+(!S.rf?" on":"")+'" data-rf="">'+T("all")+' '+S.team.length+'</button>'+["owner","admin","unit_manager","team_leader","senior_recruiter","recruiter"].filter(function(r){return cnt[r]||S.rf===r}).map(function(r){return'<button class="chip rc-'+r+(S.rf===r?" on":"")+'" data-rf="'+r+'">'+rl(r)+' '+(cnt[r]||0)+'</button>'}).join("")+'</div>';
}
function chainRows(a,full,ar){
  var id=a.recruiter_id||(full&&full.recruiter_id)||"",out={},x=S.team.find(function(y){return y.id===id}),g=0;
  if(!x)return"";
  while(x&&g++<6){if(x.role==="team_leader"&&!out.tl)out.tl=x;if(x.role==="unit_manager"&&!out.um)out.um=x;x=S.team.find(function(y){return y.id===x.parent_id})}
  return kv(ar?"التيم ليدر":"Team Leader",out.tl?esc(out.tl.full_name):"\u2014")+
    kv(ar?"اليونيت مانجر":"Unit Manager",out.um?esc(out.um.full_name):"\u2014")+
    kv(ar?"اليونيت":"Unit",out.um&&out.um.unit_name?esc(out.um.unit_name):"");
}
function kv(k,v){return v?'<div class="row" style="justify-content:space-between;padding:7px 0;border-bottom:1px solid var(--line)"><span class="mute">'+k+'</span><span style="text-align:end">'+v+'</span></div>':''}

/* ===== "All the data" form: fields exactly as the Apex Panel sheet tab of the offer ===== */
var SDT={
 "Alorica":["Date","Full Name","Phone number","Email","Account"],
 "TTC":["Date","Name","Phone Number","Email","Graduation status","Age","Vocaroo Link","Site interview date"],
 "TTEC":["Site interview Date","Name","Phone Number","Email","Vocaroo Link","Age"],
 "TP":["Site date","Full Name","Phone number","ID","Language","E-mail","Graduation statues","Time"],
 "Geeky CX":["Date","Voice note Vocaro in English","Exp message","Full name","Phone number","account name","Email","Graduation Status","Age","Nationality"],
 "Geeky CX Spanish":["Date","Voice note link on Vocaro English / Script","Voice note link on Vocaro Spanish / Script","Introduction in English","Candidate previous Experience (company, title, account, period)","Full name","Phone number","Email","Graduation Status","Age","Nationality"],
 "ACES":["date","Interview Time","Full name","Phone number","Email","Location","English level","Fill out the form? yes or no","Graduation Status","Age","Nationality"],
 "eClerx":["Site date","Full Name","Phone number","Language","E-mail","Nationality","Graduation Status & Major","Time","ID"],
 "CCS":["Site interview date","Name","Phone number","Email","Account","Age","Graduation status","English level","Vocaroo link"],
 "Leadbull":["Date","Interview date","Full name","Phone number","Email","Graduation Status","Age","Nationality"],
 "UCC":["Site interview Date","Name","Phone Number","Email","Vocaroo Link","Age"],
 "LPM":["Interview date","Interview time","Full Name","Title","Phone number","Email","Graduation Status","Age","Nationality"],
 "WGS":["Date","Candidate name","phone number","email","Candidate previous Experience (company, title, account, period)","offer","Vn script link"],
 "Atain":["interview date","name","number","email","lang","Online/onsite","graduation"],
 "Cxperts":["Interview Date","Interview Time","Full name","Phone number","Exp message","Email","English level","Graduation Status","Age","Nationality"],
 "LTS":["Site Date","Name","Phone Number","Email","ID number","Grad status","account"],
 "Minister Fitness Pharma":["Site date","Name","Phone Number","email","time","Position"],
 "Telephonic":["Date","Time","Name","Number","Gmail","language"],
 "Vintrin Clinic":["Site date","Name","Phone Number","email","cv","vacaroo link","time"],
 "Winirix":["Date","Full Name","Phone Number","Email","Graduation Statues","Nationality","Age","CV + Exp message","Introduction in English"],
 "Concentrix":["Date","Name","Phone Number","Email","Account","Graduation status","Age","Vocaroo Link","Site interview date"],
 "Dial Expert":["Date","Name","Phone Number","Email","Graduation status","Age","Vocaroo Link","Exp message","Interview date"],
 "Total Trip Planners":["Date","Name","Phone Number","Email","Graduation status","Age","Vocaroo Link","Interview date"],
 "Crystal Reach":["Date","Name","Phone Number","Email","Graduation status","Age","Vocaroo Link","Interview date"]
};
function sdN(x){return String(x||"").toLowerCase().replace(/[^a-z0-9]+/g,"")}
function sdTab(a){
  var c=sdN(a.job_company),t=sdN(a.job_title);
  if(c.indexOf("geekycx")===0||c==="geeky")return t.indexOf("spanish")>=0?"Geeky CX Spanish":"Geeky CX";
  var m={ttc:"TTC",ttec:"TTEC",teleperformance:"TP",tp:"TP",alorica:"Alorica",aces:"ACES",eclerx:"eClerx",contactcentersource:"CCS",ccs:"CCS",leadbull:"Leadbull",ucc:"UCC",lpm:"LPM",winglobalsolutions:"WGS",wgs:"WGS",atain:"Atain",cxperts:"Cxperts",lts:"LTS",ministerfitnesspharma:"Minister Fitness Pharma",telephonic:"Telephonic",vintrinclinic:"Vintrin Clinic",winirix:"Winirix",concentrix:"Concentrix",dialexpert:"Dial Expert",totaltripplanners:"Total Trip Planners",crystalreach:"Crystal Reach"};
  return m[c]||null;
}
function sdDefault(label,a){
  var h=sdN(label),iv=a.interview_at?new Date(a.interview_at):null,pad=function(n){return(n<10?"0":"")+n};
  function d10(d){return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate())}
  if(/^(date|formdate)$/.test(h))return d10(new Date());
  if(/interviewdate|sitedate|siteinterviewdate/.test(h))return iv?d10(iv):"";
  if(/^(interviewtime|time)$/.test(h))return iv?(iv.getHours()%12||12)+":"+pad(iv.getMinutes())+" "+(iv.getHours()>=12?"PM":"AM"):"";
  if(/^(cv|idnumber|onlineonsite|introductioninenglish)$/.test(h))return"";
  if(/spanish/.test(h))return a.voice_link2||"";
  if(/vacaroo|vnscript/.test(h))return a.voice_link||"";
  if(/vocar|voicenote/.test(h))return a.voice_link||"";
  if(/expmessage|experience|previous/.test(h))return a.experience||"";
  if(/^(fullname|name|candidatename)$/.test(h))return a.full_name||"";
  if(/phone|^number$/.test(h))return a.phone||"";
  if(/email|gmail/.test(h))return a.email||"";
  if(/^age$/.test(h))return a.age||"";
  if(/grad/.test(h))return a.graduation||"";
  if(/englishlevel/.test(h))return a.english_level||"";
  if(/^(language|lang)$/.test(h))return a.voice_lang||"";
  if(/location/.test(h))return a.location||"";
  if(/^(account|accountname|title|position|offer)$/.test(h))return a.job_title||"";
  return"";
}
var SDOFF=[["TTC","US Telesales"],["Total Trip Planners","Back Office"],["Crystal Reach","Telesales"],["Leadbull","Canadian Telesales [HVAC]"],["Geeky CX","Debt Settlement Sales"],["Geeky CX","English Customer Service (Inbound/Outbound)"],["Geeky CX","English Back Office (Admin work & Emails)"],["ACES","Cold-calling Telesales Agent"],["TTEC","English Customer Service"],["TTEC","Dutch Sales Exp"],["TTEC","Portuguese Sales Exp"],["TTEC","Spanish Sales Exp"],["TTEC","French Sales Exp"],["Alorica","English US Customer Support / Airline"],["eClerx","Customer Support"],["Geeky CX","Spanish Customer Service"],["Cxperts","Telesales Agent"],["Teleperformance","English Call Center"],["Teleperformance","French Technical Support – Voice (Bilingual)"],["Teleperformance","French Technical Support – Voice & Email (Bilingual)"],["Telephonic","French & English Bilingual Customer Service"],["LPM","Sales Agent / Telesales"],["LTS","Hotel Surveys – Outbound"],["LTS","Sales Agent – Inbound Vacation Packages"],["Alorica","French Bilingual Customer Service"],["Atain","English Travel Advisor – GDS"],["Atain","French Travel Advisor – GDS"],["Minister Fitness Pharma","Sales Agent"],["Vintrin Clinic","Sales Representative – Night/Overnight"],["WINIRIX","Appointment Setter"],["TTEC","Italian Sales Exp"],["UCC","Call Center Agent – US Account"],["Contact Center Source","Lead Verification Agent (Sales)"],["Dial Expert","US Financial Advisor / Closer Account"],["Win Global Solutions","Solar Florida – Cold Caller (Full Time)"],["Win Global Solutions","Solar California – Cold Caller (Full Time)"],["Win Global Solutions","Solar California – Cold Caller (Part Time, 7 PM–12 AM / 12 AM–5 AM)"],["Win Global Solutions","Solar North Carolina – Cold Caller (Part Time, 4 PM–9 PM)"],["Win Global Solutions","Solar California – Cold Caller (Part Time, 9 PM–2 AM)"],["Concentrix","Italian Account (Morning Shift)"],["Concentrix","Spanish Account – Amazon"],["Concentrix","HSBC Account"],["Concentrix","Vodafone Account (Morning Shift)"],["Concentrix","Walmart Account (Morning Shift)"],["Concentrix","Dutch Account (Morning Shift)"],["Concentrix","German Account – Online Shopping (Fixed Morning Shift)"]];
function csvRows(t){var r=[],row=[],c="",q=false;for(var i=0;i<t.length;i++){var ch=t[i];if(q){if(ch==='"'){if(t[i+1]==='"'){c+='"';i++}else q=false}else c+=ch}else if(ch==='"')q=true;else if(ch===","){row.push(c);c=""}else if(ch==="\n"){row.push(c);r.push(row);row=[];c=""}else if(ch!=="\r")c+=ch}if(c!==""||row.length){row.push(c);r.push(row)}return r}
async function loadSdOff(){try{var res=await fetch("https://docs.google.com/spreadsheets/d/1HJ8X35XIMYZoDQwoOSkvjhuU7HduyXPwOR15GGMNe8c/gviz/tq?tqx=out:csv&sheet=Offers&headers=1");if(!res.ok)return;var rows=csvRows(await res.text()),out=[];rows.slice(1).forEach(function(r){if(String(r[0]||"").trim().toLowerCase()==="active"&&r[1]&&r[2])out.push([r[1].trim(),r[2].trim()])});if(out.length>5)SDOFF=out}catch(e){}}
function sdPick(a){
  var ar=lang==="ar";
  var o="<option value=\"\">"+(ar?"اختار الأوفر…":"Choose the offer…")+"</option>";
  SDOFF.forEach(function(x,i){o+="<option value=\""+i+"\">"+esc(x[0]+" · "+x[1])+"</option>"});
  return "<div class=\"card\"><div class=\"mute\">"+(ar?"تقديم عام اتقبل — اختار الأوفر ليه:":"General application accepted — assign an offer:")+"</div><select id=\"sd_offer\" style=\"margin-top:8px\">"+o+"</select><div style=\"margin-top:10px\"><button class=\"btn pri\" data-act=\"sdoffer\" data-sdid=\""+a.id+"\">"+(ar?"تأكيد الأوفر":"Assign offer")+"</button></div></div>";
}
function sdHTML(a){
  var ar=lang==="ar",tab=sdTab(a);
  if(a.status!=="accepted")return"";
  if(!a.job_company&&!a.job_title)return sdPick(a);
  if(!tab)return'<div class="card"><div class="mute">'+(ar?"مفيش شيت في الـ Panel للأوفر ده":"No Panel sheet for this offer")+'</div></div>';
  var sent=a.sheet_sent_at?'<span class="badge">'+(ar?"اتبعت للشيت":"Sent to sheet")+'</span>':"";
  var h='<div class="card"><button class="btn pri sm" data-act="sdopen">&#128221; '+(ar?"كل الداتا":"All the data")+'</button> '+sent;
  if(S.sdOpen===a.id){
    var saved=a.sheet_data||{},seen={},rows="";
    SDT[tab].forEach(function(l){
      var k=sdN(l);if(seen[k])return;seen[k]=1;
      var v=saved[l]!=null?saved[l]:sdDefault(l,a);
      rows+='<label class="mute" style="display:block;margin-top:8px">'+esc(l)+'</label><input data-sdl="'+esc(l)+'" value="'+esc(v)+'" dir="auto" autocomplete="off">';
    });
    h+='<div class="mute" style="margin-top:8px">'+(ar?"الشيت: ":"Sheet: ")+esc(tab)+'</div>'+rows+
       '<div style="margin-top:12px"><button class="btn pri" data-act="sdsave" data-sdid="'+a.id+'">'+(ar?"حفظ وإرسال للشيت":"Save and send to sheet")+'</button></div>';
  }
  return h+'</div>';
}
function candView(){
  var ar=lang==="ar",a=findCand(S.cand),full=S.apps.find(function(x){return x.id===S.cand}),
  back='<button class="btn sm" data-act="candback" style="margin-bottom:12px">'+(ar?"\u2192 رجوع":"\u2190 Back")+'</button>';
  if(!a)return back+'<p class="mute">'+T("none")+'</p>';
  var job=(a.job_company||a.job_title)?esc(a.job_company||"")+" \u00b7 "+esc(a.job_title||""):(ar?"تقديم عام":"General application");
  var h=back+'<div class="card"><div class="name" style="font-size:22px">'+esc(a.full_name)+'</div><div class="mute" style="margin-top:4px">'+fmt(a.created_at)+(a.status?' \u00b7 <span class="badge stc-'+a.status+'">'+esc(stl(a.status))+'</span>':'')+'</div>'+
  '<div class="row" style="margin-top:12px">'+(a.phone?'<a class="btn sm" href="tel:'+esc(a.phone)+'" dir="ltr">'+T("call")+' '+esc(a.phone)+'</a><a class="btn sm" target="_blank" rel="noopener" href="https://wa.me/'+waNum(a.phone)+'">'+T("wa")+'</a><button class="btn sm" data-wat="'+a.id+'">&#128172; '+(ar?"رسالة جاهزة":"Template")+'</button>'+(a.status_token?'<button class="btn sm" data-stl="'+a.id+'">&#128279; '+(ar?"ابعت لينك الحالة":"Send status link")+'</button>':''):'')+(a.email?'<a class="btn sm" href="mailto:'+esc(a.email)+'" dir="ltr">'+esc(a.email)+'</a>':'')+'</div></div>';
  if(S.wat===a.id)h+=watHTML(a);
  var nsx=a.night_shifts==="yes"?(ar?"موافق":"Yes"):a.night_shifts==="no"?(ar?"لا":"No"):"";
  var rec=rname(a)||(full&&full.recruiter_id?nameOf(full.recruiter_id):"")||(ar?"غير معيّن":"Unassigned");
  h+='<div class="card">'+kv(ar?"الأوفر":"Offer",job)+kv(ar?"الريكروتر":"Recruiter",esc(rec))+chainRows(a,full,ar)+kv(T("age"),a.age?esc(a.age):"")+kv(T("eng"),esc(a.english_level||""))+kv(T("grad"),esc(a.graduation||""))+kv(ar?"المنطقة":"Location",esc(a.location||""))+kv(ar?"شيفت ليلي":"Night shifts",nsx)+kv(ar?"ميعاد الإنترفيو":"Interview",a.interview_at?fmt(a.interview_at):"")+'</div>';
  h+=rateHTML(a,full);
  h+=warnHTML(full||a)+outcomeHTML(a)+dupHTML(full||a);
  if(a.experience)h+='<div class="card"><div class="mute">'+(ar?"الخبرة":"Experience")+'</div><div style="white-space:pre-wrap;margin-top:4px">'+esc(a.experience)+'</div></div>';
  if(a.voice_path||a.voice_link){
    h+='<div class="card"><div class="name" style="font-size:16px">&#127908; '+(ar?"الفويس نوت":"Voice note")+(a.voice_path?' <span class="badge">'+vlabel(a.voice_status||"pending")+'</span>':'')+'</div>'+
    '<div class="row" style="margin:8px 0" id="v_'+a.id+'">'+voiceBtn(a,ar?"شغّل الفويس":"Play voice")+'</div>'+
    (isRev()?aiBox(a):'')+
    (a.voice_note?'<div class="mute" style="margin-top:6px">'+esc(a.voice_note)+'</div>':'')+'</div>';
  }
  h+=sdHTML(full||a);
  if(full){
    var owner=isBoss();
    h+='<div class="card"><div class="grid2"><select data-st="'+a.id+'"'+(a.status==="hired"&&!(S.me&&S.me.role==="owner")?" disabled":"")+'>'+ST.map(function(s2){return'<option value="'+s2+'"'+(a.status===s2?" selected":"")+(s2==="hired"&&!(S.me&&S.me.role==="owner")?" disabled":"")+'>'+stl(s2)+'</option>'}).join("")+'</select>'+
    (owner?'<select data-rc="'+a.id+'"><option value="">'+T("unassigned")+'</option>'+S.team.map(function(p){return'<option value="'+p.id+'"'+(a.recruiter_id===p.id?" selected":"")+'>'+esc(p.full_name)+'</option>'}).join("")+'</select>':'<div class="mute">'+T("assign")+': '+esc(nameOf(a.recruiter_id))+'</div>')+'</div>'+
    '<label class="mute" style="display:block;margin-top:8px">'+(ar?"ميعاد الإنترفيو":"Interview date")+'</label><input type="datetime-local" data-iv="'+a.id+'" value="'+ivVal(a.interview_at)+'" dir="ltr" style="width:100%">'+
    '<textarea data-nt="'+a.id+'" placeholder="'+T("notes")+'" style="margin-top:8px">'+esc(a.notes||"")+'</textarea>'+
    (typeof vcBtn==="function"?vcBtn(a,ar):'')+
    (owner?'<div style="margin-top:8px"><button class="btn sm" data-del="'+a.id+'" style="color:#ff6b6b">&#128465; '+(ar?"حذف المرشح":"Delete candidate")+'</button></div>':'')+'</div>';
  }
  if(full)h+=cnHTML(a);
  return h;
}
function rname(a){if(a.recruiter_name)return a.recruiter_name;var id=a.recruiter_id;if(!id){var x=S.apps.find(function(y){return y.id===a.id});id=x&&x.recruiter_id}return id?nameOf(id):""}
function profHTML(){
  var ar=lang==="ar",m=(S.pd&&S.me&&S.pd[S.me.id])||{};m.full_name=S.me.full_name;m.role=S.me.role;
  function f(id,l,v,t,ex){return'<label class="mute" style="display:block;margin-top:8px">'+l+'</label><input id="'+id+'" type="'+(t||"text")+'" value="'+esc(v==null?"":v)+'" autocomplete="off" '+(ex||"")+'>'}
  return'<div class="card"><div class="name">'+esc(m.full_name||"")+' <span class="badge">'+T("ro")[m.role]+'</span></div>'+
  '<p class="mute">'+(ar?"كل الخانات اختيارية.":"All fields are optional.")+'</p>'+
  f("pf_phone",ar?"رقم الموبايل":"Phone number",m.phone,"tel",'dir="ltr"')+
  f("pf_wallet",ar?"رقم المحفظة":"Wallet number",m.wallet_number,"text",'dir="ltr" inputmode="numeric"')+
  f("pf_leader",ar?"اسم التيم ليدر":"Team leader name",m.leader_name)+
  f("pf_um",ar?"اسم اليونيت مانجر":"Unit manager name",m.unit_manager_name)+
  f("pf_mail",ar?"الإيميل":"Email",m.contact_email,"email",'dir="ltr"')+
  f("pf_age",ar?"السن":"Age",m.age,"number",'dir="ltr" inputmode="numeric" min="16" max="80"')+
  '<div style="margin-top:12px"><button class="btn pri" data-act="saveprof">'+(ar?"حفظ":"Save")+'</button></div></div>'}
function profInfo(p){if(!isBoss())return"";p=(S.pd&&S.pd[p.id])||{};var ar=lang==="ar",o=[];
  if(p.phone)o.push((ar?"موبايل: ":"Phone: ")+esc(p.phone));if(p.wallet_number)o.push((ar?"محفظة: ":"Wallet: ")+esc(p.wallet_number));
  if(p.contact_email)o.push(esc(p.contact_email));if(p.age)o.push((ar?"سن: ":"Age: ")+esc(p.age));
  if(p.leader_name)o.push((ar?"ليدر: ":"Leader: ")+esc(p.leader_name));if(p.unit_manager_name)o.push((ar?"يونيت مانجر: ":"UM: ")+esc(p.unit_manager_name));
  return o.length?'<div class="mute" dir="auto" style="margin-top:4px">'+o.join(" · ")+'</div>':''}
function ivVal(v){if(!v)return"";var d=new Date(v);if(isNaN(d))return"";var z=function(n){return("0"+n).slice(-2)};return d.getFullYear()+"-"+z(d.getMonth()+1)+"-"+z(d.getDate())+"T"+z(d.getHours())+":"+z(d.getMinutes())}
function dayOk(a){if(!S.fday)return true;var d=new Date(a.created_at),n=new Date();if(S.fday==="today")return d.toDateString()===n.toDateString();return(n-d)<=7*864e5}
function sfHTML(){var ar=lang==="ar";return'<div class="row" style="margin:0 0 10px;gap:6px;flex-wrap:wrap"><select id="sf_day" style="flex:1"><option value="">'+(ar?"كل الأيام":"All days")+'</option><option value="today"'+(S.fday==="today"?" selected":"")+'>'+(ar?"النهاردة":"Today")+'</option><option value="7"'+(S.fday==="7"?" selected":"")+'>'+(ar?"آخر ٧ أيام":"Last 7 days")+'</option></select>'+
 ((S.sf||[]).length?'<select id="sf_sel" style="flex:1"><option value="">'+(ar?"فلاتر محفوظة…":"Saved filters…")+'</option>'+S.sf.map(function(f){return'<option value="'+f.id+'">'+esc(f.name)+'</option>'}).join("")+'</select><button class="btn sm" data-act="sfdel">&#128465;</button>':'')+
 '<button class="btn sm" data-act="sfsave">&#128190; '+(ar?"احفظ الفلتر":"Save filter")+'</button></div>'}
function appsHTML(){
  var cnt={};S.apps.forEach(function(a){cnt[a.status]=(cnt[a.status]||0)+1});
  var ar9=lang==="ar",h='<div class="card"><button class="btn sm" data-act="addcand">+ '+(ar9?"إضافة مرشح":"Add candidate")+'</button>'+(S.addOpen?addFormHTML():'')+'</div>'+'<input id="q" placeholder="'+esc(T("search"))+'" value="'+esc(S.q)+'" style="margin-bottom:10px">'+sqChipsHTML()+'<div class="chips"><button class="chip'+(S.filter===""?" on":"")+'" data-f="">'+T("all")+' '+S.apps.length+'</button>';
  ST.forEach(function(s){h+='<button class="chip stc-'+s+(S.filter===s?" on":"")+'" data-f="'+s+'">'+stl(s)+' '+(cnt[s]||0)+'</button>'});
  h+='</div>'+sfHTML()+bkBar(appsList(true));
  var list=appsList();
  if(!list.length)return h+'<p class="mute">'+T("none")+'</p>';
  var owner=S.me.role==="owner",boss=isBoss();DUPM=dupMap();
  list.forEach(function(a){
    h+='<div class="card" data-id="'+a.id+'"><div class="row"><input type="checkbox" data-bk="'+a.id+'"'+(SEL[a.id]?' checked':'')+' style="width:22px;height:22px;padding:0;flex:none" aria-label="select"><span class="name lnk" data-cand="'+a.id+'" style="flex:1">'+esc(a.full_name)+wbadge(a)+'</span><span class="mute">'+fmt(a.created_at)+'</span></div>'+
    '<div class="mute">'+((a.job_company||a.job_title)?esc(a.job_company||"")+' · '+esc(a.job_title||""):(lang==="ar"?"تقديم عام":"General application"))+'</div>'+rtBadge(a)+
    '<div class="row" style="margin:8px 0"><a class="btn sm" href="tel:'+esc(a.phone)+'" dir="ltr">'+T("call")+' '+esc(a.phone)+'</a><a class="btn sm" target="_blank" rel="noopener" href="https://wa.me/'+waNum(a.phone)+'">'+T("wa")+'</a><button class="btn sm" data-wat="'+a.id+'">&#128172; '+(lang==="ar"?"رسالة جاهزة":"Template")+'</button>'+(a.status_token?'<button class="btn sm" data-stl="'+a.id+'">&#128279; '+(lang==="ar"?"لينك الحالة":"Status link")+'</button>':'')+'</div>'+(S.wat===a.id?watHTML(a):'')+
    (a.email?'<div class="mute" dir="ltr" style="text-align:start">'+esc(a.email)+'</div>':'')+(a.experience?'<div class="mute" style="margin-top:4px">'+(lang==="ar"?"الخبرة: ":"Experience: ")+esc(a.experience)+'</div>':'')+
    ((a.voice_path||a.voice_link)?'<div class="row" style="margin:8px 0" id="v_'+a.id+'">'+voiceBtn(a,lang==="ar"?"فويس نوت":"Voice note")+'<span class="badge">'+vlabel(a.voice_status||"pending")+'</span></div>':'')+
    '<div class="mute">'+(a.age?T("age")+": "+a.age+" · ":"")+(a.graduation?T("grad")+": "+esc(a.graduation)+" · ":"")+(a.english_level?T("eng")+": "+esc(a.english_level):"")+'</div>'+
    ((a.location||a.night_shifts)?'<div class="mute">'+(a.location?(lang==="ar"?"المنطقة: ":"Location: ")+esc(a.location)+" · ":"")+(a.night_shifts?(lang==="ar"?"شيفت ليلي: ":"Night shifts: ")+(a.night_shifts==="yes"?(lang==="ar"?"موافق":"Yes"):(lang==="ar"?"لا":"No")):"")+'</div>':'')+
    '<div class="grid2"><select data-st="'+a.id+'"'+(a.status==="hired"&&!(S.me&&S.me.role==="owner")?" disabled":"")+'>'+ST.map(function(s){return'<option value="'+s+'"'+(a.status===s?" selected":"")+(s==="hired"&&!(S.me&&S.me.role==="owner")?" disabled":"")+'>'+stl(s)+'</option>'}).join("")+'</select>'+
    (boss?'<select data-rc="'+a.id+'"><option value="">'+T("unassigned")+'</option>'+S.team.map(function(p){return'<option value="'+p.id+'"'+(a.recruiter_id===p.id?" selected":"")+'>'+esc(p.full_name)+'</option>'}).join("")+'</select>':'<div class="mute">'+T("assign")+': '+esc(nameOf(a.recruiter_id))+'</div>')+'</div>'+
    (owner?'<div style="margin-top:8px"><button class="btn sm" data-del="'+a.id+'" style="color:#ff6b6b">&#128465; '+(lang==="ar"?"مسح المرشح":"Delete candidate")+'</button></div>':'')+
    '<label class="mute" style="display:block;margin-top:8px">'+(lang==="ar"?"موعد الإنترفيو":"Interview date")+'</label><input type="datetime-local" data-iv="'+a.id+'" value="'+ivVal(a.interview_at)+'" dir="ltr" style="width:100%">'+
    '<textarea data-nt="'+a.id+'" placeholder="'+T("notes")+'" style="margin-top:8px">'+esc(a.notes||"")+'</textarea>'+(typeof vcBtn==="function"?vcBtn(a,lang==="ar"):'')+'</div>';
  });
  return h;
}
function unitsHTML(){
  var ar=lang==="ar",by=function(r){return S.team.filter(function(x){return x.role===r})},kids=function(id,r){return S.team.filter(function(x){return x.parent_id===id&&x.role===r})};
  var ums=by("unit_manager"),h='';
  var pill=function(p){return'<div class="mute" style="padding:2px 0">'+esc(p.full_name)+(p.active?'':' ('+T("disabled")+')')+'</div>'};
  ums.forEach(function(u,i){
    var tls=kids(u.id,"team_leader"),direct=kids(u.id,"recruiter"),n=direct.length;tls.forEach(function(t){n+=kids(t.id,"recruiter").length});
    h+='<div class="card"><div class="row"><span class="name" style="flex:1">'+esc(u.unit_name||((ar?"يونيت ":"Unit ")+(i+1)))+' · '+esc(u.full_name)+'</span>'+(S.me.role==="owner"?'<button class="btn sm" data-ren="'+u.id+'">&#9998; '+(ar?"تغيير الاسم":"Rename")+'</button>':'')+'<span class="badge">'+T("ro").unit_manager+'</span></div><div class="mute">'+tls.length+' '+(ar?"تيم ليدر":"team leaders")+' · '+n+' '+(ar?"ريكروتر":"recruiters")+'</div>';
    tls.forEach(function(t){h+='<div style="margin-top:8px;padding-inline-start:12px;border-inline-start:2px solid var(--acc)"><b>'+esc(t.full_name)+'</b> <span class="mute">('+T("ro").team_leader+')</span>'+kids(t.id,"recruiter").map(function(r){return'<div class="mute" data-mem="'+r.id+'" style="padding-inline-start:14px;cursor:pointer">· '+esc(r.full_name)+' &#8250;</div>'}).join("")+'</div>'});
    if(direct.length)h+='<div style="margin-top:8px;padding-inline-start:12px"><span class="mute">'+(ar?"ريكروتر مباشر:":"Direct recruiters:")+'</span>'+direct.map(pill).join("")+'</div>';
    h+='</div>';
  });
  var free=S.team.filter(function(x){return(x.role==="team_leader"||x.role==="recruiter")&&x.parent_id&&(S.team.find(function(y){return y.id===x.parent_id})||{}).role==="owner"});
  if(free.length)h+='<div class="card"><div class="name">'+(ar?"من غير يونيت":"Not in a unit")+' ('+free.length+')</div>'+free.map(function(p){return'<div class="mute">'+esc(p.full_name)+' · '+T("ro")[p.role]+'</div>'}).join("")+(ums.length&&isBoss()?'<button class="btn pri sm" style="margin-top:10px" data-act="distribute">'+(ar?"وزّعهم تلقائي على اليونتات":"Auto-distribute to units")+'</button>':'')+'</div>';
  return h||'<p class="mute">'+(ar?"لسه مفيش يونتات.":"No units yet.")+'</p>';
}
