/* ---- rejected candidates: feedback + recommended offers (one WhatsApp message each) + "All candidates" Excel ---- */
var FB={ids:[],done:{},co:""};
function fbHash(s){var h=5381,i;for(i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))>>>0;return h.toString(36)}
function fbChain(a){var x=S.team.find(function(y){return y.id===a.recruiter_id}),out={rec:x||null,tl:null,um:null},g=0;
  while(x&&g++<6){if(x.role==="team_leader"&&!out.tl)out.tl=x;if(x.role==="unit_manager"&&!out.um)out.um=x;x=S.team.find(function(y){return y.id===x.parent_id})}
  return out}
function fbLink(o){return base()+"offers?job="+fbHash((o.c+"|"+o.t+"|"+(o.loc||"")).toLowerCase())+"&src=wa-fb"}
/* up to n other active offers whose requirements this candidate meets */
function fbRecs(a,n){
  if(!TOFF.length)return[];var own=nrm(a.job_company)+"|"+nrm(a.job_title),cc=cityOf(a.location),out=[];
  TOFF.forEach(function(o){
    if(nrm(o.c)+"|"+nrm(o.t)===own)return;
    var w=mismatch({age:a.age,english_level:a.english_level,location:a.location,experience:a.experience,job_company:o.c,job_title:o.t});
    if(!w||w.length)return;
    var oc=cityOf(o.loc),s=0;if(o.w==="WFH")s+=1;else if(oc&&cc&&oc===cc)s+=3;else if(!oc||!cc)s+=1;
    if(nrm(o.c)===nrm(a.job_company))s-=1;out.push({o:o,s:s})});
  out.sort(function(x,y){return y.s-x.s});
  var seenC={},res=[];out.forEach(function(x){if(res.length>=n)return;var k=nrm(x.o.c);if(seenC[k]>=2)return;seenC[k]=(seenC[k]||0)+1;res.push(x.o)});
  return res}
function fbReasons(a){var l=lang,w;lang="en";try{w=mismatch(a)}catch(e){w=null}lang=l;return w||[]}
function fbMsg(a){
  var first=String(a.full_name||"").trim().split(/\s+/)[0]||"",co=String(a.job_company||"").trim(),ti=String(a.job_title||"").trim(),
    me1=String(S.me.full_name||"").trim().split(/\s+/)[0]||S.me.full_name,rs=fbReasons(a),rc=fbRecs(a,3),m="Hello"+(first?" "+first:"")+",\n\n";
  m+="Thank you for your interest in the "+(ti?ti+" ":"")+"position"+(co?" at "+co:"")+". After reviewing your profile, we are not able to move forward with this position at the moment.";
  if(rs.length)m+="\n\nPoints that did not match this job's requirements:\n"+rs.map(function(x){return "- "+x}).join("\n");
  if(rc.length){m+="\n\nWe don't want to leave you without options. Based on your profile, these openings may suit you better:\n";
    rc.forEach(function(o,i){m+="\n"+(i+1)+") "+o.t+" - "+o.c+(o.loc?" ("+o.loc+")":"")+"\n"+fbLink(o)})}
  else m+="\n\nWe will keep your profile and contact you when a suitable opening appears.";
  m+="\n\nReply to this message and I will help you apply.\n\nBest regards,\n"+me1+" | Apex Recruitment Agency";
  return m}
function fbRejected(){return appsList(true).filter(function(a){return a.status==="rejected"&&waNum(a.phone).length>=8})}
function fbBar(){var ar=lang==="ar",n=S.apps.filter(function(a){return a.status==="rejected"}).length;
  return'<div class="card" id="fbbar"><div class="name">&#128260; '+(ar?"المرفوضين: فيدباك وعروض بديلة":"Rejected: feedback & other offers")+'</div>'+
  '<div class="mute" style="margin-top:4px">'+(ar?"رسالة واتساب واحدة لكل مرفوض فيها الفيدباك وأقرب عروض مناسبة. ("+n+" مرفوض)":"One WhatsApp message per rejected candidate with feedback and matching offers. ("+n+" rejected)")+(TOFF.length?"":(ar?" — العروض لسه بتتحمّل.":" - offers are still loading."))+'</div>'+
  '<div class="row" style="margin-top:8px"><button class="btn sm pri" data-fb="open">&#9993; '+(ar?"ابعت للمرفوضين":"Message rejected")+'</button><button class="btn sm" data-fb="xl">&#128202; '+(ar?"إكسل: كل المرشحين":"Excel: all candidates")+'</button></div></div>'}
var _bkBarFB=bkBar;bkBar=function(l){return _bkBarFB(l)+fbBar()};
/* on a rejected candidate's page */
function fbOne(a){var ar=lang==="ar";if(!a||a.status!=="rejected")return"";var rc=fbRecs(a,3);
  return'<div class="hc" style="margin-top:8px"><b>&#128260; '+(ar?"عروض بديلة مقترحة":"Suggested other offers")+'</b>'+
  (rc.length?rc.map(function(o){return'<div class="mute" style="margin-top:4px">&bull; '+esc(o.t)+" - "+esc(o.c)+(o.loc?" ("+esc(o.loc)+")":"")+'</div>'}).join(""):'<div class="mute" style="margin-top:4px">'+(ar?"مفيش عرض مطابق دلوقتي.":"No matching offer right now.")+'</div>')+
  (waNum(a.phone).length>=8?'<button class="btn sm pri" style="margin-top:8px" data-fbone="'+esc(a.id)+'">&#128172; '+(ar?"ابعت الفيدباك على واتساب":"Send feedback on WhatsApp")+'</button>':"")+'</div>'}
var _warnFB=warnHTML;warnHTML=function(a){return _warnFB(a)+fbOne(a)};
function fbOpen(){var ar=lang==="ar",list=fbRejected();
  if(!list.length){toast(ar?"مفيش مرفوضين برقم صالح":"No rejected candidates with a valid phone");return}
  FB.ids=list.map(function(a){return a.id});FB.done={};
  var m=document.createElement("div");m.className="bkm";m.id="fbm";
  m.innerHTML='<div class="bkb"><div class="row"><b>&#128260; '+(ar?"فيدباك للمرفوضين":"Feedback to rejected candidates")+'</b><button class="btn sm" data-fb="close" style="margin-inline-start:auto">&#10005;</button></div>'+
  '<div class="mute" style="margin-top:6px">'+list.length+(ar?" مرفوض. دوس “ابعت” واتساب هيفتح بالرسالة جاهزة.":" rejected. Tap Send and WhatsApp opens with the message ready.")+'</div><div class="mute" style="margin-top:4px;color:#f5b041">'+(ar?"تنبيه: القايمة فيها كمان اللي اتعلّموا \"مش مهتم\" أو \"رقم غلط\" لأن حالتهم نفس الحالة. ابعت بس اللي يناسبهم. والأسباب في الرسالة مأخوذة من شروط الوظيفة، مش من سبب الرفض الفعلي، فراجع المعاينة.":"Note: this list also includes candidates marked Not interested or Wrong number, since they share the Rejected status. Send only to the ones it fits. The points in the message come from the job requirements, not the actual rejection reason, so check the preview.")+'</div>'+
  '<label class="mute">'+(ar?"معاينة (أول واحد)":"Preview (first candidate)")+'</label><textarea id="fb_p" rows="12" readonly dir="ltr" style="text-align:left"></textarea>'+
  '<div id="fb_q"></div></div>';
  document.body.appendChild(m);$("fb_p").value=fbMsg(list[0]);fbQueue()}
function fbQueue(){var ar=lang==="ar",q=$("fb_q");if(!q)return;
  q.innerHTML=FB.ids.map(function(i){var a=findCand(i);if(!a)return"";var dn=FB.done[i],n=fbRecs(a,3).length;
    return'<div class="bkq'+(dn?" done":"")+'"><span style="flex:1">'+esc(a.full_name)+'<br><span class="mute">'+esc(a.job_company||"")+" - "+esc(a.job_title||"")+" | "+n+(ar?" عرض بديل":" offers")+'</span></span><button class="btn sm'+(dn?"":" pri")+'" data-fbsend="'+esc(i)+'">'+(dn?"&#10003; ":"&#128172; ")+(ar?(dn?"اتبعتت":"ابعت"):(dn?"Sent":"Send"))+'</button></div>'}).join("")}
function fbSend(id){var a=findCand(id);if(!a)return;window.open("https://wa.me/"+waNum(a.phone)+"?text="+encodeURIComponent(fbMsg(a)),"_blank");FB.done[id]=1;fbQueue()}
async function fbExcel(){var ar=lang==="ar";
  if(!S.apps.length){toast(ar?"مفيش مرشحين":"No candidates");return}
  try{await xlLoad()}catch(e){toast(ar?"ماقدرتش أحمّل مكتبة الإكسل (النت؟)":"Could not load the Excel library");return}
  var rows=S.apps.map(function(a){var c=fbChain(a),rej=a.status==="rejected",rc=rej?fbRecs(a,3):[];
    return{Name:a.full_name||"",Phone:a.phone||"",Company:a.job_company||"",Offer:a.job_title||"",Status:a.status||"",
      Applied:a.created_at?new Date(a.created_at).toLocaleDateString("en-GB"):"",Interview:a.interview_at?new Date(a.interview_at).toLocaleString("en-GB",{day:"numeric",month:"short",hour:"numeric",minute:"2-digit"}):"",
      Age:a.age||"",English:a.english_level||"",Location:a.location||"",
      Recruiter:c.rec?c.rec.full_name:"","Team Leader":c.tl?c.tl.full_name:"","Unit Manager":c.um?c.um.full_name:"",
      Feedback:rej?fbReasons(a).join(" | "):"","Recommended offers":rc.map(function(o){return o.t+" - "+o.c}).join(" | "),
      "WhatsApp message":rej?fbMsg(a):""}});
  var wb=XLSX.utils.book_new(),ws=XLSX.utils.json_to_sheet(rows);ws["!cols"]=[{wch:24},{wch:15},{wch:22},{wch:26},{wch:12},{wch:12},{wch:18},{wch:6},{wch:14},{wch:16},{wch:20},{wch:20},{wch:20},{wch:40},{wch:44},{wch:60}];
  XLSX.utils.book_append_sheet(wb,ws,"All candidates");
  var rj=rows.filter(function(r){return r.Status==="rejected"});if(rj.length){var w2=XLSX.utils.json_to_sheet(rj);w2["!cols"]=ws["!cols"];XLSX.utils.book_append_sheet(wb,w2,"Rejected")}
  XLSX.writeFile(wb,"Apex_All_Candidates_"+new Date().toISOString().slice(0,10)+".xlsx");toast(ar?"اتنزّل الملف":"File downloaded")}
document.addEventListener("click",function(e){
  var o=e.target.closest("[data-fbone]");if(o){fbSend(o.dataset.fbone);return}
  var s=e.target.closest("[data-fbsend]");if(s){fbSend(s.dataset.fbsend);return}
  var b=e.target.closest("[data-fb]");if(!b)return;var k=b.dataset.fb;
  if(k==="open")fbOpen();else if(k==="xl")fbExcel();else if(k==="close"){var m=$("fbm");if(m)m.remove()}});
