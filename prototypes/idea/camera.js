import {FilesetResolver,GestureRecognizer} from './vendor/vision_bundle.mjs';
import {gestures} from '../../materials/gesture-item.js?v=idea1';

const configured=new Map(gestures.map(gesture=>[gesture.model,gesture]));
export function createGestureGate(){
  let candidate=null,since=0,latched=null;
  return (gesture,now)=>{
    const id=gesture?.id||null;
    if(id!==candidate){candidate=id;since=now;}
    if(now-since<(id?150:220)||latched===id)return null;
    latched=id;
    return {gesture};
  };
}

export async function attachCamera(video,token,onSample,onFailure){
  let recognizer,stream,frame=0,lastTime=-1,lastSample=-Infinity,closed=false;
  function close(){
    if(closed)return;
    closed=true;cancelAnimationFrame(frame);
    stream?.getTracks().forEach(track=>track.stop());
    video.srcObject=null;
    recognizer?.close();
  }
  token.signal.addEventListener('abort',close,{once:true});
  try{
    stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{width:{ideal:480},height:{ideal:360},frameRate:{ideal:20,max:30},facingMode:{ideal:'user'}}});
    if(closed){stream.getTracks().forEach(track=>track.stop());return null;}
    video.srcObject=stream;
    const tracks=stream.getVideoTracks();
    tracks.forEach(track=>track.addEventListener('ended',()=>{close();onFailure('摄像头已断开，可继续手动模拟。');},{once:true,signal:token.signal}));
    await video.play();
    if(closed)return null;
    const files=await FilesetResolver.forVisionTasks(new URL('./vendor/wasm/',import.meta.url).href.replace(/\/$/,''));
    if(closed)return null;
    recognizer=await GestureRecognizer.createFromOptions(files,{
      baseOptions:{modelAssetPath:new URL('./vendor/gesture_recognizer.task',import.meta.url).href,delegate:'CPU'},
      runningMode:'VIDEO',numHands:1,
      minHandDetectionConfidence:.55,minHandPresenceConfidence:.55,minTrackingConfidence:.55
    });
    if(closed){recognizer.close();return null;}
    const gate=createGestureGate();
    function tick(now){
      if(closed)return;
      if(now-lastSample>=82&&video.readyState>=2&&video.currentTime!==lastTime){
        lastSample=now;lastTime=video.currentTime;
        try{
          const result=recognizer.recognizeForVideo(video,now);
          const score=result.gestures[0]?.[0];
          const gesture=score?.score>=.65?configured.get(score.categoryName)||null:null;
          const changed=gate(gesture,now);
          const finger=result.landmarks[0]?.[8];
          const tip=finger?[Math.max(30,Math.min(290,(1-finger.x)*320)),Math.max(36,Math.min(245,finger.y*320))]:null;
          onSample({changed,tip,hasHand:!!finger});
        }catch{
          close();onFailure('识别中断，可重新打开摄像头。');return;
        }
      }
      frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
    return close;
  }catch(error){
    close();
    if(token.signal.aborted)return null;
    throw error;
  }
}
