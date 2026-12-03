import test from 'node:test';
import assert from 'node:assert/strict';
import {subtitleFile} from '../src/watch/subtitle-export.js';

const file=(rows,format='srt',rest={})=>subtitleFile({rows,format,course:'示例课程',lecture:'第一课',view:'屏幕画面',...rest});

test('SRT exports calibrated millisecond times and full numbered content',()=>{
 const result=file([{start:22.125,end:24.999,text:'第一句话。'},{start:3600.001,end:3602,text:'第二句话。'}]);
 assert.equal(result.text,'1\r\n00:00:22,125 --> 00:00:24,999\r\n第一句话。\r\n\r\n2\r\n01:00:00,001 --> 01:00:02,000\r\n第二句话。\r\n');
 assert.equal(result.filename,'示例课程 - 第一课 - 屏幕画面.srt');
});

test('TXT retains every sentence and literal text without timestamps or formatting',()=>{
 const result=file([{start:-10,end:-5,text:'文字 <比较> & 符号'},{start:0,end:1,text:'第二句\r\n换行'}],'txt');
 assert.equal(result.text,'文字 <比较> & 符号\r\n第二句\r\n换行\r\n');
 assert.ok(result.filename.endsWith('.txt'));assert.equal(result.mime,'text/plain;charset=utf-8');
});

test('overlaps follow the visible caption handoff without mutating input rows',()=>{
 const rows=[{start:2,end:8,text:'新句'},{start:1,end:5,text:'旧句'}],before=structuredClone(rows);
 const result=file(rows);
 assert.match(result.text,/00:00:01,000 --> 00:00:01,999/);
 assert.match(result.text,/00:00:02,000 --> 00:00:08,000/);
 assert.deepEqual(rows,before);
});

test('negative offset discards elapsed cues, clips partial cues and renumbers the file',()=>{
 const result=file([{start:-5,end:-1,text:'已过去'},{start:-.5,end:.75,text:'开头'},{start:1,end:2,text:'后文'}]);
 assert.ok(!result.text.includes('已过去'));
 assert.match(result.text,/^1\r\n00:00:00,000 --> 00:00:00,750/);
 assert.match(result.text,/\r\n2\r\n00:00:01,000/);
});

test('millisecond rounding carries to the next minute correctly',()=>{
 assert.match(file([{start:59.9996,end:61,text:'示例'}]).text,/00:01:00,000 --> 00:01:01,000/);
});

test('filenames cannot create paths or use Windows reserved device names',()=>{
 assert.ok(!/[<>:"/\\|?*]/.test(file([{start:0,end:1,text:'例句'}],'txt',{course:'A/B:课程',lecture:'"题目"?'}).filename));
 assert.equal(file([{text:'例句'}],'txt',{course:'CON',lecture:'',view:''}).filename,'_CON.txt');
});

test('SRT escapes markup and removes line breaks that could create fake cues',()=>{
 const result=file([{start:0,end:1,text:'<b>A & B</b>\n\n2\n00:00:10,000 --> 00:00:11,000'}]);
 assert.match(result.text,/&lt;b&gt;A &amp; B&lt;\/b&gt; 2 00:00:10,000/);
});

test('empty subtitles, invalid times and unsupported formats cannot produce an empty SRT',()=>{
 assert.throws(()=>file([]),/暂无/);
 assert.throws(()=>file([{text:' '}],'txt'),/暂无/);
 assert.throws(()=>file([{start:NaN,end:2,text:'例句'}]),/时间校准/);
 assert.throws(()=>file([{start:-3,end:-1,text:'例句'}]),/时间校准/);
 assert.throws(()=>file([{text:'例句'}],'html'),/SRT 或 TXT/);
});
