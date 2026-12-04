import {getWorkbenchSnapshot,addWorkbenchFeature,resolveLibraryItem} from './workbench.js?v=xiaomark1';
import {readDesignDraft,writeDesignDraft} from './design-store.js';
export function addToDesign(id,options){
 const item=resolveLibraryItem(id);if(!item)return false;
 const draft=readDesignDraft(),live=!!document.querySelector('.ds-layout');
 let config;
 if(live){if(!addWorkbenchFeature(id,options))return false;config=getWorkbenchSnapshot()}
 else{
  config=structuredClone(draft?.config||getWorkbenchSnapshot());
  const existing=config.features.find(f=>f.id===item.id),entry={id:item.id,options:options?{...options}:existing?.options||{}};
  config.features=existing?config.features.map(f=>f.id===item.id?entry:f):[...config.features,entry];config.activeId=item.id;
 }
 return writeDesignDraft({designId:draft?.designId||null,config,updatedAt:new Date().toISOString()});
}

// Browsing never mutates a draft; an explicit card action applies only its material.
export function applyMaterialToDesign(patch){
 const allowed=['shell','shape','palette','background','decoration','textPosition','sound'];
 if(!patch||Object.keys(patch).some(key=>!allowed.includes(key)))return false;
 const draft=readDesignDraft(),config=structuredClone(draft?.config||getWorkbenchSnapshot());
 Object.assign(config,patch);
 return writeDesignDraft({designId:draft?.designId||null,config,updatedAt:new Date().toISOString()});
}
