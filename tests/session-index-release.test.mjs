import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareSessionIndex} from '../tools/prepare-session-index.mjs';

const source=()=>({format:'yanhekt-session-index/v1',generatedAt:'2030-11-01T00:00:00Z',partial:true,
 source:{kind:'self-collected',token:'private-example'},courses:[{id:100,name:'',number:null,
 term:'2030-2031-3',teachers:['示例教师'],sessions:[101,109],privateNote:'private-example'}]});

test('blank source names and unsupported terms retain every session in a valid public snapshot',()=>{
 const result=prepareSessionIndex(source());
 assert.equal(result.normalizedNames,1);assert.equal(result.normalizedTerms,1);
 assert.equal(result.snapshot.courses[0].name,'课程 100');
 assert.equal(result.snapshot.courses[0].term,null);
 assert.deepEqual(result.snapshot.courses[0].sessions,[101,109]);
 assert.deepEqual(result.snapshot.coverage,{courses:1,sessions:2,exportedSessions:2});
 assert.ok(!JSON.stringify(result.snapshot).includes('private-example'));
});

test('release preparation rejects conflicting ownership instead of reassigning sessions',()=>{
 const data=source();data.courses.push({...data.courses[0],id:200,name:'示例课程'});
 assert.throws(()=>prepareSessionIndex(data),/目录格式无效/);
});

test('valid source metadata and provenance remain available without account or runtime fields',()=>{
 const data=source();Object.assign(data.courses[0],{name:'示例课程',term:'2030-2031-1'});
 data.source.collector='public-indexer';data.coverage={privatePath:'private-example'};
 const result=prepareSessionIndex(data);
 assert.equal(result.normalizedNames,0);assert.equal(result.normalizedTerms,0);
 assert.equal(result.snapshot.courses[0].term,'2030-2031-1');
 assert.equal(result.snapshot.source.collector,'public-indexer');
 assert.ok(!JSON.stringify(result.snapshot).includes('private-example'));
});
