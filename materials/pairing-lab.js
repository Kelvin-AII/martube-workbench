import {tossItem} from './pairing-item.js?v=toss1';
import {attachTossStage} from '../prototypes/idea/pairing-stage.js?v=toss3';

export function mountTossLab(root,hooks){
  const controller=new AbortController(),{signal}=controller;
  root.innerHTML=`<section class="toss-lab" aria-label="赛博圣杯">
    <canvas class="toss-visual" width="1050" height="470" role="img" aria-label="两只模拟耳机与屏幕内对应的两片杯"></canvas>
    <div class="toss-toolbar">
      <div class="toss-action">
        <button type="button" class="primary toss-button" data-toss>抛出耳机</button>
        <div class="toss-status" role="status"><strong data-toss-result></strong><span data-toss-detail></span><span class="sr-only" data-toss-reading></span></div>
      </div>
      <button type="button" class="secondary toss-add" data-toss-add>＋ 加入工作台</button>
    </div>
  </section>`;
  const lab=root.firstElementChild,canvas=lab.querySelector('canvas');
  const toss=lab.querySelector('[data-toss]'),result=lab.querySelector('[data-toss-result]'),detail=lab.querySelector('[data-toss-detail]');
  const explanation=lab.querySelector('[data-toss-reading]');
  const stage=attachTossStage(canvas,{onChange(view){
    lab.dataset.phase=view.phase;
    const busy=view.phase==='tossing';
    toss.setAttribute('aria-disabled',String(busy));
    toss.textContent=busy?'掷杯中…':view.outcome?'再掷一次':'抛出耳机';
    result.textContent=busy?'同步翻转中':view.outcome?.label??'';
    detail.textContent=view.outcome?.description??(busy?'':'耳机动作同步到杯面');
    explanation.textContent=view.outcome?.interpretation??'';
  }});
  toss.addEventListener('click',()=>stage.play(),{signal});
  lab.querySelector('[data-toss-add]').addEventListener('click',()=>hooks.add(tossItem.id),{signal});
  return ()=>{controller.abort();stage.destroy();};
}
