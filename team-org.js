function hiresOf(id){var ids={};ids[id]=1;var ch=true;while(ch){ch=false;S.team.forEach(function(p){if(p.parent_id&&ids[p.parent_id]&&!ids[p.id]){ids[p.id]=1;ch=true}})}return S.apps.filter(function(a){return a.status==="hired"&&a.recruiter_id&&ids[a.recruiter_id]}).length}
function teamHTML(){
  var tq=(S.tq||"").trim().toLowerCase(),ar0=lang==="ar";
  var h='<input id="tq" placeholder="'+esc(ar0?"ابحث عن عضو بالاسم أو الدور أو اليونيت":"Search team by name, role or unit")+'" value="'+esc(S.tq||"")+'" style="margin-bottom:10px">'+rfChips()+(isBoss()&&!tq&&!S.rf?'<div class="row" style="margin-bottom:10px"><button class="btn sm" data-struct="1">&#11015; '+(ar0?"تحميل هيكل التيم (Excel)":"Download team structure (Excel)")+'</button></div>':"")+(tq||S.rf?"":unitsHTML()),owner=S.me.role==="owner";
  var shown=S.team.slice().sort(function(a,b){return RANK[a.role]-RANK[b.role]}).filter(function(p){
    if(S.rf&&p.role!==S.rf)return false;
    if(!tq)return true;
    var par=S.team.find(function(x){return x.id===p.parent_id})||{};
    var hay=[p.full_name,T("ro")[p.role],p.unit_name,par.full_name,par.unit_name].join(" ").toLowerCase();
    return hay.indexOf(tq)>-1;
  });
  if((tq||S.rf)&&!shown.length)return h+'<p class="mute">'+T("none")+'</p>';
  var lastR="",cntR={};shown.forEach(function(p){cntR[p.role]=(cntR[p.role]||0)+1});
  shown.forEach(function(p){
    if(!S.rf&&!tq&&p.role!==lastR){lastR=p.role;h+='<div class="name" style="font-size:16px;margin:16px 0 8px">'+rl(p.role)+' ('+cntR[p.role]+')</div>'}
    var n=S.apps.filter(function(a){return a.recruiter_id===p.id}).length;
    h+='<div class="card mcard rc-'+p.role+'"><div class="row" style="gap:12px"><span class="av">'+esc((p.full_name||"?").trim().charAt(0).toUpperCase())+'</span><span class="name" data-mem="'+p.id+'" style="flex:1;cursor:pointer">'+esc(p.full_name)+' &#8250;</span><span class="badge" style="color:var(--sc);border:1px solid var(--sc)">'+rl(p.role)+'</span></div>'+
    '<div class="mute" style="margin-top:6px">'+(p.parent_id?"\u2197\ufe0f "+T("reportsTo")+": "+esc(nameOf(p.parent_id))+" · ":"")+'<span class="pill">\ud83c\udf89 '+hiresOf(p.id)+' Hires</span> <span class="pill">\ud83d\udccb '+n+" "+T("count")+'</span> \u00b7 '+(p.active?'<span class="ok">\u2705 '+T("active")+'</span>':'<span class="bad">\u274c '+T("disabled")+'</span>')+'</div>'+profInfo(p)+
    ((owner&&p.role!=="owner"||S.me.role==="admin"&&RANK[p.role]>RANK.admin||S.me.role==="unit_manager"&&RANK[p.role]>RANK.unit_manager||S.me.role==="team_leader"&&RANK[p.role]>RANK.team_leader)?'<div class="grid2" style="margin-top:8px"><div><label class="mute">'+(lang==="ar"?"الدور":"Role")+'</label><select data-role="'+p.id+'">'+(owner?["admin","unit_manager","team_leader","senior_recruiter","recruiter"]:S.me.role==="admin"?["unit_manager","team_leader","senior_recruiter","recruiter"]:S.me.role==="team_leader"?["senior_recruiter","recruiter"]:["team_leader","senior_recruiter","recruiter"]).map(function(r){return'<option value="'+r+'"'+(p.role===r?" selected":"")+'>'+T("ro")[r]+'</option>'}).join("")+'</select></div><div><label class="mute">'+T("reportsTo")+'</label><select data-par="'+p.id+'">'+S.team.filter(function(x){return x.id!==p.id&&RANK[x.role]<RANK[p.role]}).map(function(x){return'<option value="'+x.id+'"'+(p.parent_id===x.id?" selected":"")+'>'+esc(x.full_name)+' ('+T("ro")[x.role]+')</option>'}).join("")+'</select></div></div>':'')+
    (p.phone?'<div class="mute" dir="ltr" style="margin-top:6px;text-align:start">&#128222; '+esc(p.phone)+' <a href="https://wa.me/'+waNum(p.phone)+'" target="_blank" rel="noopener">WhatsApp</a></div>':'')+
    '<div class="row" style="margin-top:8px"><button class="btn sm" data-copy="'+esc(base()+"index.html?ref="+p.ref_code)+'">'+T("copy")+' '+T("myLink").split(" (")[0]+'</button>'+
    (owner&&p.role!=="owner"?'<button class="btn sm" data-pp="'+p.id+'">&#128202; '+(lang==="ar"?"تقرير البانل: ":"Daily panel: ")+(p.can_panel?(lang==="ar"?"مفعّل":"ON"):(lang==="ar"?"مقفول":"OFF"))+'</button>':'')+(owner&&p.role!=="owner"?'<button class="btn sm" data-rv="'+p.id+'">&#127908; '+(lang==="ar"?"صلاحية الفويس: ":"Voice access: ")+(p.can_review?(lang==="ar"?"مفعّلة":"ON"):(lang==="ar"?"مقفولة":"OFF"))+'</button>':'')+(canDis(p)?'<button class="btn sm" data-toggle="'+p.id+'" style="color:#ff6b6b">&#128465; '+(lang==="ar"?"تعطيل ومسح من السيستم":"Disable & delete from system")+'</button>':'')+'</div></div>';
  });
  return h;
}
function invHTML(){
  var me=S.me,roles=INV[me.role];
  var h='<div class="card"><div class="name">'+T("newInvite")+'</div><div class="grid2"><div><label class="mute">'+T("role")+'</label><select id="ir">'+roles.map(function(r){return'<option value="'+r+'">'+T("ro")[r]+'</option>'}).join("")+'</select></div>'+
  '<div><label class="mute">'+T("reportsTo")+'</label><select id="ip"></select></div></div><button class="btn pri" style="margin-top:12px" data-act="mkinvite">'+T("create")+'</button></div>';
  S.invites.forEach(function(v){
    var lk=base()+"team.html?code="+v.code;
    h+='<div class="card"><div class="row"><b dir="ltr" style="flex:1">'+esc(v.code)+'</b><span class="badge">'+T("ro")[v.role]+'</span><span class="'+(v.used_by?"mute":"ok")+'">'+(v.used_by?T("used")+": "+esc(nameOf(v.used_by)):T("unused"))+'</span></div>'+
    '<div class="mute">'+T("reportsTo")+': '+esc(nameOf(v.parent_id))+'</div>'+(v.used_by?'':'<div class="link" dir="ltr">'+esc(lk)+'</div><button class="btn sm" data-copy="'+esc(lk)+'">'+T("copy")+'</button>')+'</div>';
  });
  setTimeout(fillParents,0);return h;
}
function fillParents(){
  var r=$("ir"),p=$("ip");if(!r||!p)return;
  var rank=RANK[r.value];
  p.innerHTML=S.team.filter(function(x){return x.active&&RANK[x.role]<rank}).map(function(x){return'<option value="'+x.id+'"'+(x.id===S.me.id?" selected":"")+'>'+esc(x.full_name)+' ('+T("ro")[x.role]+')</option>'}).join("");
}

/* voice download as MP3 (converted in the browser) */
function loadLame(){return new Promise(function(res,rej){if(window.lamejs)return res();var s=document.createElement("script");s.src="https://cdn.jsdelivr.net/npm/lamejs@1.2.1/lame.min.js";s.onload=res;s.onerror=rej;document.head.appendChild(s)})}
async function dlMp3(url,name){
  try{
    toast(lang==="ar"?"بجهّز ملف MP3…":"Preparing MP3…");
    await loadLame();
    var buf=await (await fetch(url)).arrayBuffer();
    var AC=window.AudioContext||window.webkitAudioContext,ctx=new AC();
    var au=await new Promise(function(r,j){ctx.decodeAudioData(buf,r,j)});
    var sr=au.sampleRate,ch=Math.min(au.numberOfChannels,2),enc=new lamejs.Mp3Encoder(ch,sr,96),parts=[],bs=1152;
    function i16(f){var o=new Int16Array(f.length);for(var i=0;i<f.length;i++){var v=Math.max(-1,Math.min(1,f[i]));o[i]=v<0?v*32768:v*32767}return o}
    var L=i16(au.getChannelData(0)),R=ch>1?i16(au.getChannelData(1)):null;
    for(var i=0;i<L.length;i+=bs){var d=ch>1?enc.encodeBuffer(L.subarray(i,i+bs),R.subarray(i,i+bs)):enc.encodeBuffer(L.subarray(i,i+bs));if(d.length)parts.push(d)}
    var e=enc.flush();if(e.length)parts.push(e);
    try{ctx.close()}catch(_){}
    var a=document.createElement("a");a.href=URL.createObjectURL(new Blob(parts,{type:"audio/mpeg"}));
    a.download=String(name||"voice").replace(/[\\/:*?"<>|]+/g,"_")+".mp3";document.body.appendChild(a);a.click();
    setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},4000);
    return true;
  }catch(err){toast(lang==="ar"?"مقدرتش أحوّل لـ MP3، هنزّل الأصلي":"MP3 conversion failed, downloading original");return false}
}
async function upd(id,patch){
  var r=await sb.from("applications").update(patch).eq("id",id).select().single();
  if(r.error){toast(r.error.message);return false}
  var i=S.apps.findIndex(function(x){return x.id===id});if(i>-1)S.apps[i]=r.data;return true;
}


/* ---- job links (logged-in members only; every link carries the member's own referral code) ---- */
var JL={rows:null,q:"",src:"",busy:false};
function jlHash(x){var h=5381,i;for(i=0;i<x.length;i++)h=((h<<5)+h+x.charCodeAt(i))>>>0;return h.toString(36)}
function jlUrl(o){var a=["job="+o.id];if(S.me&&S.me.ref_code)a.push("ref="+S.me.ref_code);if(JL.src)a.push("src="+JL.src);return base()+"offers?"+a.join("&")}
function jlParse(t){var rows=csvRows(t);if(rows.length<2)return[];var M={"status":"status","company":"c","position":"t","location":"loc"},hd=rows[0].map(function(x){return M[String(x).trim().toLowerCase()]||null});if(hd.indexOf("status")===-1)hd=["status","c","t",null,"loc",null,null,null,null,null,null,null,null,null,null,null];/* shortcut: header row mangled -> documented A-P order */var out=[];
  for(var i=1;i<rows.length;i++){var o={};rows[i].forEach(function(v,j){if(hd[j])o[hd[j]]=String(v).trim()});
    if(/^active$/i.test(o.status||"")&&o.t&&o.c){o.id=jlHash((o.c+"|"+o.t+"|"+(o.loc||"")).toLowerCase());out.push(o)}}
  return out}
function jlInit(){
  var ar=lang==="ar",el=$("list");if(!el)return;
  el.innerHTML='<div class="card"><div class="mute">'+(ar?"كل لينك فيه الكود بتاعك ("+esc(S.me.ref_code||"")+")، فأي حد يقدم منه بيتسجل باسمك. اللينك بيفتح الوظيفة دي بس.":"Every link carries your code ("+esc(S.me.ref_code||"")+"), so applicants are credited to you. A link opens only that job.")+'</div>'+
  '<div class="grid2"><input id="jl_q" type="search" dir="auto" placeholder="'+(ar?"دوّر (شركة أو وظيفة)":"Search (company or job)")+'" value="'+esc(JL.q)+'"><select id="jl_s"><option value="">'+(ar?"المصدر (اختياري)":"Source (optional)")+'</option>'+[["fb","Facebook"],["wa","WhatsApp"],["li","LinkedIn"],["tt","TikTok"],["uni","University"]].map(function(x){return'<option value="'+x[0]+'"'+(JL.src===x[0]?" selected":"")+'>'+x[1]+'</option>'}).join("")+'</select></div></div><div id="jl_l"></div>';
  if(JL.rows){jlList();return}
  $("jl_l").innerHTML='<p class="mute">'+(ar?"بنحمّل الوظايف…":"Loading jobs…")+'</p>';
  if(JL.busy)return;JL.busy=true;
  fetch("https://docs.google.com/spreadsheets/d/1HJ8X35XIMYZoDQwoOSkvjhuU7HduyXPwOR15GGMNe8c/gviz/tq?tqx=out:csv&sheet=Offers&headers=1&t="+Date.now()).then(function(r){if(!r.ok)throw 0;return r.text()}).then(function(t){JL.rows=jlParse(t);JL.busy=false;if(S.tab==="jl")jlList()}).catch(function(){JL.busy=false;var l=$("jl_l");if(l&&S.tab==="jl")l.innerHTML='<p class="mute">'+(ar?"مقدرناش نحمّل الوظايف. جرّب تاني.":"Could not load jobs. Try again.")+'</p>'});
}
function jlList(){
  var l=$("jl_l");if(!l||!JL.rows)return;var ar=lang==="ar",q=JL.q.trim().toLowerCase();
  var rows=JL.rows.filter(function(o){return!q||(o.c+" "+o.t).toLowerCase().indexOf(q)>-1});
  l.innerHTML=rows.map(function(o){var i=JL.rows.indexOf(o);return'<div class="card"><div class="name" dir="auto">'+esc(o.t)+'</div><div class="mute" dir="auto">'+esc(o.c)+(o.loc?" · "+esc(o.loc):"")+'</div><div class="row" style="margin-top:10px"><button class="btn sm pri" data-jlc="'+i+'">'+(ar?"نسخ اللينك":"Copy link")+'</button><button class="btn sm" data-jlw="'+i+'">'+(ar?"واتساب":"WhatsApp")+'</button><a class="btn sm" target="_blank" rel="noopener" href="'+esc(jlUrl(o))+'">'+(ar?"فتح":"Open")+'</a></div></div>'}).join("")||'<p class="mute">'+(ar?"مفيش نتايج.":"No results.")+'</p>';
}
document.addEventListener("click",function(e){var b=e.target.closest("[data-jlc],[data-jlw]");if(!b||!JL.rows)return;
  if(b.dataset.jlc!=null){var u=jlUrl(JL.rows[+b.dataset.jlc]);copy(u)}
  else{var o=JL.rows[+b.dataset.jlw],w=null,u2="https://wa.me/?text="+encodeURIComponent(o.t+" - "+o.c+(o.loc?" ("+o.loc+")":"")+"\n"+jlUrl(o));try{w=window.open(u2,"_blank","noopener")}catch(x){}if(!w)location.href=u2}});
document.addEventListener("input",function(e){if(e.target.id==="jl_q"){JL.q=e.target.value;jlList()}});
document.addEventListener("change",function(e){if(e.target.id==="jl_s"){JL.src=e.target.value;jlList()}});

/* ---- campus ambassadors (owner/admin): code generator + leaderboard from applications tagged [src:amb-xxx] ---- */
function ambCode(v){var h=String(v||"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,16).replace(/-+$/,"");return h?"amb-"+h:""}
function ambLink(c){return base()+"offers?src="+c}
function ambRender(){
  var ar=lang==="ar",el=$("list");if(!el)return;
  var m={};S.apps.forEach(function(a){var x=/\[src:(amb-[A-Za-z0-9_-]+)\]/.exec(a.experience||"");if(!x)return;var c=x[1],r=m[c]||(m[c]={c:c,n:0,ok:0,hired:0});r.n++;if(a.status==="accepted"||a.status==="validated"||a.status==="hired")r.ok++;if(a.status==="hired")r.hired++});
  var rows=Object.keys(m).map(function(k){return m[k]}).sort(function(a,b){return b.n-a.n||b.ok-a.ok});
  el.innerHTML='<div class="card"><div class="name">&#127891; '+(ar?"كود سفير جديد":"New ambassador code")+'</div>'+
  '<div class="mute" style="margin-top:4px">'+(ar?"اكتب اسم السفير بحروف إنجليزي (مثلاً sara-azhar) وهيتعمل له كود ولينك. اعطيه الكود وهو يدخل صفحة /ambassador ويكتبه.":"Type the ambassador’s name in English letters (e.g. sara-azhar) to get a code and link. Give them the code; they enter it on the /ambassador page.")+'</div>'+
  '<input id="am_h" type="text" dir="ltr" autocomplete="off" autocapitalize="off" placeholder="sara-azhar" style="margin-top:8px">'+
  '<div id="am_o" style="margin-top:8px"></div></div>'+
  '<div class="card"><div class="name">'+(ar?"ترتيب السفراء (من التقديمات)":"Ambassador leaderboard (from applications)")+'</div>'+
  (rows.length?rows.map(function(r,i){return'<div class="row" style="align-items:center;padding:8px 0;border-bottom:1px solid var(--line)"><b style="width:26px">'+(i+1)+'</b><span dir="ltr" style="flex:1">'+esc(r.c)+'</span><span>'+r.n+' '+(ar?"تقديم":"apps")+(r.ok?' · '+r.ok+' ✅':'')+(r.hired?' · '+r.hired+' 🎉':'')+'</span><button class="btn sm" data-ambc="'+esc(r.c)+'">'+(ar?"نسخ اللينك":"Copy link")+'</button></div>'}).join(""):'<p class="mute" style="margin-top:8px">'+(ar?"لسه مفيش تقديمات جاية من سفراء.":"No applications from ambassadors yet.")+'</p>')+
  '<p class="mute" style="margin-top:8px">'+(ar?"بيتحسب التقديم على الكود لما المتقدم يفتح لينك السفير. كل الأرقام من المرشحين اللي بتشوفهم.":"An application counts for a code when the applicant opens that ambassador’s link. Numbers come from the candidates you can see.")+'</p></div>';
  ambOut();
}
function ambOut(){var o=$("am_o");if(!o)return;var c=ambCode(($("am_h")||{}).value),ar=lang==="ar";
  o.innerHTML=c?'<div class="mute">'+(ar?"الكود:":"Code:")+' <b dir="ltr">'+esc(c)+'</b></div><div class="link" dir="ltr" style="margin-top:4px">'+esc(ambLink(c))+'</div><button class="btn sm" data-ambc="'+esc(c)+'" style="margin-top:6px">'+(ar?"نسخ اللينك":"Copy link")+'</button> <button class="btn sm" data-ambk="'+esc(c)+'">'+(ar?"نسخ الكود":"Copy code")+'</button>':""}
document.addEventListener("input",function(e){if(e.target.id==="am_h")ambOut()});
document.addEventListener("click",function(e){var b=e.target.closest("[data-ambc],[data-ambk]");if(!b)return;if(b.dataset.ambc)copy(ambLink(b.dataset.ambc));else copy(b.dataset.ambk)});

/* ---- call rating, duplicate badge, weekly report ---- */
var DUPM={};
function p10(x){return String(x||"").replace(/\D/g,"").slice(-10)}
function dupMap(){var m={};S.apps.forEach(function(a){var k=p10(a.phone);if(k.length>=8)m[k]=(m[k]||0)+1});return m}
function rtAvg(a){return a&&a.call_lang!=null&&a.call_voice!=null&&a.call_attitude!=null?Math.round((a.call_lang+a.call_voice+a.call_attitude)/3*10)/10:null}
function rtBadge(a){var ar=lang==="ar",o="",v=rtAvg(a),k=p10(a.phone),n=DUPM[k]||0;
  if(v!=null)o+='<span class="badge" style="margin-inline-end:6px">&#11088; '+v+'/5</span>';
  if(n>1)o+='<span class="badge" style="color:var(--warn)">&#128257; '+(ar?"رقم مكرر ("+n+")":"Repeated number ("+n+")")+'</span>';
  return o?'<div style="margin-top:6px">'+o+'</div>':""}
function rateHTML(a,full){
  var ar=lang==="ar",r=(full&&full.call_lang!=null)?full:a,sel=function(id,v){var o='<option value="">-</option>';for(var i=1;i<=5;i++)o+='<option value="'+i+'"'+(v===i?" selected":"")+'>'+i+'</option>';return'<select id="'+id+'">'+o+'</select>'},av=rtAvg(r);
  return'<div class="card"><div class="mute">&#11088; '+(ar?"تقييم المكالمة":"Call rating")+(av!=null?' · <b>'+av+'/5</b>':'')+'</div>'+
  '<div class="grid2" style="grid-template-columns:repeat(3,1fr);margin-top:8px"><div><label class="mute">'+(ar?"اللغة":"Language")+'</label>'+sel("rt_l",r.call_lang)+'</div><div><label class="mute">'+(ar?"الصوت":"Voice")+'</label>'+sel("rt_v",r.call_voice)+'</div><div><label class="mute">'+(ar?"التعامل":"Attitude")+'</label>'+sel("rt_a",r.call_attitude)+'</div></div>'+
  '<button class="btn sm pri" data-rtsave="'+a.id+'" style="margin-top:10px">'+(ar?"حفظ التقييم":"Save rating")+'</button>'+
  (r.call_rated_at?'<div class="mute" style="margin-top:6px">'+(ar?"آخر تقييم: ":"Last rated: ")+fmt(r.call_rated_at)+'</div>':'')+'</div>'}
document.addEventListener("click",async function(e){var b=e.target.closest("[data-rtsave]");if(!b)return;var ar=lang==="ar",id=b.dataset.rtsave,
  l=+($("rt_l")||{}).value,v=+($("rt_v")||{}).value,t=+($("rt_a")||{}).value;
  if(!l||!v||!t){toast(ar?"اختار الثلاث تقييمات":"Choose all three ratings");return}
  b.disabled=true;
  var ok=await upd(id,{call_lang:l,call_voice:v,call_attitude:t,call_rated_by:S.me.id,call_rated_at:new Date().toISOString()});
  if(ok){try{await sb.from("candidate_notes").insert({app_id:id,author_id:S.me.id,author_name:S.me.full_name,kind:"call",body:(ar?"تقييم المكالمة: لغة "+l+"/5 · صوت "+v+"/5 · تعامل "+t+"/5":"Call rating: language "+l+"/5 · voice "+v+"/5 · attitude "+t+"/5")});loadNotes(id)}catch(x){}toast(ar?"اتحفظ ✓":"Saved ✓");render()}
  b.disabled=false});
