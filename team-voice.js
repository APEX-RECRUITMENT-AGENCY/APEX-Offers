/* Voice commands: recruiter taps the mic on a candidate card and says e.g.
   "كلمت أحمد وهو رايح الإنترفيو بكرة" -> status, interview date and a note are updated. */
var VCB={busy:false};
function vcParse(t){
  var o={status:null,day:null};
  if(/بكر|بكرا|بكرة|غدً?ا?/.test(t))o.day=1;
  else if(/بعد غدا|بعد يومين|بعد يوم/.test(t))o.day=2;
  else if(/النهارده|النهاردة|اليوم|النهارده|دلوقتي/.test(t))o.day=0;
  if(/اتعيّن?|اتعيين|تعيين|استلم|hired/i.test(t))o.status="hired";
  else if(/مرفوض|مرفوضة|رفض|مش مناسب/.test(t))o.status="rejected";
  else if(/مردش|مش راجع|ملحقناش|ملحقناش|لازم نعيد/.test(t))o.status="no_answer";
  else if(/انترفيو|انترفي|انتر\b|inter|المقابلة|الاانترنت/i.test(t))o.status="interview";
  else if(/مقبول|مقبولة|اتقبل|تقبل|الموقع|المكتب|site/i.test(t))o.status="accepted";
  else if(/اتواصلت|اتصلت|كلمته|كلمت|بعتله|بعتنا|نقّض|نقض/.test(t))o.status="contacted";
  return o;
}
function vcBtn(a,ar){
  var id=a.id;
  return'<button class="btn sm" data-vc="'+id+'" style="margin-top:8px;width:100%">&#127908; '+esc((ar?"دوس وسجّل أمر صوتي":"Tap, speak a command"))+'</button><div class="mute" style="margin-top:4px">'+(ar?"مثال: “كلمته وهو رايح الإنترفيو بكرة” — هتتحفظ الحالة والملاحظة":"e.g. “I called him, he is going to the interview tomorrow” — saves status and note")+'</div>';
}
async function vcDo(id){
  var SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){toast(lang==="ar"?"المتصفح مش بيدعم التفريغ الصوتي (جرّب Chrome)":"Browser does not support speech recognition (try Chrome)");return}
  if(VCB.busy)return;VCB.busy=true;
  var rec=new SR(),out=[];
  rec.lang="ar-EG";rec.interimResults=false;rec.maxAlternatives=1;rec.continuous=false;
  rec.onresult=function(e){out.push(e.results[e.results.length-1][0].transcript)};
  rec.onend=async function(){
    VCB.busy=false;
    var text=out.join(" ").trim();if(text.length<2)return;
    var p=vcParse(text),app=S.apps.find(function(x){return x.id===id}),iv=null;
    if(p.day!=null){var d=new Date();d.setDate(d.getDate()+p.day);d.setHours(10,0,0,0);iv=d.toISOString()}
    var patch={notes:(((app||{}).notes||"")+"\n"+new Date().toLocaleDateString(lang==="ar"?"ar-EG":"en-GB")+" \u{1F399} "+text).trim()};
    var ar=lang==="ar",ok=(ar?"سمعنا: «":"I heard: ")+text+(ar?"»\n":"\n")+
      (p.status?(ar?"الاستدلال: تغيير الحالة لـ ":"Inferred: status change to ")+p.status:"")+
      (iv?((ar?"\nإنترفيو: ":"\nInterview: ")+new Date(iv).toLocaleDateString(ar?"ar-EG":"en-GB")+" 10:00"):"")+
      ((ar?("\nتتضاف ملاحظة على المرشح. أكمل؟"):"\nA note will be added. Continue?"));
    if(!confirm(ok))return;
    if(p.status)patch.status=p.status;
    if(iv)patch.interview_at=iv;
    if(await upd(id,patch)){toast(ar?"اتحفظ":"Saved");renderList();if(S.cand===id)render();loadNotes(id)}
  };
  rec.onerror=function(){VCB.busy=false;toast(lang==="ar"?"مفيش تفريغ — تحقق من الميكروفون":"No speech — check your microphone")};
  try{rec.start()}catch(x){VCB.busy=false}
}
document.addEventListener("click",function(e){var b=e.target.closest("[data-vc]");if(b)vcDo(b.dataset.vc)});
