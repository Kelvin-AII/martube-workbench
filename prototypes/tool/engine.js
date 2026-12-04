import {timeTools} from './time-tools.js';
import {recordTools} from './record-tools.js';
import {calcTools,changeField} from './calc-tools.js';
import {pocketTools} from './pocket-tools.js';

export const toolPrograms={...timeTools,...recordTools,...calcTools,...pocketTools};

export function createTool(type,{now=Date.now,read=()=>null,write=()=>{},onAlert=()=>{}}={}){
  const program=toolPrograms[type];
  let state=Object.assign(program.create(now()),read());
  let editor=null;
  const api={
    save(){write(state);},
    alert:onAlert,
    edit(fields,onChange){
      editor={fields,index:0,onChange};
    },
    editPress(key){
      if(!editor)return;
      const selected=editor.fields[editor.index];
      if(key==='alt'){editor=null;return;}
      if(key==='action'){
        if(++editor.index===editor.fields.length)editor=null;
        return;
      }
      if(key==='left'||key==='right'){
        changeField(state,selected,key==='left'?-1:1);
        editor.onChange?.();
      }
    }
  };
  return {
    press(key){
      if(editor)api.editPress(key);
      else program.press(state,key,now(),api);
      api.save();
    },
    touch(action){
      if(typeof action==='number'){
        if(program.touch)program.touch(state,action);
        else{
          state.index=action;
          program.press(state,'action',now(),api);
        }
        api.save();
        return;
      }
      if(action.startsWith('field:')){
        const index=Number(action.slice(6));
        if(type==='color')state.channel=index;
        else if(Number.isInteger(state.index)&&type!=='convert')state.index=index;
        api.save();return;
      }
      this.press(action);
    },
    type(token){
      if(!editor&&program.type?.(state,token)){api.save();return true;}
      return false;
    },
    reset(){editor=null;program.reset?.(state);api.save();},
    tick(){program.tick?.(state,now(),api);},
    reload(){const data=read();if(data)state=Object.assign(program.create(now()),data);},
    interval(){return program.interval?.(state)||0;},
    view(){return program.view(state,now());},
    editing(){
      if(!editor)return null;
      const field=editor.fields[editor.index];
      return {label:field.label,value:state[field.key],index:editor.index,count:editor.fields.length};
    }
  };
}
