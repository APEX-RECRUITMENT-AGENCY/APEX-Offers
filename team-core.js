var CFG=window.APEX_CONFIG||{},sb=null;
try{if(CFG.SUPABASE_URL&&CFG.SUPABASE_ANON_KEY&&window.supabase)sb=window.supabase.createClient(CFG.SUPABASE_URL,CFG.SUPABASE_ANON_KEY)}catch(e){}
var I={
en:{title:"Team",login:"Log in",signup:"Sign up",email:"Email",password:"Password",name:"Full name",phone:"Mobile number (WhatsApp) *",badPhone:"Mobile number is required, e.g. 01012345678",code:"Invite code",ownerHint:"Leave the code empty only if you are the first account (the owner).",finish:"Finish setup",logout:"Log out",lang:"العربية",
cand:"Candidates",team:"Team",invites:"Invites",search:"Search name, phone or job",all:"All",none:"No candidates yet.",notes:"Notes",saved:"Saved",copy:"Copy",copied:"Copied",myLink:"Your referral link (candidates who apply through it are yours)",assign:"Recruiter",unassigned:"Unassigned",
newInvite:"New invite",role:"Role",reportsTo:"Reports to",create:"Create code",unused:"Unused",used:"Used",link:"Registration link",active:"Active",disabled:"Disabled",disable:"Disable",enable:"Enable",call:"Call",wa:"WhatsApp",count:"candidates",
confirm:"Account created. Open the confirmation email, then log in.",badCode:"Invalid or already used code.",ownerExists:"An owner already exists. Enter an invite code.",already:"This account is already set up or disabled. Contact the owner.",noCfg:"The system is not connected yet. Fill in config.js.",
age:"Age",grad:"Graduation",eng:"English",job:"Job",del:"Delete",
st:{new:"New",contacted:"Contacted",interview:"Interview",accepted:"Accepted",awaiting_client:"Awaiting client validation",validated:"Validated",hired:"Hired",rejected:"Rejected",no_answer:"No answer"},
ro:{owner:"Owner",admin:"Admin",unit_manager:"Unit Manager",team_leader:"Team Leader",senior_recruiter:"Senior Recruiter",recruiter:"Recruiter"}},
ar:{title:"الفريق",login:"دخول",signup:"حساب جديد",email:"الإيميل",password:"كلمة السر",name:"الاسم بالكامل",phone:"رقم الموبايل (واتساب) *",badPhone:"رقم الموبايل مطلوب، مثال: 01012345678",code:"كود الدعوة",ownerHint:"سيب الكود فاضي فقط لو انت أول حساب (المالك).",finish:"إنهاء التسجيل",logout:"خروج",lang:"English",
cand:"المرشحين",team:"الفريق",invites:"الدعوات",search:"ابحث بالاسم أو الرقم أو الوظيفة",all:"الكل",none:"مفيش مرشحين لسه.",notes:"ملاحظات",saved:"اتحفظ",copy:"نسخ",copied:"اتنسخ",myLink:"لينكك الخاص (المرشحين اللي يقدموا منه بيتسجلوا ليك)",assign:"الريكروتر",unassigned:"غير معيّن",
newInvite:"دعوة جديدة",role:"الوظيفة",reportsTo:"يتبع",create:"إنشاء كود",unused:"غير مستخدم",used:"مستخدم",link:"لينك التسجيل",active:"شغال",disabled:"موقوف",disable:"إيقاف",enable:"تشغيل",call:"اتصال",wa:"واتساب",count:"مرشح",
confirm:"اتعمل الحساب. افتح إيميل التأكيد وبعدها سجّل دخول.",badCode:"الكود غلط أو اتستخدم قبل كده.",ownerExists:"المالك موجود بالفعل. اكتب كود الدعوة.",already:"الحساب ده متسجل بالفعل أو موقوف. كلّم المالك.",noCfg:"النظام لسه مش متوصل. املا ملف config.js.",
age:"السن",grad:"التخرج",eng:"الإنجليزي",job:"الوظيفة",del:"حذف",
st:{new:"جديد",contacted:"تم التواصل",interview:"انترفيو",accepted:"مقبول",awaiting_client:"مستني تأكيد العميل",validated:"تم التحقق",hired:"اتعيّن",rejected:"مرفوض",no_answer:"مردش"},
ro:{owner:"المالك",admin:"أدمن",unit_manager:"يونيت مانجر",team_leader:"تيم ليدر",senior_recruiter:"سينيور ريكروتر",recruiter:"ريكروتر"}}};
var lang="en";try{lang=localStorage.getItem("apexLang")||"en"}catch(e){}
function T(k){return(I[lang][k]!=null?I[lang][k]:I.en[k])||k}
var SI={new:"\ud83c\udd95",contacted:"\ud83d\udcde",interview:"\ud83c\udfa4",accepted:"\u2705",awaiting_client:"\u23f3",validated:"\ud83d\udee1\ufe0f",hired:"\ud83c\udf89",rejected:"\u274c",no_answer:"\ud83d\udcf5"};
var RI={owner:"\ud83d\udc51",admin:"\ud83d\udee0\ufe0f",unit_manager:"\ud83c\udfe2",team_leader:"\u2b50",senior_recruiter:"\ud83e\udd48",recruiter:"\ud83d\udc64"};
function stl(s){return (SI[s]||"")+" "+(T("st")[s]||s)}
function rl(r){return (RI[r]||"")+" "+(T("ro")[r]||r)}
var ST=["new","contacted","interview","accepted","awaiting_client","validated","hired","rejected","no_answer"];
var RANK={owner:0,admin:1,unit_manager:2,team_leader:3,senior_recruiter:4,recruiter:5};
var INV={owner:["admin","unit_manager","team_leader","senior_recruiter","recruiter"],admin:["unit_manager","team_leader","senior_recruiter","recruiter"],unit_manager:["team_leader","senior_recruiter","recruiter"],team_leader:["senior_recruiter","recruiter"],senior_recruiter:["recruiter"],recruiter:[]};
var S={session:null,me:null,team:[],apps:[],invites:[],notifs:[],anns:[],vq:[],pq:[],pf:"pending",vf:"pending",tab:"apps",filter:"",q:"",msg:"",cand:null,rf:"",cp:{token:null,rows:[],err:null,busy:false}};
var urlCode=(new URLSearchParams(location.search).get("code")||"").toUpperCase();
var $=function(i){return document.getElementById(i)};
function esc(x){return String(x==null?"":x).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function toast(m){var t=$("toast");t.textContent=m;t.classList.add("show");clearTimeout(toast.h);toast.h=setTimeout(function(){t.classList.remove("show")},2200)}
function base(){return new URL("./",location.href).href}
function copy(s){function ok(){toast(T("copied"))}function fb(){var a=document.createElement("textarea");a.value=s;document.body.appendChild(a);a.select();try{document.execCommand("copy");ok()}catch(e){}a.remove()}
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(s).then(ok,fb);else fb()}
function errMsg(e){var m=(e&&e.message)||"";if(/invalid code/.test(m))return T("badCode");if(/owner exists/.test(m))return T("ownerExists");if(/already registered/.test(m))return T("already");return m||"Error"}
function nameOf(id){var p=S.team.find(function(x){return x.id===id});return p?p.full_name:""}
function waNum(p){var d=String(p||"").replace(/\D/g,"");if(d.indexOf("00")===0)d=d.slice(2);else if(d.charAt(0)==="0")d="20"+d.slice(1);return d}
function fmt(d){try{return new Date(d).toLocaleString(lang==="ar"?"ar-EG":"en-GB",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})}catch(e){return d}}
