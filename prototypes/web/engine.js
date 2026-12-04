import {size,background,text,rect} from './draw.js';
import {actionRules} from './action-rules.js';
import {puzzleRules} from './puzzle-rules.js';
import {creativeRules} from './creative-rules.js';
import {watchActionRules} from './watch-action.js?v=watch1';
import {watchPuzzleRules} from './watch-puzzles.js?v=watch1';
import {ground,ink as watchInk,white as watchWhite} from './watch-draw.js?v=watch1';

const watchRules=Object.fromEntries(Object.entries({...watchActionRules,...watchPuzzleRules}).map(([id,rule])=>['watch-'+id,rule]));
export const rules={...actionRules,...puzzleRules,...creativeRules,...watchRules};
const quiet=()=>{};
export function createChallenge(item,sound=quiet){
  const rule=rules[item.family],held=new Set();
  let state,started,paused;
  function reset(){state=rule.create(item);held.clear();started=false;paused=false;}
  reset();
  return {
    get state(){return state;},get animated(){return started&&!paused&&!state.result&&Boolean(rule.step)&&(!rule.runs||rule.runs(state));},
    reset,
    status(){return rule.hud?.(state)||'';},
    pause(value){paused=value;if(paused)this.release();},
    release(){rule.cancel?.(state);held.clear();},
    key(id,down){
      if(!item.controls.some(control=>control.id===id))return false;
      if(!down){if(held.delete(id)&&!paused&&!state.result)rule.up?.(state,id,sound);return true;}
      if(paused||held.has(id))return false;
      if(state.result)reset();
      started=true;held.add(id);rule.down?.(state,id,sound);return true;
    },
    touch(x,y){
      if(paused)return null;
      if(state.result){reset();}
      if(rule.touch)return rule.touch(state,x,y);
      const controls=item.controls;
      if(controls.length===1)return controls[0].id;
      if(item.family==='fog'){
        const dx=x-80,dy=y-80;
        return Math.abs(dx)>Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'up':'down');
      }
      if(item.family==='weave')return x<80?'alt':'action';
      if(controls.length===3)return x<50?'left':x>110?'right':'action';
      return x<80?'left':'right';
    },
    step(dt){if(started&&!paused&&!state.result)rule.step?.(state,dt,held,sound);},
    draw(c,poster=false){
      c.save();c.setTransform(c.canvas.width/size,0,0,c.canvas.height/size,0,0);
      const watch=item.series==='watch',accent=watch?ground(c,item):background(c,item);
      rule.draw(c,state,accent,poster);
      if(!poster||!watch)text(c,item.familyName,80,15,11,watch?watchInk:'#f4fbff');
      if(poster&&!watch)text(c,String(item.index+1).padStart(2,'0'),145,15,8,accent);
      if(!poster||!watch)text(c,rule.hud?.(state)||'',80,watch?137:145,9,watch?watchInk:'#e1f5ff');
      if(!poster&&(paused||state.result)){
        rect(c,18,53,124,54,watch?watchWhite:'#0c1a34ef',10);
        text(c,paused?'已暂停':state.result==='win'?'挑战完成':'再试一次',80,70,15,accent);
        if(!paused&&watch)text(c,rule.hud?.(state)||'',80,86,9,watchInk);
        if(!paused)text(c,'按键或轻触重开',80,watch?99:91,9,watch?watchInk:undefined);
      }
      c.restore();
    }
  };
}
