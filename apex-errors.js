/* Apex: reports JavaScript errors to the error log (see errors.html). Needs config.js loaded first. */
(function(){var C=window.APEX_CONFIG||{},n=0,seen={};if(!C.SUPABASE_URL||!C.SUPABASE_ANON_KEY)return;
function send(m,src,l,c,st){m=String(m||"");if(!m||m==="Script error."||/ResizeObserver|extension:|Non-Error promise/i.test(m))return;
 if(src&&!/^(https?:)?\/\/[^/]*apex-ra\.com|^$/i.test(src)&&src.indexOf(location.origin)!==0)return;
 var k=m+"|"+l;if(seen[k]||n>=5)return;seen[k]=1;n++;
 try{fetch(C.SUPABASE_URL+"/rest/v1/rpc/log_client_error",{method:"POST",keepalive:true,headers:{apikey:C.SUPABASE_ANON_KEY,"Content-Type":"application/json"},
  body:JSON.stringify({p_page:location.pathname,p_message:m,p_source:src||"",p_line:l||0,p_col:c||0,p_stack:st||"",p_ua:navigator.userAgent})}).catch(function(){})}catch(e){}}
window.addEventListener("error",function(e){send(e.message,e.filename,e.lineno,e.colno,e.error&&e.error.stack)});
window.addEventListener("unhandledrejection",function(e){var r=e.reason;send(r&&r.message?r.message:r,"",0,0,r&&r.stack)});
})();
