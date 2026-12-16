/* Apex rank chip: a small always-visible "🏆 #3 this week" chip (bottom corner) that opens the leaderboard.
   Needs promotions.sql (leaderboard function). Adds its own elements only; changes nothing else. Silent if server part is missing. */
(function(){
if(window.__apexRank)return;window.__apexRank=1;
var PER="week",DATA=null,LAST=0,BUSY=false,OPEN=false;
function ar(){return(document.documentElement.lang||"en")==="ar"}
function tx(a,e){return ar()?a:e}
function cl(){try{return(typeof sb!=="undefined"&&sb)?sb:null}catch(e){return null}}
function esc(x){return String(x==null?"":x).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
var css=document.createElement("style");css.textContent=
"#apxRk{position:fixed;z-index:900;bottom:calc(14px + env(safe-area-inset-bottom,0px));inset-inline-start:max(12px,env(safe-area-inset-left,0px));min-height:44px;padding:8px 14px;border-radius:24px;border:1px solid #f4b94266;background:#16140c;color:#f4d27a;font:700 14px system-ui,sans-serif;display:none;align-items:center;gap:6px;box-shadow:0 4px 16px #0008;cursor:pointer}"+
"#apxRk.on{display:flex}#apxRk small{font-weight:500;opacity:.8}"+
"#apxLb{position:fixed;inset:0;z-index:1000;background:#000a;display:none;align-items:flex-end;justify-content:center}#apxLb.on{display:flex}"+
"#apxLb .sh{width:100%;max-width:520px;max-height:88vh;overflow:auto;background:#101012;color:#eee;border-radius:18px 18px 0 0;padding:16px 16px calc(18px + env(safe-area-inset-bottom,0px));font:15px system-ui,sans-serif}"+
"#apxLb h3{margin:0 0 10px;font-size:18px}#apxLb .tb{display:flex;gap:6px;margin-bottom:10px}"+
"#apxLb .tb button{flex:1;min-height:42px;border-radius:10px;border:1px solid #333;background:#1a1a1d;color:#ddd;font:600 14px system-ui}#apxLb .tb button.a{background:#f4b942;color:#111;border-color:#f4b942}"+
"#apxLb .r{display:flex;align-items:center;gap:10px;padding:10px;border-radius:10px;margin-bottom:6px;background:#17171a}#apxLb .r.me{background:#2a2410;border:1px solid #f4b942}"+
"#apxLb .n{width:34px;text-align:center;font-weight:800}#apxLb .nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#apxLb .pt{font-weight:700;color:#f4d27a}"+
"#apxLb .x{width:100%;min-height:44px;margin-top:8px;border-radius:10px;border:1px solid #333;background:#1a1a1d;color:#ddd;font:600 14px system-ui}#apxLb .mu{opacity:.7;font-size:13px;margin:8px 0}";
document.head.appendChild(css);
var chip=document.createElement("button");chip.id="apxRk";chip.type="button";document.body.appendChild(chip);
var ov=document.createElement("div");ov.id="apxLb";document.body.appendChild(ov);
function medal(n){return n===1?"🥇":n===2?"🥈":n===3?"🥉":"#"+n}
function pname(){return tx(PER==="week"?"هذا الأسبوع":"هذا الشهر",PER==="week"?"this week":"this month")}
function paintChip(){
  if(!DATA){chip.classList.remove("on");return}
  chip.classList.add("on");
  chip.innerHTML="🏆 "+medal(DATA.my_rank)+" <small>"+esc(pname())+" · "+DATA.my_points+" "+tx("نقطة","pts")+"</small>";
}
function paintSheet(){
  if(!OPEN)return;
  var top=(DATA&&DATA.top)||[],me=DATA?DATA.my_rank:0,inTop=false;
  var rows=top.map(function(r){var mine=DATA&&r.rank===me&&r.points===DATA.my_points;if(mine)inTop=true;
    return'<div class="r'+(mine?" me":"")+'"><span class="n">'+medal(r.rank)+'</span><span class="nm">'+esc(r.name)+(mine?" ("+tx("إنت","you")+")":"")+'</span><span class="pt">'+r.points+'</span></div>'}).join("");
  if(DATA&&!inTop)rows+='<div class="r me"><span class="n">#'+me+'</span><span class="nm">'+tx("إنت","You")+'</span><span class="pt">'+DATA.my_points+'</span></div>';
  if(!top.length)rows='<div class="mu">'+tx("لسه مفيش نقاط الفترة دي. أول تعيين بيحطك في القايمة!","No points yet this period. Your first hire puts you on the board!")+'</div>';
  ov.innerHTML='<div class="sh"><h3>🏆 '+tx("الترتيب","Leaderboard")+'</h3><div class="tb"><button data-p="week" class="'+(PER==="week"?"a":"")+'">'+tx("الأسبوع","Week")+'</button><button data-p="month" class="'+(PER==="month"?"a":"")+'">'+tx("الشهر","Month")+'</button></div>'+rows+
   '<div class="mu">'+tx("النقاط بتتحسب من التعيينات المؤكدة. الترتيب بيتحدّث تلقائي.","Points come from confirmed hires. Updates automatically.")+'</div><button class="x" data-c="1">'+tx("إغلاق","Close")+'</button></div>';
}
async function load(force){
  var c=cl();if(!c||BUSY)return;if(!force&&Date.now()-LAST<60000)return;BUSY=true;
  try{var s=await c.auth.getSession();if(!s||!s.data||!s.data.session){BUSY=false;return}
    var r=await c.rpc("leaderboard",{p_period:PER});
    LAST=Date.now();DATA=(!r.error&&r.data&&r.data.top)?r.data:null
  }catch(e){DATA=null}
  BUSY=false;paintChip();paintSheet();
}
chip.addEventListener("click",function(){OPEN=true;ov.classList.add("on");paintSheet();load(true)});
ov.addEventListener("click",function(e){
  if(e.target===ov||e.target.closest("[data-c]")){OPEN=false;ov.classList.remove("on");return}
  var b=e.target.closest("[data-p]");if(b){PER=b.getAttribute("data-p");DATA=null;paintSheet();load(true)}
});
setInterval(function(){if(!document.hidden)load(false)},90000);
setInterval(function(){load(false)},4000); /* picks up the login as soon as it happens, then the 60s cache applies */
window.apexRankRefresh=function(){load(true)};
})();
