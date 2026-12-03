import {fileStem} from './media-download.js';

const textOf=row=>typeof row?.text==='string'?row.text.replace(/\r\n?/g,'\n').trim():'';
function timestamp(ms){
 return `${String(Math.floor(ms/3600000)).padStart(2,'0')}:${String(Math.floor(ms/60000)%60).padStart(2,'0')}:${String(Math.floor(ms/1000)%60).padStart(2,'0')},${String(ms%1000).padStart(3,'0')}`;
}

export function subtitleFile({rows,format,course,lecture,view}){
 if(!['srt','txt'].includes(format))throw new Error('请选择 SRT 或 TXT 字幕格式。');
 const content=rows.filter(row=>textOf(row));
 if(!content.length)throw new Error('本课次暂无可导出的字幕。');
 let text;
 if(format==='txt')text=content.map(textOf).join('\n').replace(/\n/g,'\r\n')+'\r\n';
 else{
  const timed=content.filter(row=>Number.isFinite(row.start)&&Number.isFinite(row.end)&&row.end>row.start).toSorted((a,b)=>a.start-b.start);
  const blocks=[];
  for(let index=0;index<timed.length;index++){
   const row=timed[index],start=Math.max(0,Math.round(row.start*1000));
   // Match the visible captions: a newer overlapping segment replaces the previous one.
   const end=Math.min(Math.round(row.end*1000),index+1<timed.length?Math.round(timed[index+1].start*1000)-1:Infinity);
   if(end<=start)continue;
   const caption=textOf(row).replace(/\n+/g,' ').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
   blocks.push(`${blocks.length+1}\r\n${timestamp(start)} --> ${timestamp(end)}\r\n${caption}\r\n`);
  }
  if(!blocks.length)throw new Error('当前时间校准后没有可导出的字幕，请调整偏移或导出 TXT。');
  text=blocks.join('\r\n');
 }
 return {filename:fileStem([course,lecture,view].filter(Boolean).join(' - ')||'字幕',160)+'.'+format,
  text,mime:format==='srt'?'application/x-subrip;charset=utf-8':'text/plain;charset=utf-8'};
}
