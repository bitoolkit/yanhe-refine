import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {validateCatalogImport} from '../src/watch/catalog-import.js';

// Export only public course metadata; a blank source name must not disable the full catalog.
export function prepareSessionIndex(source){
 if(source?.format!=='yanhekt-session-index/v1'||source.source?.kind!=='self-collected'||!Number.isFinite(Date.parse(source.generatedAt)))throw new Error('Invalid session snapshot source');
 let normalizedNames=0,normalizedTerms=0;
 const courses=source.courses.map(row=>{
  if(typeof row.name!=='string')throw new Error('Invalid source course name');
  const name=row.name.trim()||`课程 ${row.id}`;
  if(!row.name.trim())normalizedNames++;
  const term=row.term==null||/^\d{4}-\d{4}-[12]$/.test(row.term)?row.term??null:null;
  if(row.term!=null&&term===null)normalizedTerms++;
  return {id:row.id,name,number:row.number??null,term,teachers:row.teachers,sessions:row.sessions};
 });
 const provenance=Object.fromEntries(['kind','origin','collector','revision','localPatch','incrementalMethod'].filter(key=>typeof source.source[key]==='string').map(key=>[key,source.source[key]]));
 const snapshot={format:source.format,generatedAt:source.generatedAt,partial:source.partial,source:provenance,courses};
 const checked=validateCatalogImport(snapshot);
 snapshot.coverage={courses:checked.courses,sessions:checked.sessions,exportedSessions:checked.sessions};
 return {snapshot,normalizedNames,normalizedTerms};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const [input,output]=process.argv.slice(2);
 if(!input||!output)throw new Error('Usage: node tools/prepare-session-index.mjs INPUT OUTPUT');
 const {snapshot,normalizedNames,normalizedTerms}=prepareSessionIndex(JSON.parse(await readFile(input,'utf8')));
 await mkdir(dirname(resolve(output)),{recursive:true});
 await writeFile(output,JSON.stringify(snapshot));
 console.log(JSON.stringify({file:resolve(output),...snapshot.coverage,normalizedNames,normalizedTerms}));
}
