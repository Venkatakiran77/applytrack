function extract(){
  const text = selector=>document.querySelector(selector)?.innerText?.trim();
  let post;
  for(const script of document.querySelectorAll('script[type="application/ld+json"]')){
    try{
      const raw=JSON.parse(script.textContent);
      const jobs=[raw].flat().flatMap(x=>x?.['@graph']||[x]);
      post=jobs.find(x=>[x?.['@type']].flat().includes('JobPosting'));
      if(post) break;
    }catch{ /* Ignore malformed metadata. */ }
  }
  const url=new URL(location.href);
  url.hash='';
  for(const k of [...url.searchParams.keys()])
    if(!/^(id|jobid|job_id|gh_jid|currentjobid|jk|vjk|requisitionid)$/i.test(k))url.searchParams.delete(k);
  const html=String(post?.description||'').replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ');
  return {
    role:String(post?.title||text('h1')||document.title).slice(0,255),
    company:String(post?.hiringOrganization?.name||text('[itemprop="hiringOrganization"],.company-name,.job-details-jobs-unified-top-card__company-name')||'').slice(0,255),
    jobUrl:url.href.slice(0,1000),
    jdText:(window.getSelection()?.toString().trim()||text('[itemprop="description"],#job-description,#jobDescriptionText,.jobs-description__content,.job-description,.job-desc')||html).slice(0,20000)
  };
}
const el=id=>document.getElementById(id);
const fields=['company','role','jobUrl','jdText'];
async function init(){
  const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
  if(!/^https?:/.test(tab.url))throw Error();
  const [{result}]=await chrome.scripting.executeScript({target:{tabId:tab.id},func:extract});
  for(const k of fields)el(k).value=result[k];
  el('info').textContent='Check the details and link. For better results, select the JD on the page before opening this popup.';
}
init().catch(()=>el('info').textContent='Could not read this page. Enter the job details manually.').finally(()=>document.querySelector('button').disabled=false);
document.querySelector('form').onsubmit=async e=>{
  e.preventDefault();
  const draft=Object.fromEntries(fields.map(k=>[k,el(k).value.trim()]));
  draft.applied=el('applied').checked;
  draft.expires=Date.now()+600000;
  const key='capture-'+crypto.randomUUID();
  await chrome.storage.session.set({[key]:draft});
  await chrome.alarms.create(key,{when:draft.expires});
  await chrome.tabs.create({url:'https://applytrack-zeta.vercel.app/capture.html#'+key});
};
