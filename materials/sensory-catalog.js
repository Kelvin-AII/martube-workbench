import {marketItems} from './market-catalog.js';
const field=(key,label,min,max,step,unit='')=>({key,label,min,max,step,unit});
const coreSensoryItems=[
 {id:'squish-0',name:'云朵慢回弹',mechanism:'sponge',category:'squish',group:'interaction',kind:'sensory',variant:0,loop:true,duration:12,
  description:'压下的地方留下凹痕，松手后慢慢恢复。试试轻压、长按和拖过表面。',guide:'按住云朵吐司下压，拖动留下凹痕；松手观察恢复。',action:'按住下压',family:'揉捏与形变',inputs:['touch','button'],inputLabel:'触摸 / 单键',keywords:'捏捏 海绵 慢回弹 果冻 黏土',color:'#c99054',
  defaults:{softness:.7,recovery:2.2,depth:.65},controls:[field('softness','柔软程度',.15,1,.05),field('recovery','恢复时间',.4,5,.1,' 秒'),field('depth','按压深度',.2,1,.05)],
  presets:[{name:'慢回弹',values:{softness:.7,recovery:2.2,depth:.65}},{name:'弹韧',values:{softness:.4,recovery:.5,depth:.45}},{name:'深压',values:{softness:1,recovery:4,depth:.95}}]},
 {id:'fidget-1',name:'海洋泡泡',mechanism:'bubble',category:'bubble',group:'interaction',kind:'sensory',variant:0,loop:true,duration:12,
  description:'每颗气泡独立凹下，超过阈值才破裂。可以一颗颗戳，也可以一路滑过去。',guide:'按住气泡直到破裂，滑动可连续戳破；空格戳下一颗。',action:'戳下一颗',family:'戳破与释放',inputs:['touch','button'],inputLabel:'触摸 / 单键',keywords:'泡泡 按压 破裂 气泡膜',color:'#a9c3cd',
  defaults:{threshold:.25,depth:.8,restore:0},controls:[field('threshold','破裂所需按住时间',.05,.8,.05,' 秒'),field('depth','凹陷程度',.3,1,.05),field('restore','自动复原等待',0,8,.5,' 秒；0 为手动')],
  presets:[{name:'轻轻一戳',values:{threshold:.08,depth:.6,restore:0}},{name:'有点韧性',values:{threshold:.45,depth:1,restore:0}},{name:'不断复原',values:{threshold:.15,depth:.8,restore:2}}]},
 {id:'clean-0',name:'月光擦雾',mechanism:'clean',category:'cleaning',group:'interaction',kind:'sensory',variant:0,loop:true,duration:12,
  description:'擦去的轨迹会露出窗外山景。雾气可以慢慢回来，也可以一直保留擦过的画面。',guide:'在玻璃上拖动擦雾；按住下方按钮自动擦过一条路径。',action:'按住擦拭',family:'清洁与恢复',inputs:['touch','button'],inputLabel:'触摸 / 单键自动路径',keywords:'擦雾 清洁 擦除 玻璃 窗户',color:'#79938c',
  defaults:{brush:24,strength:.7,regrow:.03},controls:[field('brush','擦拭宽度',10,48,2,' px'),field('strength','擦除力度',.2,1,.05),field('regrow','重新起雾速度',0,.15,.01)],
  presets:[{name:'指尖擦雾',values:{brush:20,strength:.7,regrow:.03}},{name:'宽刷清理',values:{brush:42,strength:1,regrow:0}},{name:'雾气回来',values:{brush:28,strength:.8,regrow:.12}}]},
 {id:'peel-0',name:'花园贴纸',mechanism:'peel',category:'peeling',group:'interaction',kind:'sensory',variant:0,loop:true,duration:12,
  description:'从右上角掀起贴纸，拖动越远揭开越多。黏附和卷曲决定松手后是留住，还是慢慢贴回去。',guide:'从贴纸右上角向左下方拖；按住按钮也能逐渐剥开。',action:'按住剥离',family:'剥离与揭晓',inputs:['touch','button'],inputLabel:'触摸 / 单键',keywords:'贴纸 撕开 剥离 揭晓 胶带',color:'#cc735a',
  defaults:{adhesion:.5,curl:.65,snap:.4},controls:[field('adhesion','黏附程度',.1,1,.05),field('curl','卷曲程度',.15,1,.05),field('snap','松手贴回阈值',0,.85,.05)],
  presets:[{name:'纸质贴纸',values:{adhesion:.5,curl:.65,snap:.4}},{name:'轻薄胶片',values:{adhesion:.2,curl:1,snap:.15}},{name:'牢牢粘住',values:{adhesion:.9,curl:.35,snap:.7}}]},
 {id:'magnet-0',name:'星轨磁珠',mechanism:'magnet',category:'ordering',group:'interaction',kind:'sensory',variant:0,loop:true,duration:12,
  description:'拖动散落的金属珠，接近凹槽时会被吸入。把散乱的桌面整理成一圈。',guide:'拖动金属珠靠近空槽；点一下按钮让下一颗自动归位。',action:'下一颗归位',family:'整理与吸附',inputs:['touch','button'],inputLabel:'触摸 / 单键',keywords:'磁珠 整理 吸附 归位 金属',color:'#819490',
  defaults:{attraction:.65,inertia:.75,radius:32},controls:[field('attraction','吸附强度',.2,1,.05),field('inertia','运动阻尼',.3,1,.05),field('radius','吸附范围',16,60,2,' px')],
  presets:[{name:'柔和吸入',values:{attraction:.45,inertia:.85,radius:36}},{name:'利落归位',values:{attraction:1,inertia:.6,radius:48}},{name:'细细对准',values:{attraction:.7,inertia:.9,radius:18}}]},
 {id:'snow-0',name:'森林雪景球',mechanism:'snow',category:'particles',group:'interaction',kind:'sensory',variant:0,loop:true,duration:12,
  description:'摇散雪粒，倾斜改变下落方向。轻重不同的雪粒在水中漂浮，最后沉到玻璃球边缘。',guide:'在球内拖动带起雪粒，方向键改变重力；也可启用手机倾斜。',action:'摇一摇',family:'颗粒与重力',inputs:['tilt','button','touch'],inputLabel:'倾斜 / 摇动 / 单键',keywords:'雪景球 雪花 重力 摇晃 颗粒 流动',color:'#839eaf',
  defaults:{gravity:.55,viscosity:.7,density:140},controls:[field('gravity','下落速度',.1,1,.05),field('viscosity','液体阻力',.2,1,.05),field('density','雪粒数量',60,220,10,' 颗')],
  presets:[{name:'缓缓飘雪',values:{gravity:.35,viscosity:.85,density:140}},{name:'轻快落雪',values:{gravity:.9,viscosity:.4,density:110}},{name:'漫天细雪',values:{gravity:.45,viscosity:.7,density:220}}]}
];
export const sensoryItems=[...coreSensoryItems,...marketItems];
export const sensoryById=id=>sensoryItems.find(item=>item.id===id);
export const reviewTags=['保留','反馈不明确','重复玩无变化','材质不像','只适合触屏','需要优化'];
