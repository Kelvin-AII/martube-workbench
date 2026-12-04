import {wageItem} from './wage-item.js?v=wage1';
import {countdown,localDateTime,parseLocalDateTime,readWage,sampleWage,storeWage,validateWage,wageCents,wagesAt} from '../prototypes/idea/wage-model.js?v=wage1';
import {drawWageScene,ensureMarkArt} from '../prototypes/idea/wage-screen.js?v=wage1';

export function mountWageLab(root,hooks){
  const controller=new AbortController(),{signal}=controller;
  const saved=readWage();
  let config=saved??sampleWage,isSample=!saved,simulate=false,anchor=0,startedAt=0,timer;
  root.innerHTML=`<section class="idea-lab wage-lab" aria-label="牛马鼓励器">
    <section class="wage-display" aria-label="工资进度">
      <div class="wage-clock"><time data-wage-clock></time><span data-wage-sample>示例</span></div>
      <div class="wage-phase"><strong data-wage-phase></strong><span data-wage-remaining></span></div>
      <div class="wage-total"><span>今日进账</span><output data-wage-total aria-live="off"></output></div>
      <div class="wage-rate"><span>每秒 <b data-wage-rate></b></span><span>每小时 <b data-wage-hourly></b></span></div>
      <div class="wage-scene">
        <canvas width="896" height="360" aria-label="小马克沿工作进度向金币前进" role="img"></canvas>
        <div class="wage-progress"><div><span>工作进度</span><strong data-wage-percent></strong></div>
          <progress class="sr-only" max="1" value="0" aria-label="工作进度"></progress>
          <div><time data-wage-start></time><time data-wage-end></time></div>
        </div>
      </div>
    </section>
    <form class="idea-controls wage-controls" aria-label="计薪设置">
      <h2>计薪设置</h2>
      <div class="wage-mode" role="group" aria-label="计时模式">
        <button type="button" class="secondary" data-wage-mode="live" aria-pressed="true">实时</button>
        <button type="button" class="secondary" data-wage-mode="sim" aria-pressed="false">模拟时刻</button>
      </div>
      <label class="wage-at" hidden>模拟日期时间<input type="datetime-local" name="asOf" step="1" disabled></label>
      <div class="wage-shift">
        <label>上班时间<input type="time" name="start" required></label>
        <label>下班时间<input type="time" name="end" required></label>
      </div>
      <label>今日工资（元）<input name="pay" type="text" inputmode="decimal" maxlength="9" required></label>
      <p class="wage-notice" role="status">工时和工资保存在本浏览器。</p>
      <div class="wage-actions"><button type="submit" class="secondary">应用设置</button>
        <button type="button" class="primary" data-wage-add>＋ 加入工作台</button></div>
    </form>
  </section>`;
  const panel=root.querySelector('.wage-lab'),form=panel.querySelector('form'),canvas=panel.querySelector('canvas');
  const notice=form.querySelector('.wage-notice'),clockField=form.elements.asOf;
  const modeButtons=form.querySelectorAll('[data-wage-mode]');
  const fields=Object.fromEntries(['clock','sample','phase','remaining','total','rate','hourly','percent','start','end']
    .map(name=>[name,panel.querySelector('[data-wage-'+name+']')]));
  const progress=panel.querySelector('progress');
  form.elements.start.value=config.start;form.elements.end.value=config.end;form.elements.pay.value=(config.cents/100).toFixed(2);
  clockField.value=localDateTime(new Date());

  function draw(){
    clearTimeout(timer);
    const now=simulate?anchor+Math.floor(performance.now()-startedAt):Date.now();
    const view=wagesAt(config,now);
    panel.dataset.phase=view.phase;
    fields.clock.dateTime=view.date+'T'+view.clock;
    fields.clock.textContent=view.date+' · '+view.clock;
    fields.sample.hidden=!isSample;
    fields.phase.textContent=view.label;
    fields.remaining.textContent=view.phase==='after'?'今天的工资已计满':(view.phase==='before'?'距上班 ':'距下班 ')+countdown(view.remaining);
    fields.total.textContent=view.earnedText;
    fields.rate.textContent=view.rateText;
    fields.hourly.textContent=view.hourlyText;
    fields.percent.textContent=(view.progress*100).toFixed(1)+'%';
    fields.start.dateTime=localDateTime(view.start);
    fields.start.textContent=view.overnight?String(view.start.getMonth()+1)+'/'+view.start.getDate()+' '+config.start:config.start;
    fields.end.dateTime=localDateTime(view.end);
    fields.end.textContent=(view.overnight?'次日 ':'')+config.end;
    progress.value=view.progress;
    drawWageScene(canvas,view);
    if(!document.hidden&&!signal.aborted)timer=setTimeout(draw,1010-now%1000);
  }
  function switchClock(next){
    if(next===simulate)return;
    simulate=next;
    if(simulate){
      clockField.value=localDateTime(new Date());
      anchor=parseLocalDateTime(clockField.value)??Date.now();startedAt=performance.now();
    }
    clockField.disabled=!simulate;clockField.closest('label').hidden=!simulate;
    for(const button of modeButtons)button.setAttribute('aria-pressed',String((button.dataset.wageMode==='sim')===simulate));
    draw();
  }
  function apply(showConfirmation){
    if(!form.reportValidity())return false;
    const cents=wageCents(form.elements.pay.value),start=form.elements.start.value,end=form.elements.end.value;
    const next=validateWage({start,end,cents});
    const moment=simulate?parseLocalDateTime(clockField.value):0;
    if(!next){notice.textContent=start===end?'上班和下班时间需不同。':'请输入大于 0 的工资，最多保留两位小数。';return false;}
    if(moment===null){notice.textContent='请选择有效的模拟日期时间。';return false;}
    const stored=storeWage(next);
    if(!stored&&!showConfirmation){notice.textContent='本机存储不可用。工作台无法读取这次设置。';return false;}
    config=next;isSample=false;
    if(simulate){anchor=moment;startedAt=performance.now();}
    notice.textContent=stored?'已应用，设置保存在本浏览器。':'已应用于当前页面。';
    draw();return true;
  }
  for(const button of modeButtons)button.addEventListener('click',()=>switchClock(button.dataset.wageMode==='sim'),{signal});
  form.addEventListener('submit',event=>{event.preventDefault();apply(true);},{signal});
  form.querySelector('[data-wage-add]').addEventListener('click',()=>{
    if(apply(false))hooks.add(wageItem.id);
  },{signal});
  document.addEventListener('visibilitychange',draw,{signal});
  draw();
  void ensureMarkArt().then(()=>{if(!signal.aborted)draw();});
  return ()=>{controller.abort();clearTimeout(timer);};
}
