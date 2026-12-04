const KEY='martube:design-library:v1',DRAFT='martube:design-draft:v1';
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
export function readDesigns(){const value=read(KEY,[]);return Array.isArray(value)?value.filter(d=>typeof d?.id==='string'&&typeof d.name==='string'&&d.config&&typeof d.config==='object'&&Array.isArray(d.config.features)):[]}
export function readDesignDraft(){return read(DRAFT,null)}
export function writeDesignDraft(value){try{localStorage.setItem(DRAFT,JSON.stringify(value));return true}catch{return false}}
export function saveDesign(config,id=null){
 const entries=readDesigns(),previous=entries.find(d=>d.id===id),now=new Date().toISOString();
 const design={id:previous?.id||crypto.randomUUID(),name:config.title.trim()||'未命名设计',createdAt:previous?.createdAt||now,updatedAt:now,config:structuredClone(config)};
 design.config.title=design.name;
 try{localStorage.setItem(KEY,JSON.stringify([design,...entries.filter(d=>d.id!==design.id)]));return design}catch{return null}
}
