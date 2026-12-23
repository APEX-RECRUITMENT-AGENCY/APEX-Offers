/* Apex home sections: live numbers from the Offers sheet, "How it works", and the companies with open offers right now.
   Use: put <div id="apexHome"></div> where you want it on index.html, and <script src="apex-home.js" defer></script> before </body>.
   Numbers are real (read from the sheet when the page opens). Nothing here promises a job or a result. */
(function(){
var box=document.getElementById("apexHome");if(!box||box.__done)return;box.__done=1;
var SHEET="https://docs.google.com/spreadsheets/d/1HJ8X35XIMYZoDQwoOSkvjhuU7HduyXPwOR15GGMNe8c/gviz/tq?tqx=out:csv&headers=1&sheet=Offers";
function esc(x){return String(x==null?"":x).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function parseCSV(t){var rows=[],r=[],f="",q=false,i,ch;
  for(i=0;i<t.length;i++){ch=t[i];
    if(q){if(ch==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=ch}
    else if(ch==='"')q=true;else if(ch===","){r.push(f);f=""}
    else if(ch==="\n"||ch==="\r"){if(ch==="\r"&&t[i+1]==="\n")i++;r.push(f);f="";rows.push(r);r=[]}else f+=ch}
  if(f!==""||r.length){r.push(f);rows.push(r)}return rows}
function stats(t){var rows=parseCSV(t);if(rows.length<2)return null;var h=rows[0].map(function(x){return x.trim().toLowerCase()}),is=h.indexOf("status"),ic=h.indexOf("company"),ip=h.indexOf("position"),n=0,cs=[];
  if(is<0||ic<0)return null;
  for(var i=1;i<rows.length;i++){var r=rows[i];if(/^active$/i.test((r[is]||"").trim())&&(r[ic]||"").trim()&&(ip<0||(r[ip]||"").trim())){n++;var c=r[ic].trim();if(cs.indexOf(c)<0)cs.push(c)}}
  cs.sort(function(a,b){return a.toLowerCase()<b.toLowerCase()?-1:1});return{offers:n,companies:cs}}
var css=".apxH{--ink:#e6e8ea;--mute:#9a9ea3;--line:#2b2d31;--card:#141416;--acc:#d91616;max-width:1080px;margin:0 auto;padding:36px max(16px,env(safe-area-inset-right,0px)) 36px max(16px,env(safe-area-inset-left,0px));color:var(--ink);font-family:\"IBM Plex Sans Arabic\",\"Cairo\",system-ui,sans-serif;line-height:1.55}"+
".apxH *{box-sizing:border-box}.apxH h2{font:800 clamp(22px,4.5vw,32px)/1.15 \"Cairo\",system-ui,sans-serif;margin:0 0 6px;letter-spacing:-.01em}.apxH .sub{color:var(--mute);margin:0 0 18px}"+
".apxH .stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px;margin-bottom:34px}"+
".apxH .st{background:var(--card);border:1px solid var(--line);border-left:3px solid var(--acc);border-radius:14px;padding:16px}.apxH .st b{display:block;font:800 38px/1 \"Cairo\",system-ui,sans-serif}.apxH .st span{color:var(--mute);font-size:14px}"+
".apxH .steps{list-style:none;margin:0 0 34px;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px;counter-reset:s}"+
".apxH .steps li{counter-increment:s;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:16px 16px 16px 58px;position:relative;min-width:0}"+
".apxH .steps li::before{content:counter(s);position:absolute;left:14px;top:14px;width:32px;height:32px;border-radius:50%;background:linear-gradient(180deg,#f02a2a,#a50f0f);color:#fff;font:800 16px \"Cairo\",sans-serif;display:grid;place-items:center}"+
".apxH .steps b{display:block;margin-bottom:2px}.apxH .steps span{color:var(--mute);font-size:14px}"+
".apxH .chips{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:26px}.apxH .chip{padding:6px 14px;border-radius:999px;background:#2a1214;border:1px solid #5a1c1f;color:#f0d6d6;font-weight:600;font-size:14px}"+
".apxH .cta{display:flex;flex-wrap:wrap;gap:10px}.apxH .cta a{display:inline-block;padding:12px 20px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--ink);text-decoration:none;font-weight:700;min-height:46px}.apxH .cta a.p{background:linear-gradient(180deg,#f02a2a,#a50f0f);border-color:#ff4a4a;color:#fff}"+
".apxH a:focus-visible{outline:3px solid #c4c8cc;outline-offset:2px}.apxH .note{color:var(--mute);font-size:13px;margin-top:14px}";
var st=document.createElement("style");st.textContent=css;document.head.appendChild(st);
var STEPS=[["Pick an offer","Browse the open offers and filter by language, work mode and graduation status."],["Apply with a short voice note","Tell us about yourself so employers can hear your English."],["We review and contact you","A recruiter from our team reaches out to you by phone or WhatsApp."],["Prepare for the interview","We share the interview details we have for the company, like the format and the typical questions."],["Interview with the company","The employer makes the hiring decision. You can follow your application status anytime."]];
function paint(d,live){
  var h='<div class="apxH"><h2>Apex Recruitment Agency, in numbers</h2><p class="sub">'+(live?"Live from our offers list.":"Last known numbers from our offers list.")+'</p>'+
  '<div class="stats"><div class="st"><b data-n="'+d.offers+'">'+d.offers+'</b><span>Open offers right now</span></div><div class="st"><b data-n="'+d.companies.length+'">'+d.companies.length+'</b><span>Companies hiring</span></div><div class="st"><b>'+esc(new Date().toLocaleDateString("en-GB",{day:"numeric",month:"short"}))+'</b><span>Offers list checked today</span></div></div>'+
  '<h2>How it works</h2><p class="sub">From your application to your interview.</p><ol class="steps">'+STEPS.map(function(s){return'<li><b>'+esc(s[0])+'</b><span>'+esc(s[1])+'</span></li>'}).join("")+'</ol>'+
  (d.companies.length?'<h2>Companies with open offers</h2><p class="sub">Updated whenever we add or close an offer.</p><div class="chips">'+d.companies.map(function(c){return'<span class="chip">'+esc(c)+'</span>'}).join("")+'</div>':'')+
  '<div class="cta"><a class="p" href="offers">Browse offers</a><a href="track">Track my application</a><a href="prep">Interview prep</a></div>'+
  '<p class="note">Apex Recruitment Agency helps candidates apply and prepare. Hiring decisions are made by the employers.</p></div>';
  box.innerHTML=h;
  if(!window.matchMedia||!matchMedia("(prefers-reduced-motion: reduce)").matches)box.querySelectorAll("[data-n]").forEach(function(el){var n=+el.getAttribute("data-n"),t0=performance.now();(function f(t){var k=Math.min(1,(t-t0)/700);el.textContent=Math.round(n*k);if(k<1)requestAnimationFrame(f)})(t0)})}
var cached=null;try{cached=JSON.parse(localStorage.getItem("apexHomeStats")||"null")}catch(e){}
if(cached&&cached.offers)paint(cached,false);
fetch(SHEET+"&t="+Date.now(),{cache:"no-store"}).then(function(r){if(!r.ok)throw 0;return r.text()}).then(function(t){var d=stats(t);if(!d||!d.offers)throw 0;paint(d,true);try{localStorage.setItem("apexHomeStats",JSON.stringify(d))}catch(e){}}).catch(function(){if(!cached)box.innerHTML=""});
})();
