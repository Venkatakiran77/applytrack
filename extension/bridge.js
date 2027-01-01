if(/^#capture-[a-f0-9-]{36}$/.test(location.hash)){
  chrome.runtime.sendMessage({key:location.hash.slice(1)},draft=>{
    if(chrome.runtime.lastError || !draft) return;
    sessionStorage.setItem('applytrack-draft',JSON.stringify(draft));
    location.replace('/applications?review=1');
  });
}
