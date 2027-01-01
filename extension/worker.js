chrome.alarms.onAlarm.addListener(({name})=>chrome.storage.session.remove(name));
chrome.runtime.onMessage.addListener(({key},sender,reply)=>{
  if(!/^capture-[a-f0-9-]{36}$/.test(key)||sender.url.split('#')[0]!=='https://applytrack-zeta.vercel.app/capture.html') return;
  chrome.storage.session.get(key).then(async data=>{
    const draft=data[key];
    await chrome.storage.session.remove(key);
    reply(draft?.expires>Date.now()?draft:null);
  });
  return true;
});
