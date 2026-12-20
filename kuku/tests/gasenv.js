const fs=require('fs'), vm=require('vm'), path=require('path'), crypto=require('crypto');
const src=fs.readFileSync(path.join(__dirname,'../gas/Code.gs'),'utf8');
function makeEnv(){
  const props={}, sent=[], triggers=[]; let NOW='2026-12-20', failMail=false;
  const env={ console, Logger:{log:()=>{}},
    PropertiesService:{getScriptProperties:()=>({getProperty:k=>k in props?props[k]:null,setProperty:(k,v)=>{props[k]=String(v)},deleteProperty:k=>{delete props[k]},getProperties:()=>Object.assign({},props)})},
    LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
    ContentService:{MimeType:{JSON:'json'},createTextOutput:s=>({s,setMimeType(){return this},getContent(){return s}})},
    MailApp:{sendEmail:o=>{ if(failMail) throw new Error('mail fail'); sent.push(o); },getRemainingDailyQuota:()=>100},
    Session:{getScriptTimeZone:()=>'Asia/Kolkata'},
    Utilities:{formatDate:()=>NOW,getUuid:()=>crypto.randomUUID(),DigestAlgorithm:{SHA_256:'s'},Charset:{UTF_8:'u'},
      computeDigest:(a,s)=>Array.from(crypto.createHash('sha256').update(s).digest()).map(x=>x>127?x-256:x),
      base64EncodeWebSafe:s=>Buffer.from(s).toString('base64url')},
    ScriptApp:{WeekDay:{SUNDAY:0},getProjectTriggers:()=>triggers.slice(),deleteTrigger:t=>{triggers.splice(triggers.indexOf(t),1)},
      newTrigger:f=>{ const t={f,getHandlerFunction:()=>f}; const b={timeBased:()=>b,onWeekDay:()=>b,everyDays:()=>b,atHour:h=>{t.h=h;return b},nearMinute:()=>b,inTimezone:z=>{t.z=z;return b},create:()=>{triggers.push(t);return t}}; return b; }}
  };
  vm.createContext(env); vm.runInContext(src+'\nthis.__api={doPost,doGet,setup,issueDevice,revokeDevice,digestReport,weeklyReport,weekStats_,dailyHtml_,weeklyHtml_,onStatus_};',env);
  return {env,api:env.__api,props,sent,triggers,setNow:d=>NOW=d,failMail:v=>failMail=v};
}
module.exports={makeEnv};
