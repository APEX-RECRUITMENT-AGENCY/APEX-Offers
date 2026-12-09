/* Apex: copy the commission rates from the Google Sheet "Apex Commission" (tab Recruiters) into the system.
   Runs only for the owner (the database refuses anyone else). The sheet must be shared as "Anyone with the link: Viewer". */
(function(){
  var SHEET="https://docs.google.com/spreadsheets/d/1CBILnBRZ-L6OLnJWBgxAoPiLSL3yHSCtbZTKJcp7RV0/gviz/tq?tqx=out:csv&sheet=Recruiters";
  function parse(t){
    var rows=[],row=[],f="",q=false,i,c;
    for(i=0;i<t.length;i++){c=t[i];
      if(q){if(c==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=c}
      else if(c==='"')q=true;
      else if(c===","){row.push(f);f=""}
      else if(c==="\n"||c==="\r"){if(c==="\r"&&t[i+1]==="\n")i++;row.push(f);rows.push(row);row=[];f=""}
      else f+=c}
    if(f!==""||row.length){row.push(f);rows.push(row)}
    return rows}
  function num(v){var s=String(v==null?"":v).replace(/[^0-9]/g,"");return s?s:null}
  window.apexRateSync=async function(sb,force){
    try{var last=+(localStorage.getItem("apexRateSync")||0);if(!force&&Date.now()-last<600000)return{skipped:1}}catch(e){}
    var txt;
    try{var res=await fetch(SHEET+"&t="+Date.now());if(!res.ok)return{error:"sheet"};txt=await res.text()}catch(e){return{error:"sheet"}}
    if(!txt||txt.charAt(0)==="<")return{error:"sheet"};
    var out=[];
    parse(txt).forEach(function(r){var l=(r[0]||"").trim(),rec=num(r[1]),sen=num(r[2]);if(l&&rec!==null)out.push({label:l,rec:rec,sen:sen===null?"0":sen})});
    if(out.length<5)return{error:"sheet"};
    var q=await sb.rpc("sync_offer_rates",{p_rows:out});
    if(q.error)return{error:q.error.message};
    try{localStorage.setItem("apexRateSync",String(Date.now()))}catch(e){}
    return{n:q.data}};
  /* in the team page: sync once when the owner opens it */
  var tries=0,iv=setInterval(function(){
    tries++;if(tries>40){clearInterval(iv);return}
    try{if(window.APEX_RATESYNC_MANUAL){clearInterval(iv);return}
      if(typeof S!=="undefined"&&S&&S.me&&typeof sb!=="undefined"){clearInterval(iv);if(S.me.role==="owner")window.apexRateSync(sb,false)}}catch(e){}
  },3000);
})();
