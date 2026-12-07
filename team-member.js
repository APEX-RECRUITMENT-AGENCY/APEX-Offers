/* ---- member page: tap a team member to see his candidates + his team leader / unit manager ---- */
S.mem=null;S.memPer="a";S.memSt="";
function memSub(p){var out=[],st=[p.id],g=0;while(st.length&&g++<500){var id=st.pop();var x=S.team.find(function(y){return y.id===id});if(x)out.push(id);S.team.forEach(function(k){if(k.parent_id===id)st.push(k.id)})}return out}
function memUp(p){var o={tl:null,um:null},x=S.team.find(function(y){return y.id===p.parent_id}),g=0;while(x&&g++<8){if(x.role==="team_leader"&&!o.tl)o.tl=x;if(x.role==="unit_manager"&&!o.um)o.um=x;x=S.team.find(function(y){return y.id===x.parent_id})}return o}
function memIn(a){if(S.memPer==="a")return true;var d=S.memPer==="w"?7:30,W=d*864e5,now=Date.now();return now-new Date(a.created_at)<=W||(a.interview_at&&Math.abs(now-new Date(a.interview_at))<=W)}
function memLink(p){return p?'<a href="#" data-mem="'+esc(p.id)+'" style="color:var(--acc)">'+esc(p.full_name)+'</a>':'—'}
function memView(){
  var p=S.team.find(function(x){return x.id===S.mem}),ar=lang==="ar";if(!p){S.mem=null;return""}
  var ids={};memSub(p).forEach(function(i){ids[i]=1});var isR=Object.keys(ids).length===1,lead=p.role==="recruiter"||p.role==="senior_recruiter"||p.role==="team_leader";
  var base0=S.apps.filter(function(a){return ids[a.recruiter_id]&&memIn(a)}),cnt={};base0.forEach(function(a){cnt[a.status]=(cnt[a.status]||0)+1});
  var list=base0.filter(function(a){return!S.memSt||a.status===S.memSt}),up=memUp(p);
  var h='<div class="row" style="margin-bottom:10px"><button class="btn sm" data-memback="1">← '+(ar?"رجوع للفريق":"Back to team")+'</button></div>'+
  '<div class="card"><div class="row" style="gap:12px"><span class="av">'+esc((p.full_name||"?").trim().charAt(0).toUpperCase())+'</span><span class="name" style="flex:1">'+esc(p.full_name)+'</span><span class="badge">'+rl(p.role)+'</span></div>'+
  '<div class="mute" style="margin-top:8px">'+(p.role==="recruiter"||p.role==="senior_recruiter"?(ar?"التيم ليدر: ":"Team Leader: ")+memLink(up.tl)+' · ':"")+(lead?(ar?"اليونيت مانجر: ":"Unit Manager: ")+memLink(up.um):"")+(p.parent_id&&!lead?(ar?"بيتبع: ":"Reports to: ")+memLink(S.team.find(function(y){return y.id===p.parent_id})):"")+'</div>'+
  (p.phone?'<div class="mute" dir="ltr" style="margin-top:6px;text-align:start">&#128222; '+esc(p.phone)+' <a href="https://wa.me/'+waNum(p.phone)+'" target="_blank" rel="noopener">WhatsApp</a></div>':'')+'</div>';
  h+='<div class="chips" style="margin-top:10px">'+[["w",ar?"أسبوع":"Week"],["m",ar?"شهر":"Month"],["a",ar?"الكل":"All"]].map(function(x){return'<button class="chip'+(S.memPer===x[0]?" on":"")+'" data-memper="'+x[0]+'">'+x[1]+'</button>'}).join("")+'</div>';
  h+='<div class="chips" style="margin-top:8px"><button class="chip'+(!S.memSt?" on":"")+'" data-memst="">'+(ar?"كل الحالات":"All")+' '+base0.length+'</button>'+ST.filter(function(s){return cnt[s]}).map(function(s){return'<button class="chip'+(S.memSt===s?" on":"")+'" data-memst="'+s+'">'+(SI[s]||"")+" "+T("st")[s]+' '+cnt[s]+'</button>'}).join("")+'</div>';
  if(!list.length)return h+'<p class="mute" style="margin-top:12px">'+(ar?"مفيش مرشحين.":"No candidates.")+'</p>';
  return h+list.map(function(a){var r=!isR&&a.recruiter_id?" · "+esc(nameOf(a.recruiter_id)):"";
    return'<div class="card" data-cand="'+esc(a.id)+'" style="cursor:pointer"><div class="row"><span class="name" style="flex:1">'+esc(a.full_name)+'</span><span class="pill">'+(SI[a.status]||"")+" "+esc(T("st")[a.status]||a.status)+'</span></div><div class="mute" style="margin-top:4px">'+esc(a.job_company||"")+(a.job_title?" - "+esc(a.job_title):"")+r+" · "+(a.created_at?new Date(a.created_at).toLocaleDateString("en-GB"):"")+'</div></div>'}).join("")}
var _teamHTMLM=teamHTML;teamHTML=function(){return S.mem?memView():_teamHTMLM()};
document.addEventListener("click",function(e){
  if(e.target.closest("[data-tab]")){S.mem=null;return}
  var m=e.target.closest("[data-mem]");if(m){e.preventDefault();e.stopPropagation();S.mem=m.dataset.mem;S.memPer="a";S.memSt="";S.tab="team";render();window.scrollTo(0,0);return}
  var b=e.target.closest("[data-memback]");if(b){S.mem=null;render();return}
  var pr=e.target.closest("[data-memper]");if(pr){S.memPer=pr.dataset.memper;render();return}
  var st=e.target.closest("[data-memst]");if(st){S.memSt=st.dataset.memst;render()}},true);
