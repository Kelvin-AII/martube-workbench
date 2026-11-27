// Keep both existing stores intact. Games are namespaced only in the unified view.
const MATERIAL='martube-materials:favorites',GAME='pause-arcade:favorites',EVENT='martube:favorites-updated';
const aliases=id=>['squish-1','squish-2','fidget-0'].includes(id)?'squish-0':id;
const read=key=>{try{const a=JSON.parse(localStorage.getItem(key));return Array.isArray(a)?a.filter(x=>typeof x==='string'):[]}catch{return[]}};
export function favoriteIds(){return new Set([...read(MATERIAL).filter(id=>!id.startsWith('game:')).map(aliases),...read(GAME).map(id=>'game:'+id),...read(MATERIAL).filter(id=>id.startsWith('game:'))])}
export function setFavorite(id,wanted){const game=id.startsWith('game:'),key=game?GAME:MATERIAL,value=game?id.slice(5):aliases(id),values=new Set(read(key).map(game?x=>x:aliases));wanted?values.add(value):values.delete(value);try{localStorage.setItem(key,JSON.stringify([...values]));window.dispatchEvent(new window.CustomEvent(EVENT,{detail:{id,wanted}}));return true}catch{return false}}
export function toggleStoredFavorite(id){return setFavorite(id,!favoriteIds().has(id))}
export function subscribeFavorites(fn){const listener=e=>{if(e.type===EVENT||e.key===MATERIAL||e.key===GAME||e.key===null)fn(favoriteIds())};window.addEventListener(EVENT,listener);window.addEventListener('storage',listener);return()=>{window.removeEventListener(EVENT,listener);window.removeEventListener('storage',listener)}}
