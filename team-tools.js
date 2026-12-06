var WK={from:"",data:null,err:"",busy:false};
function wkDefault(){var d=new Date(Date.now()-6*864e5);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
function wkText(){var d=WK.data;if(!d)return"";var ar=lang==="ar",L=[];
  L.push((ar?"تقرير Apex الأسبوعي ":"Apex weekly report ")+d.from+" → "+d.to);
  L.push(d.new_apps+(ar?" تقديم جديد · ":" new · ")+d.contacted+(ar?" تواصل · ":" contacted · ")+d.interview+(ar?" إنترفيو · ":" interviews · ")+d.accepted+(ar?" مقبول · ":" accepted · ")+d.hired+(ar?" اتعيّن":" hired"));
  if(d.top_offers&&d.top_offers.length)L.push((ar?"أكتر الوظايف تقديماً: ":"Top offers: ")+d.top_offers.slice(0,3).map(function(o){return o.company+" - "+o.title+" ("+o.n+")"}).join(" | "));
  if(d.top_recruiters&&d.top_recruiters.length)L.push((ar?"الأنشط: ":"Most active: ")+d.top_recruiters.slice(0,3).map(function(o){return o.name+" ("+o.actions+")"}).join(" | "));
  return L.join("\n")}
function wkRender(){
  var ar=lang==="ar",el=$("list");if(!el)return;if(!WK.from)WK.from=wkDefault();
  var h='<div class="card"><div class="name">&#128202; '+(ar?"تقرير الأسبوع":"Weekly report")+'</div><div class="mute" style="margin-top:4px">'+(ar?"بيتبعتلك ملخص تلقائي كل جمعة في الإشعارات. هنا التفاصيل لأي أسبوع (7 أيام من التاريخ اللي تختاره).":"A summary arrives in your notifications every Friday. Details for any week (7 days from the chosen date) are here.")+'</div>'+
  '<div class="row" style="margin-top:8px"><input id="wk_f" type="date" dir="ltr" value="'+esc(WK.from)+'" style="max-width:190px"><button class="btn sm pri" data-wkgo="1">'+(ar?"عرض":"Show")+'</button></div></div>';
  if(WK.busy)h+='<p class="mute">'+(ar?"بنحمّل…":"Loading…")+'</p>';
  else if(WK.err)h+='<div class="card"><div class="mute">'+esc(WK.err)+'</div></div>';
  else if(WK.data){var d=WK.data,box=function(n,t){return'<div class="card" style="text-align:center;margin:0"><div style="font-size:26px;font-weight:800">'+n+'</div><div class="mute">'+t+'</div></div>'};
    h+='<div class="mute" style="margin:6px 0">'+esc(d.from)+' → '+esc(d.to)+'</div><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">'+box(d.new_apps,ar?"تقديم جديد":"New")+box(d.contacted,ar?"تواصل":"Contacted")+box(d.interview,ar?"إنترفيو":"Interview")+box(d.accepted,ar?"مقبول":"Accepted")+box(d.hired,ar?"اتعيّن":"Hired")+box(d.rejected,ar?"مرفوض":"Rejected")+'</div>';
    var list=function(t,rows){return'<div class="card"><div class="mute">'+t+'</div>'+(rows.length?rows.join(""):'<div class="mute">-</div>')+'</div>'};
    h+=list(ar?"أكتر الوظايف تقديماً":"Top offers",(d.top_offers||[]).map(function(o){return'<div class="row" style="padding:4px 0"><span style="flex:1" dir="auto">'+esc(o.company)+' · '+esc(o.title)+'</span><b>'+o.n+'</b></div>'}));
    h+=list(ar?"أنشط الفريق":"Most active team",(d.top_recruiters||[]).map(function(o){return'<div class="row" style="padding:4px 0"><span style="flex:1">'+esc(o.name)+'</span><span class="mute">'+o.new+(ar?" جديد · ":" new · ")+o.actions+(ar?" حركة":" actions")+'</span></div>'}));
    if(d.sources&&d.sources.length)h+=list(ar?"مصادر التقديم (من اللينكات)":"Application sources (from links)",d.sources.map(function(o){return'<div class="row" style="padding:4px 0"><span style="flex:1" dir="ltr">'+esc(o.src)+'</span><b>'+o.n+'</b></div>'}));
    h+='<div class="card"><div class="mute">'+(ar?"تقييم المكالمات":"Call ratings")+': <b>'+d.rated+'</b>'+(d.avg_rating!=null?' · '+(ar?"المتوسط ":"avg ")+'<b>'+d.avg_rating+'/5</b>':'')+' · '+(ar?"متابعات متأخرة: ":"Pending follow-ups: ")+'<b>'+d.pending_followups+'</b></div></div>'+
    '<div class="row" style="margin-top:8px"><button class="btn sm" data-wkcp="1">'+(ar?"نسخ الملخص":"Copy summary")+'</button><button class="btn sm" data-wkwa="1">'+(ar?"واتساب":"WhatsApp")+'</button></div>'}
  el.innerHTML=h}
async function wkLoad(){var ar=lang==="ar";WK.busy=true;WK.err="";wkRender();
  var r=await sb.rpc("weekly_report",{p_from:WK.from});WK.busy=false;
  if(r.error){WK.data=null;WK.err=/weekly_report|function/i.test(r.error.message||"")?(ar?"التقرير محتاج تشغّل ملف weekly_rating.sql مرة واحدة في Supabase.":"Run weekly_rating.sql once in Supabase to enable this report."):r.error.message}else WK.data=r.data;
  if(S.tab==="wk")wkRender()}
document.addEventListener("click",function(e){var b=e.target.closest("[data-wkgo],[data-wkcp],[data-wkwa]");if(!b)return;
  if(b.dataset.wkgo){var f=$("wk_f");WK.from=f&&f.value?f.value:wkDefault();wkLoad()}
  else if(b.dataset.wkcp)copy(wkText());
  else{var u="https://wa.me/?text="+encodeURIComponent(wkText()),w=null;try{w=window.open(u,"_blank","noopener")}catch(x){}if(!w)location.href=u}});


/* ---- interview question bank (owner/admin): approve or delete questions candidates submitted from /interview-bank ---- */
var IQ={rows:null,busy:false,err:""};
async function iqLoad(){if(IQ.busy)return;IQ.busy=true;try{var r=await sb.from("interview_questions").select("*").order("created_at",{ascending:false}).limit(300);IQ.err=r.error?(/interview_questions|relation|permission/i.test(r.error.message||"")?(lang==="ar"?"شغّل ملف interview_bank.sql مرة واحدة في Supabase.":"Run interview_bank.sql once in Supabase."):r.error.message):"";IQ.rows=r.error?[]:(r.data||[])}catch(e){IQ.rows=[]}IQ.busy=false;if(S.tab==="iq")iqRender()}
function iqRender(){var el=$("list");if(!el)return;var ar=lang==="ar",rows=IQ.rows||[],p=rows.filter(function(x){return!x.approved}),a=rows.filter(function(x){return x.approved});
  var h='<div class="card"><div class="name">&#10067; '+(ar?"بنك أسئلة الإنترفيو":"Interview question bank")+'</div><div class="mute" style="margin-top:4px">'+(ar?"المرشحين بيبعتوا أسئلة من صفحة /interview-bank. الأسئلة بتظهر للناس بعد ما توافق عليها. تقدر كمان تضيف سؤال بنفسك.":"Candidates submit questions from /interview-bank. They show publicly only after you approve. You can also add one yourself.")+'</div>'+(IQ.err?'<div class="mute" style="color:#ff6b6b;margin-top:6px">'+esc(IQ.err)+'</div>':'')+
    '<div class="grid2" style="margin-top:8px"><input id="iq_c" dir="auto" placeholder="'+(ar?"الشركة":"Company")+'"><input id="iq_q" dir="auto" placeholder="'+(ar?"السؤال":"Question")+'"></div><input id="iq_t" dir="auto" style="margin-top:6px" placeholder="'+(ar?"نصيحة (اختياري)":"Tip (optional)")+'"><div class="row" style="margin-top:8px"><button class="btn sm pri" data-iq="add">'+(ar?"أضف ونشر":"Add and publish")+'</button></div></div>';
  var row=function(x,ok){return'<div class="card" style="padding:10px 12px"><div class="mute">'+esc(x.company)+'</div><b dir="auto">'+esc(x.question)+'</b>'+(x.tip?'<div class="mute" dir="auto">'+esc(x.tip)+'</div>':'')+'<div class="row" style="margin-top:8px;gap:6px">'+(ok?'':'<button class="btn sm pri" data-iq="ok" data-id="'+x.id+'">'+(ar?"وافق":"Approve")+'</button>')+'<button class="btn sm" data-iq="del" data-id="'+x.id+'">'+(ar?"احذف":"Delete")+'</button></div></div>'};
  h+='<div class="mute" style="margin:8px 0">'+(ar?"في انتظار الموافقة":"Pending")+' ('+p.length+')</div>'+(p.map(function(x){return row(x,false)}).join("")||'<div class="mute">-</div>');
  h+='<div class="mute" style="margin:12px 0 8px">'+(ar?"منشورة":"Published")+' ('+a.length+')</div>'+(a.map(function(x){return row(x,true)}).join("")||'<div class="mute">-</div>');
  el.innerHTML=h}
document.addEventListener("click",async function(e){var b=e.target.closest("[data-iq]");if(!b)return;var ar=lang==="ar",act=b.dataset.iq,r;b.disabled=true;
  if(act==="add"){var c=$("iq_c").value.trim(),q=$("iq_q").value.trim(),t=$("iq_t").value.trim();if(c.length<2||q.length<5){b.disabled=false;toast(ar?"اكتب الشركة والسؤال":"Enter company and question");return}
    r=await sb.from("interview_questions").insert({company:c,question:q,tip:t||null,approved:true})}
  else if(act==="ok")r=await sb.from("interview_questions").update({approved:true}).eq("id",b.dataset.id);
  else r=await sb.from("interview_questions").delete().eq("id",b.dataset.id);
  b.disabled=false;if(r.error){toast(r.error.message);return}IQ.rows=null;iqLoad()});


/* ---- team structure export: Unit manager > Team leader > Recruiter, one row per member ---- */
function structRows(){
  var byId={};S.team.forEach(function(p){byId[p.id]=p});
  var rn={owner:"Owner",admin:"Admin",unit_manager:"Unit Manager",team_leader:"Team Leader",recruiter:"Recruiter"},rk={owner:0,admin:0,unit_manager:1,team_leader:2,recruiter:3};
  function up(p){var o={um:null,tl:null},x=p,g=0;while(x&&g++<8){if(x.role==="team_leader"&&!o.tl&&x!==p)o.tl=x;if(x.role==="unit_manager"&&!o.um&&x!==p)o.um=x;x=byId[x.parent_id]}return o}
  var rows=S.team.map(function(p){var u=up(p),um=p.role==="unit_manager"?p:u.um,par=byId[p.parent_id]||{};
    return{Unit:(um&&um.unit_name)||"",UnitManager:um?um.full_name:"",TeamLeader:p.role==="team_leader"?p.full_name:(u.tl?u.tl.full_name:""),Name:p.full_name,Role:rn[p.role]||p.role,ReportsTo:par.full_name||"",Active:p.active?"Yes":"No",Joined:p.created_at?String(p.created_at).slice(0,10):"",_k:[um?um.full_name:"~",rk[p.role]==null?9:rk[p.role],p.role==="team_leader"?p.full_name:(u.tl?u.tl.full_name:""),p.full_name]}});
  rows.sort(function(a,b){for(var i=0;i<4;i++){if(a._k[i]<b._k[i])return-1;if(a._k[i]>b._k[i])return 1}return 0});
  rows.forEach(function(r){delete r._k});return rows}
async function exportStruct(b){var ar=lang==="ar";b.disabled=true;var o=structRows(),cols=["Unit","UnitManager","TeamLeader","Name","Role","ReportsTo","Active","Joined"],fn="Apex_team_structure_"+new Date().toISOString().slice(0,10);
  try{await xlLoad();var ws=XLSX.utils.json_to_sheet(o,{header:cols});ws["!cols"]=[16,22,22,24,14,22,8,12].map(function(w){return{wch:w}});var wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,"Structure");XLSX.writeFile(wb,fn+".xlsx")}
  catch(e){var t=[cols.join(",")].concat(o.map(function(r){return cols.map(function(c){return'"'+String(r[c]).replace(/"/g,'""')+'"'}).join(",")})).join("\n"),a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["\ufeff"+t],{type:"text/csv"}));a.download=fn+".csv";document.body.appendChild(a);a.click();a.remove()}
  b.disabled=false;toast(ar?"اتحمّل ملف الهيكل":"Structure file downloaded")}
document.addEventListener("click",function(e){var b=e.target.closest("[data-struct]");if(b)exportStruct(b)});

/* ---- Home: a start screen that changes with the role ---- */
