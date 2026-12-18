/* Apex "Forgot password": adds a link under the login buttons + the screen where the user chooses a new password.
   Needs nothing in the database. In Supabase: Authentication > URL Configuration > Redirect URLs must include the team page address.
   It only ADDS elements; it never changes the app's own login. Load it after the other scripts. */
(function(){
if(window.__apexReset)return;window.__apexReset=1;
var HASH=(location.hash||"")+"&"+(location.search||"");
var RECOVERY=/type=recovery/.test(HASH),shown=false,cool=0;
function ar(){try{if(typeof lang!=="undefined")return lang==="ar"}catch(e){}try{return(localStorage.getItem("apexLang")||document.documentElement.lang)==="ar"}catch(e){return false}}
function tx(a,e){return ar()?a:e}
function cl(){try{return(typeof sb!=="undefined"&&sb)?sb:null}catch(e){return null}}
function esc(x){return String(x==null?"":x).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
var st=document.createElement("style");st.textContent="#apxFg{margin-top:12px}#apxFg button{background:none;border:0;color:var(--hl,#c4c8cc);text-decoration:underline;text-underline-offset:4px;cursor:pointer;font:inherit;min-height:44px;padding:6px 2px}"+
"#apxFgT{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#e6e8ea;color:#0a0a0b;padding:10px 18px;border-radius:14px;z-index:2000;max-width:90vw;display:none;text-align:center}"+
"#apxRs{position:fixed;inset:0;z-index:1900;background:rgba(0,0,0,.82);display:none;align-items:center;justify-content:center;padding:16px}#apxRs.on{display:flex}"+
"#apxRs .b{width:min(420px,100%);background:#141416;border:1px solid #2b2d31;border-left:3px solid #d91616;border-radius:14px;padding:18px;color:#e6e8ea}#apxRs h2{margin:0 0 6px}#apxRs label{display:block;margin:10px 0 4px;color:#9a9ea3;font-size:14px}"+
"#apxRs input{width:100%;min-height:44px;background:#141416;color:#e6e8ea;border:1px solid #3a2a2c;border-radius:10px;padding:10px 12px;font:inherit}#apxRs .e{color:#ff8a80;min-height:22px;margin-top:8px;font-size:14px}"+
"#apxRs button{margin-top:12px;width:100%;min-height:46px;border-radius:10px;border:1px solid #ff4a4a;background:linear-gradient(180deg,#f02a2a,#a50f0f);color:#fff;font:700 16px system-ui,sans-serif;cursor:pointer}#apxRs button:disabled{opacity:.5}";
document.head.appendChild(st);
var T=document.createElement("div");T.id="apxFgT";document.body.appendChild(T);
function say(m){T.textContent=m;T.style.display="block";clearTimeout(say.h);say.h=setTimeout(function(){T.style.display="none"},5000)}

/* ---- the link under the login buttons ---- */
function decorate(){
  var em=document.getElementById("em"),pw=document.getElementById("pw"),lg=document.querySelector('[data-act="login"]');
  if(!em||!pw||!lg||document.getElementById("apxFg"))return;
  var box=lg.closest(".row")||lg.parentNode,d=document.createElement("div");d.id="apxFg";
  d.innerHTML='<button type="button" data-apxfg="1">'+tx("نسيت كلمة السر؟","Forgot password?")+'</button>';
  box.parentNode.insertBefore(d,box.nextSibling);
}
new MutationObserver(decorate).observe(document.documentElement,{childList:true,subtree:true});decorate();

document.addEventListener("click",async function(e){
  var b=e.target.closest&&e.target.closest("[data-apxfg]");if(!b)return;
  var c=cl(),em=document.getElementById("em"),v=em?em.value.trim():"";
  if(!c)return say(tx("السيستم مش متوصل دلوقتي","The system is not connected right now"));
  if(!v||v.indexOf("@")<1){if(em)em.focus();return say(tx("اكتب الإيميل بتاعك فوق الأول","Type your email above first"))}
  if(Date.now()<cool)return say(tx("استنى دقيقة وجرّب تاني","Wait a minute and try again"));
  cool=Date.now()+60000;b.disabled=true;setTimeout(function(){b.disabled=false},60000);
  try{
    var r=await c.auth.resetPasswordForEmail(v,{redirectTo:location.origin+location.pathname});
    if(r&&r.error){var m=String(r.error.message||"");
      say(/rate|seconds|limit/i.test(m)?tx("بعتنا لك كذا طلب. استنى شوية وجرّب تاني","Too many requests. Wait a bit and try again"):tx("حصلت مشكلة. جرّب بعد شوية أو كلّم الأونر","Something went wrong. Try again later or contact the owner"));
      cool=0;b.disabled=false;return}
    say(tx("لو الإيميل ده مسجّل عندنا هيوصلك لينك خلال دقيقة. شوف الـ Spam كمان.","If this email is registered, a link will arrive within a minute. Check Spam too."));
  }catch(x){say(tx("حصلت مشكلة. جرّب تاني","Something went wrong. Try again"));cool=0;b.disabled=false}
});

/* ---- the screen where the user chooses a new password (opens from the email link) ---- */
var R=document.createElement("div");R.id="apxRs";document.body.appendChild(R);
function openReset(){
  if(shown)return;shown=true;
  R.innerHTML='<div class="b" dir="'+(ar()?"rtl":"ltr")+'"><h2>'+tx("كلمة سر جديدة","New password")+'</h2><div style="color:#9a9ea3;font-size:14px">'+tx("اختار كلمة سر جديدة (٨ حروف أو أكتر).","Choose a new password (8 characters or more).")+'</div>'+
   '<label>'+tx("كلمة السر الجديدة","New password")+'</label><input id="apxN1" type="password" autocomplete="new-password" dir="ltr">'+
   '<label>'+tx("أكّد كلمة السر","Confirm password")+'</label><input id="apxN2" type="password" autocomplete="new-password" dir="ltr">'+
   '<div class="e" id="apxRe"></div><button type="button" id="apxRsv">'+tx("حفظ","Save")+'</button></div>';
  R.classList.add("on");
  document.getElementById("apxRsv").onclick=async function(){
    var a=document.getElementById("apxN1").value,b=document.getElementById("apxN2").value,er=document.getElementById("apxRe"),btn=this;
    if(a.length<8){er.textContent=tx("كلمة السر لازم تكون ٨ حروف على الأقل","Password must be at least 8 characters");return}
    if(a!==b){er.textContent=tx("الكلمتين مش زي بعض","The two passwords do not match");return}
    var c=cl();if(!c){er.textContent=tx("السيستم مش متوصل","Not connected");return}
    btn.disabled=true;er.textContent="";
    try{var r=await c.auth.updateUser({password:a});
      if(r&&r.error){er.textContent=/expired|invalid|session/i.test(String(r.error.message))?tx("اللينك انتهت صلاحيته. اطلب لينك جديد من صفحة الدخول.","This link has expired. Request a new one from the login page."):String(r.error.message||"Error").slice(0,140);btn.disabled=false;return}
      R.innerHTML='<div class="b"><h2>'+tx("تمام ✅","Done ✅")+'</h2><div style="margin-top:6px">'+tx("كلمة السر اتغيّرت.","Your password was changed.")+'</div><button type="button" id="apxRok">'+tx("كمّل","Continue")+'</button></div>';
      document.getElementById("apxRok").onclick=function(){location.replace(location.pathname)};
    }catch(x){er.textContent=tx("حصلت مشكلة. جرّب تاني","Something went wrong. Try again");btn.disabled=false}
  };
}
(function wait(i){var c=cl();
  if(c){try{c.auth.onAuthStateChange(function(ev){if(ev==="PASSWORD_RECOVERY")openReset()})}catch(e){}if(RECOVERY)openReset();return}
  if(i<40)setTimeout(function(){wait(i+1)},250)})(0);
})();
