import test from 'node:test';
import assert from 'node:assert/strict';
import {coach,makePrompt} from './coach.js';
test('required outweighs preferred and gaps remain unclaimed',()=>{
 const jd='Required: Java\nPreferred: Docker';
 const p=coach({matchedKeywords:['java'],missingKeywords:['docker']},jd,[{name:'Docker'}]);
 assert.equal(p.score,75);
 assert.match(p.suggestions.join(' '),/Skills list/);
 assert.ok(makePrompt(p,jd).endsWith(jd));
});
test('no detected terms is unknown, not zero',()=>assert.equal(coach({},'').score,null));
test('aliases and language boundaries',()=>{
 const p=coach({matchedKeywords:['spring boot','java'],missingKeywords:['javascript']},'Required: SpringBoot, JavaScript\nPreferred: Java');
 assert.equal(p.score,57);
});
