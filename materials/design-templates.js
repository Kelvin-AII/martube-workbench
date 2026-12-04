import {featuredModels} from './device-models.js';
import {createWorkbenchTemplate} from './workbench.js?v=xiaomark1';
const recipes={'martube-round':'round','martube-square':'square',jiwa:'jiwa'};
export const designTemplates=featuredModels.map(model=>({id:'template-'+model.id,name:model.name+'底稿',shortName:({'martube-round':'圆形主机','martube-square':'方形主机',jiwa:'审美吉蛙'})[model.id]+'底稿',image:model.asset,recipe:recipes[model.id]}));
export function createDesignFromTemplate(template){
 const config=createWorkbenchTemplate(template.recipe);
 return {...config,title:template.name};
}
