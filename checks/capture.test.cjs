const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=path=>fs.readFileSync(__dirname+'/../extension/'+path+'.js','utf8');
function extract(selection){
  const context={
    window:{getSelection:()=>selection},
    location:{href:'https://example.org/jobs?jobId=312&utm_campaign=ads#test'},
    URL,
    document:{querySelector:()=>null,querySelectorAll:()=>[{textContent:JSON.stringify({
      '@graph':[{'@type':'JobPosting',title:'Software engineer',hiringOrganization:{name:'Company'},description:'<p>Required: Java</p>'}]
    })}]}
  };
  return vm.runInNewContext(source('popup').split('const el=')[0]+'; extract()',context);
}
test('job metadata, clean link and JD',()=>{
  const data=extract('');
  assert.equal(data.company,'Company');
  assert.equal(data.role,'Software engineer');
  assert.equal(data.jdText.trim(),'Required: Java');
  assert.equal(data.jobUrl,'https://example.org/jobs?jobId=312');
});
test('selected JD takes precedence',()=>assert.equal(extract('Spring Boot').jdText,'Spring Boot'));
test('draft handed off once and only for the target app', async()=>{
  let handler;
  const key='capture-12345678-1234-1234-1234-123456789abc';
  const rows={[key]:{role:'Engineer',expires:Date.now()+60000}};
  const chrome={alarms:{onAlarm:{addListener(){}}},storage:{session:{get:async()=>rows,remove:async k=>delete rows[k]}},
    runtime:{onMessage:{addListener(fn){handler=fn;}}}};
  vm.runInNewContext(source('worker'),{chrome});
  const sender={url:'https://applytrack-zeta.vercel.app/capture.html#'+key};
  assert.equal(handler({key},{url:'https://example.com'},()=>{}),undefined);
  const read=()=>new Promise(resolve=>handler({key},sender,resolve));
  assert.equal((await read()).role,'Engineer');
  assert.equal(await read(),null);
});
