/* ---- promotions: weekly challenge + leaderboard tab, home progress card, congrats message ---- */
var LB={data:null,period:"week",busy:false,seen:{}};
var PROG=null;
function LB_METRIC_LABELS(){var ar=lang==="ar";return{most_applications:ar?"أكتر تقديمات":"Most applications",fastest_reply:ar?"أسرع رد":"Fastest reply",most_interviews:ar?"أكتر إنترفيوهات حضروا":"Most interviews attended"}}
function LB_TITLE_LABELS(){var ar=lang==="ar";return{week_star:ar?"🌟 نجم الأسبوع":"🌟 Star of the week",month_legend:ar?"🏆 أسطورة الشهر":"🏆 Legend of the month",legend_90d:ar?"👑 الأسطورة":"👑 The Legend",fastest:ar?"⚡ الأسرع":"⚡ Fastest",fortress:ar?"🛡️ الحصن":"🛡️ The Fortress",streak_king:ar?"🔥 النار":"🔥 The Flame"}}

var LBX={shouts:[],season:null,records:null};
async function lbLoad(period){
  if(LB.busy)return;LB.busy=true;LB.period=period||LB.period;
  var jobs=[sb.rpc("leaderboard",{p_period:LB.period})];
  if(LB.data||period){
    jobs.push(sb.rpc("recent_shoutouts").then(function(x){return x.error?sb.from("shoutouts").select("from_id,to_id,note,at").order("at",{ascending:false}).limit(20):x}));
    jobs.push(sb.rpc("team_season_status"));
    jobs.push(sb.rpc("get_team_records"));
  }
  var rs=await Promise.all(jobs);
  LB.data=rs[0].error?null:rs[0].data;
  if(rs[1]){LBX.shouts=rs[1].error?[]:rs[1].data||[]}
  if(rs[2])LBX.season=rs[2].error?null:rs[2].data;
  if(rs[3])LBX.records=rs[3].error?null:rs[3].data;
  LB.busy=false;
  if(S.tab==="lb")lbRender();
}
function shoutCard(){
  var ar=lang==="ar";
  var nm={};(S.team||[]).forEach(function(p){nm[p.id]=p.full_name});
  var h='<div class="card" style="margin-top:8px"><div class="row"><b>&#128077; '+(ar?"جدار التشجيع":"Shoutout wall")+'</b></div>';
  if(!LBX.shouts.length)h+='<p class="mute">'+(ar?"مفيش تشجيعات لسه. ابعت أول شوط آوت!":"No shoutouts yet. Send the first one!")+'</p>';
  LBX.shouts.forEach(function(s){
    h+='<div class="row" style="padding:6px 0;border-top:1px solid var(--line)"><span class="mute">'+esc((nm[s.from_id]||s.from_id)+" 👏 "+(nm[s.to_id]||s.to_id))+'</span></div>';
    if(s.note)h+='<div class="mute" style="font-size:13px">&nbsp;&nbsp;'+esc(s.note)+'</div>';
  });
  h+='<div class="row" style="margin-top:8px;gap:6px"><select id="sh_to" style="flex:1">'+(S.team||[]).filter(function(p){return p.id!==S.me.id}).map(function(p){return'<option value="'+p.id+'">'+esc(p.full_name)+'</option>'}).join("")+'</select>'+
    '<input id="sh_note" placeholder="'+(ar?"رسالة قصيرة (اختياري)":"Short note (optional)")+'" style="flex:1"><button class="btn sm" data-shoot="1">'+(ar?"ابعت":"Send")+'</button></div>';
  h+='<div class="mute" style="font-size:12px;margin-top:4px">'+(ar?"٣ شوط آوت في اليوم كحد أقصى · 5 في الأسبوع = شارة الواحد 🤝":"3/day max · 5/week = Team Bond badge 🤝")+'</div></div>';
  return h;
}
function recordsCard(){
  var ar=lang==="ar";
  var r=LBX.records;
  if(!r||!Object.keys(r).length)return"";
  var h='<div class="card" style="margin-top:8px"><b>&#127941; '+(ar?"الأرقام القياسية":"Records hall")+'</b>';
  if(r.best_month)h+='<div class="row" style="padding:6px 0;border-top:1px solid var(--line)"><span>&#128176; '+(ar?"نقاط الشهر":"Month points")+'</span><b>'+esc(r.best_month.name)+' · '+r.best_month.val+'</b></div>';
  if(r.max_streak)h+='<div class="row" style="padding:6px 0;border-top:1px solid var(--line)"><span>&#128293; '+(ar?"أطول استمرارية":"Longest streak")+'</span><b>'+esc(r.max_streak.name)+' · '+r.max_streak.val+(ar?" يوم":" days")+'</b></div>';
  h+='</div>';
  return h;
}
function seasonCard(){
  var s=LBX.season;if(!s)return"";
  var ar=lang==="ar";
  var pct=Math.min(100,Math.round(100*s.hires/s.target));
  var h='<div class="card" style="margin-top:8px;border-color:'+(s.finished?"var(--ok)":"var(--acc)")+'"><div class="row"><b>&#127997; '+(ar?"موسم الفريق":"Team season")+': '+esc(s.name)+'</b>'+(s.finished?'<span class="badge">&#10004; '+(ar?"كملوا":"done")+'</span>':'')+'</div>'+
    '<div class="mute" style="margin-top:4px">'+(ar?"التعيينات: ":"Hires: ")+'<b>'+s.hires+'</b> / '+s.target+' · '+(ar?"من ":"from ")+s.start+(ar?" لـ ":" to ")+s.end+'</div>'+
    '<div style="height:8px;background:var(--bg);border:1px solid var(--line);border-radius:99px;overflow:hidden;margin-top:6px"><div style="width:'+pct+'%;height:100%;background:linear-gradient(90deg,#a50f0f,#f02a2a)"></div></div></div>';
  return h;
}
function lbCard(){
  var d=LB.data;if(!d)return'<div class="card"><p class="mute">'+(lang==="ar"?"مفيش بيانات لسه. لو لسه فاضية، شغّل ملف promotions.sql في SQL Editor من الأول:":"No data yet. If still blank, run promotions.sql in the SQL Editor first:")+'</p></div>';
  var ar=lang==="ar",ML=LB_METRIC_LABELS();
  var h='<div class="card"><div class="row"><span class="name" style="flex:1">&#127942; '+(ar?"ترتيب الفريق":"Team leaderboard")+'</span>'+
    '<div class="chips"><button class="chip'+(LB.period==="week"?" on":"")+'" data-lb="week">'+(ar?"أسبوع":"Week")+'</button><button class="chip'+(LB.period==="month"?" on":"")+'" data-lb="month">'+(ar?"شهر":"Month")+'</button></div></div>';
  if(!d.top||!d.top.length)h+='<p class="mute">'+(ar?"مفيش بيانات لسه.":"No data yet.")+'</p>';
  d.top.forEach(function(x){
    var medal=x.rank===1?"&#129351;":x.rank===2?"&#129352;":x.rank===3?"&#129353;":"";
    h+='<div class="row" style="justify-content:space-between;padding:6px 0;border-top:1px solid var(--line)"><span>'+medal+' <b>'+esc(x.name)+'</b></span><span class="mute">'+x.points+(ar?" نقطة":" pts")+'</span></div>';
  });
  if(d.my_rank)h+='<div class="row" style="justify-content:space-between;margin-top:8px;padding:8px;border:1px dashed var(--line);border-radius:10px"><span class="mute">'+(ar?"ترتيبك":"Your rank")+'</span><b>#'+d.my_rank+' · '+d.my_points+(ar?" نقطة":" pts")+'</b></div>';
  var ch=(typeof PROG!=="undefined"&&PROG&&PROG.challenge)?PROG.challenge:null;
  if(ch)h+='<div class="card" style="margin-top:8px;border-color:var(--acc)"><div class="row"><b>&#127942; '+(ar?"تحدي الأسبوع":"Weekly challenge")+'</b><span class="badge">'+ML[ch.metric]+'</span></div>'+
    '<div class="mute">'+esc(ch.title||"")+(ch.reward?' · '+esc(ch.reward):"")+'</div>'+
    '<div class="mute" style="margin-top:4px">'+(ar?"هدفك: ":"Your target: ")+ch.target+(ar?" · جاتك: ":" · you have: ")+ch.mine+'</div></div>';
  h+='</div>';
  return h;
}
function lbRender(){var el=$("list");if(!el)return;el.innerHTML=lbCard()+seasonCard()+recordsCard()+shoutCard()}
document.addEventListener("click",async function(e){
  var b=e.target.closest("[data-lb]");if(b){lbLoad(b.dataset.lb);return}
  var sh=e.target.closest("[data-shoot]");if(!sh)return;
  var to=$("sh_to").value,note=($("sh_note")||{}).value||"";
  if(!to){toast(lang==="ar"?"اختار زميل":"Pick a teammate");return}
  var r=await sb.rpc("send_shoutout",{p_to:to,p_note:note});
  if(r.error){toast(r.error.message);return}
  toast(lang==="ar"?"تشجيع اتبعت 👏":"Shoutout sent 👏");
  await lbLoad();
});

/* home progress card (recruiters) */
function progCard(){
  var p=PROG;if(!p)return"";
  var ar=lang==="ar",ML=LB_METRIC_LABELS();
  var need=p.senior_target>0?Math.max(0,p.senior_target-(p.confirmed_90d||0)):0;
  var pct=p.senior_target?Math.min(100,Math.round(100*(p.confirmed_90d||0)/p.senior_target)):0;
  var lvl=p.level==="senior_recruiter"?(ar?"سينيور":"Senior"):p.level==="team_leader"?(ar?"تيم ليدر":"Team leader"):p.level==="unit_manager"?(ar?"يونيت مانجر":"Unit manager"):(ar?"جونيور":"Junior");
  var TITLES=LB_TITLE_LABELS(),tt=[];
  if(p.titles)for(var tk in p.titles){if(p.titles[tk]&&TITLES[tk])tt.push(TITLES[tk])}
  var h='<div class="card"><div class="row"><span class="name" style="flex:1">'+(ar?"تقدّمي":"My progress")+'</span><span class="badge">'+lvl+'</span></div>';
  if(tt.length)h+='<div class="row" style="flex-wrap:wrap;gap:6px;margin-top:6px">'+tt.map(function(t){return'<span class="badge" style="border-color:var(--acc)">'+t+'</span>'}).join("")+'</div>';
  h+='<div class="mute" style="margin-top:4px">'+(ar?"نقاطي الشهر ده: ":"My points this month: ")+(p.points||0)+' · '+(ar?"تعيينات (90 يوم): ":"Hires (90d): ")+'<b>'+(p.confirmed_90d||0)+'</b>'+(ar?' · 🔥 استمرارية: <b>'+(p.streak_days||0)+'</b> يوم':(' · 🔥 Streak: <b>'+(p.streak_days||0)+'</b> days'))+'</div>';
  h+='<div style="height:8px;background:var(--bg);border:1px solid var(--line);border-radius:99px;overflow:hidden;margin-top:6px"><div style="width:'+pct+'%;height:100%;background:linear-gradient(90deg,#a50f0f,#f02a2a)"></div></div>';
  h+='<div class="mute" style="margin-top:4px">'+(need>0?(ar?"فاضل "+need+" تعيين للترقية لسينيور":"Need "+need+" more hires for Senior"):(ar?"وصلت شرط الترقية لسينيور ✅":"You meet the Senior threshold ✅"))+'</div>';
  if(p.badges&&p.badges.length)h+='<div class="row" style="flex-wrap:wrap;gap:6px;margin-top:8px">'+p.badges.map(function(b){return'<span class="badge" title="'+esc(b.en)+'">'+esc(b.icon||"")+" "+esc(ar?b.ar:b.en)+'</span>'}).join("")+'</div>';
  if(p.challenge)h+='<div class="row" style="justify-content:space-between;margin-top:8px;padding-top:8px;border-top:1px dashed var(--line)"><span class="mute">&#127942; '+(ar?"تحدي الأسبوع":"Weekly challenge")+': '+esc(p.challenge.title||ML[p.challenge.metric])+'</span><span>'+(p.challenge.mine||0)+'/'+(p.challenge.target||0)+'</span></div>';
  h+='</div>';
  return h;
}
/* ready-made WhatsApp congrats text (owner uses it from the promotions screen) */
function promoWaMsg(name,from,to){
  var ar=lang==="ar";
  var f=from==="recruiter"?(ar?"جونيور":"Junior"):from==="senior_recruiter"?(ar?"سينيور":"Senior"):from;
  var t=to==="team_leader"?(ar?"تيم ليدر":"Team leader"):to==="senior_recruiter"?(ar?"سينيور":"Senior"):to;
  return(ar?"مبروك يا ":"Congrats ")+name+"! 🎉\n"+(ar?"تم ترقيتك من "+f+" إلى "+t+".":"You've been promoted from "+f+" to "+t+".\n")+
    (ar?"كده مستواك وشريحة الكوميشن هتتغير تلقائياً. استمر!":"Your level and commission tier now update automatically. Keep it up!");
}