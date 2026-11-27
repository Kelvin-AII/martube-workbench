// Regenerate the metadata used by unified favorites and the hardware workbench.
import fs from 'node:fs';
const root=new URL('../',import.meta.url),original=globalThis.fetch;
globalThis.fetch=async(url,options)=>String(url).startsWith('file:')?new Response(fs.readFileSync(new URL(String(url))),{headers:{'content-type':'application/json'}}):original(url,options);
const list=[];
try{
 for(const module of ['classics','puzzles','skill','relax','collection','newpuzzles']){
  const m=await import(new URL('arcade/'+module+'.js',root));
  list.push(...m.games.map(g=>({id:'game:'+g.id,gameId:g.id,name:g.title,kind:'game',group:'games',description:g.description,instructions:g.instructions,controls:g.controls,module,category:g.category||'游戏'})));
 }
 if(list.length!==300||new Set(list.map(i=>i.id)).size!==300)throw Error('Expected 300 unique games');
 fs.writeFileSync(new URL('materials/game-index.js',root),'// Metadata only; games execute in the existing isolated game player.\nexport const gameItems='+JSON.stringify(list)+';\n');
 console.log('Indexed '+list.length+' games');
}finally{globalThis.fetch=original}
