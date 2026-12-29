/* Apex: "Continue with Google" button + sign-up that REQUIRES a phone number (works with signup-lock/signup_lock.sql).
   Adds one button to the login card, and takes over the "Finish setup" step when an invite code is typed.
   Uses the page globals: sb, lang, S, T, toast, boot, render, urlCode, errMsg.
   زرار تسجيل جوجل + التسجيل بكود الدعوة بيبعت رقم الموبايل للسيرفر (إلزامي). */
(function(){
  if(window.__apexGoogle)return;window.__apexGoogle=1;
  var KEY="apexInvite";
  function ar(){return typeof lang!=="undefined"&&lang==="ar"}
  function tx(a,e){return ar()?a:e}
  function $i(id){return document.getElementById(id)}
  function say(m){try{toast(m)}catch(x){alert(m)}}
  function tt(k,fb){try{var v=T(k);return v&&v!==k?v:fb}catch(x){return fb}}
  var G='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1.1.7-2.5 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9H1.4v3.1A12 12 0 0 0 12 24z"/><path fill="#FBBC05" d="M5.4 14.4a7.2 7.2 0 0 1 0-4.6V6.7H1.4a12 12 0 0 0 0 10.8z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.4 6.7l4 3.1C6.3 6.9 8.9 4.8 12 4.8z"/></svg>';

  function friendly(msg){
    msg=String(msg||"");
    if(/phone already/i.test(msg))return tx("الرقم ده مسجّل قبل كده بحساب تاني. لو ده رقمك كلّم الإدارة.","This phone number is already registered to another account.");
    if(/email already|database error/i.test(msg))return tx("الإيميل ده (أو شكل تاني منه، زي جيميل بنقط أو +) مسجّل قبل كده.","This email (or a variant of it, like a Gmail with dots or +) is already registered.");
    if(/invalid phone|phone required/i.test(msg))return tt("badPhone",tx("اكتب رقم موبايل مصري صحيح، مثلاً 01012345678","Enter a valid Egyptian mobile number, e.g. 01012345678"));
    if(/invalid code/i.test(msg))return tt("badCode",tx("كود الدعوة غلط أو مستخدم قبل كده","Invalid or already used invite code"));
    if(/already registered/i.test(msg))return tt("already",tx("الحساب ده مسجّل قبل كده","This account is already registered"));
    try{return errMsg({message:msg})}catch(x){return msg}
  }

  /* ---- add the button / hints to whatever screen is showing ---- */
  var user=null,asked=false;
  function getUser(cb){
    if(user||asked||!window.sb||!sb.auth||!sb.auth.getUser)return;asked=true;
    sb.auth.getUser().then(function(r){user=(r&&r.data&&r.data.user)||null;if(user)inject()}).catch(function(){});
  }
  function inject(){
    var lg=document.querySelector('[data-act="login"]');
    if(lg&&!$i("apexGoogleBox")){
      var row=lg.closest(".row")||lg.parentNode,box=document.createElement("div");
      box.id="apexGoogleBox";box.style.cssText="margin-top:12px;text-align:center";
      box.innerHTML='<div class="mute" style="margin:6px 0">'+tx("أو","or")+'</div>'+
        '<button class="btn" id="apexGoogle" type="button" style="width:100%;display:flex;align-items:center;justify-content:center;gap:10px;min-height:44px">'+G+'<span>'+tx("تسجيل الدخول بواسطة Google","Continue with Google")+'</span></button>'+
        '<p class="mute" style="margin:10px 0 0;font-size:13px">'+tx("التسجيل بكود دعوة ورقم موبايل. كل رقم وكل إيميل ليهم حساب واحد بس.","Sign-up needs an invite code and a mobile number. One account per phone number and per email.")+'</p>';
      row.insertAdjacentElement("afterend",box);
    }
    var fin=document.querySelector('[data-act="finish"]');
    if(fin){
      getUser();
      var cd=$i("cd"),nm=$i("nm"),ph=$i("ph");
      if(cd&&!cd.value){try{var s=localStorage.getItem(KEY);if(s)cd.value=s}catch(x){}}
      if(nm&&!nm.value&&user){var md=user.user_metadata||{};var n=md.full_name||md.name||"";if(n)nm.value=n}
      if(ph&&!$i("apexPhoneNote")){
        var p=document.createElement("p");p.id="apexPhoneNote";p.className="mute";p.style.cssText="margin:4px 0 0;font-size:13px";
        p.textContent=tx("رقم الموبايل إجباري، لازم يكون رقمك أنت، وما ينفعش يتسجّل بيه حساب تاني.","The mobile number is required. It must be yours, and it can only be used for one account.");
        ph.insertAdjacentElement("afterend",p);
      }
    }
  }
  var pend=false;
  function later(){if(pend)return;pend=true;(window.requestAnimationFrame||setTimeout)(function(){pend=false;try{inject()}catch(x){}})}
  function watch(){var app=$i("app");if(!app){setTimeout(watch,200);return}new MutationObserver(later).observe(app,{childList:true,subtree:true});later()}
  watch();

  /* ---- Google ---- */
  document.addEventListener("click",async function(e){
    var g=e.target.closest&&e.target.closest("#apexGoogle");if(!g)return;
    e.preventDefault();
    if(!window.sb||!sb.auth){say(tx("الاتصال مش جاهز، حدّث الصفحة","Not connected, reload the page"));return}
    try{if(typeof urlCode!=="undefined"&&urlCode)localStorage.setItem(KEY,urlCode)}catch(x){}
    g.disabled=true;
    try{
      var r=await sb.auth.signInWithOAuth({provider:"google",options:{redirectTo:location.origin+location.pathname,queryParams:{prompt:"select_account"}}});
      if(r&&r.error){g.disabled=false;say(r.error.message)}
    }catch(x){g.disabled=false;say(String(x&&x.message||x))}
  },false);

  /* ---- sign-up with email: friendlier error ---- */
  document.addEventListener("click",async function(e){
    var b=e.target.closest&&e.target.closest('[data-act="signup"]');if(!b)return;
    e.stopImmediatePropagation();e.preventDefault();
    var em=($i("em")||{}).value||"",pw=($i("pw")||{}).value||"";em=em.trim();
    if(!em||!pw){say(tx("اكتب الإيميل وكلمة السر","Enter your email and password"));return}
    if(b.disabled)return;b.disabled=true;
    try{
      var r=await sb.auth.signUp({email:em,password:pw});
      if(r.error)say(friendly(r.error.message));
      else if(!r.data.session){S.msg=tt("confirm",tx("افتح الإيميل وأكّد الحساب","Check your email to confirm"));render()}
      else boot();
    }catch(x){say(String(x&&x.message||x))}
    b.disabled=false;
  },true);

  /* ---- finish setup WITH an invite code: phone goes to the server and is required ---- */
  document.addEventListener("click",async function(e){
    var b=e.target.closest&&e.target.closest('[data-act="finish"]');if(!b)return;
    var cd=(($i("cd")||{}).value||"").trim();
    if(!cd)return;                       /* no code = first owner account: original flow */
    e.stopImmediatePropagation();e.preventDefault();
    if(b.disabled)return;
    var nm=(($i("nm")||{}).value||"").trim();
    if(nm.length<2){say(tt("name",tx("الاسم بالكامل","Full name")));return}
    var pd=String((($i("ph")||{}).value||"")).replace(/\D/g,"").replace(/^(0020|20)/,"0");
    if(pd.length===10&&pd[0]==="1")pd="0"+pd;
    if(!/^01[0125]\d{8}$/.test(pd)){say(friendly("invalid phone"));if($i("ph"))$i("ph").focus();return}
    b.disabled=true;
    try{
      var r=await sb.rpc("redeem_invite",{p_code:cd,p_name:nm,p_phone:pd});
      if(r.error){say(friendly(r.error.message));b.disabled=false;return}
      try{localStorage.removeItem(KEY)}catch(x){}
      boot();
    }catch(x){say(String(x&&x.message||x));b.disabled=false}
  },true);
})();
