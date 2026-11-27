import { REVIEW_API } from './review-config.js';
export const REVIEW_TAGS = ['类型重复可删除','保留','操作不顺手','难度太高','难度太低','画面需优化','有Bug','待完善'];
const PREFIX='pause-arcade:shared-review:v1:', LEGACY='pause-arcade:review:', BACKUP='pause-arcade:review-local-backup:', TOKEN_KEY='pause-arcade:reviewer';
const blank=id=>({gameId:id,text:'',tags:[],revision:'',updatedAt:null,etag:null,pending:false});
const normalize=(id,value)=>({...blank(id),...value,gameId:id,text:typeof value?.text==='string'?value.text.slice(0,4000):'',tags:[...new Set(Array.isArray(value?.tags)?value.tags.filter(t=>REVIEW_TAGS.includes(t)):[])],pending:!!value?.pending});
const same=(a,b)=>a.revision===b.revision&&a.text===b.text&&JSON.stringify(a.tags)===JSON.stringify(b.tags);
export class ReviewStore {
  constructor({storage,endpoint=null,fetcher=(...args)=>globalThis.fetch(...args),onChange=()=>{},makeRevision=()=>crypto.randomUUID(),makeToken=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('')}){
    Object.assign(this,{storage,endpoint,fetcher,onChange,makeRevision});
    this.cache=new Map();this.loaded=new Map();this.loading=new Map();this.writing=new Map();this.timers=new Map();this.errors=new Set();this.conflicts=new Map();this.localFailures=new Set();this.attempts=new Map();
    if(endpoint){try{this.token=storage.getItem(TOKEN_KEY)}catch{}if(!/^[a-f0-9]{64}$/.test(this.token||'')){this.token=makeToken();try{storage.setItem(TOKEN_KEY,this.token)}catch{this.identityNotSaved=true}}}
  }
  read(id){
    if(!this.cache.has(id)){
      let value;try{value=JSON.parse(this.storage.getItem(PREFIX+id)||'null');if(!value){const old=JSON.parse(this.storage.getItem(LEGACY+id)||'null');if(old&&(old.text||old.tags?.length))value={...old,etag:null,pending:!!this.endpoint,legacyImport:true,revision:old.revision||this.makeRevision()}}}catch{}
      this.cache.set(id,normalize(id,value));
    }return this.cache.get(id);
  }
  persist(id){try{this.storage.setItem(PREFIX+id,JSON.stringify(this.read(id)));this.localFailures.delete(id)}catch{this.localFailures.add(id)}this.onChange(id)}
  backup(id,value){try{this.storage.setItem(BACKUP+id,JSON.stringify(value))}catch{this.localFailures.add(id)}}
  draft(id){try{return JSON.parse(this.storage.getItem(BACKUP+id)||'null')}catch{return null}}
  edit(id,changes){const value=normalize(id,{...this.read(id),...changes,legacyImport:false,revision:this.makeRevision(),pending:!!this.endpoint,updatedAt:new Date().toISOString()});this.cache.set(id,value);this.errors.delete(id);this.attempts.delete(id);this.persist(id);this.schedule(id);return value}
  schedule(id,delay=800){clearTimeout(this.timers.get(id));this.timers.delete(id);if(this.endpoint&&this.read(id).pending&&!this.conflicts.has(id))this.timers.set(id,setTimeout(()=>{this.timers.delete(id);void this.flush(id)},delay))}
  async request(id,options={}){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);try{return await this.fetcher(`${this.endpoint}?gameId=${encodeURIComponent(id)}`,{...options,cache:'no-store',credentials:'same-origin',signal:controller.signal,headers:{Authorization:`Bearer ${this.token}`,...options.headers}})}finally{clearTimeout(timer)}}
  async load(id,{force=false}={}){
    if(!this.endpoint||(!force&&this.loaded.has(id)))return;
    if(this.loading.has(id))return this.loading.get(id);
    const job=(async()=>{
      try{
        const response=await this.request(id);if(!response.ok)throw Error('load');const result=await response.json(),remote=normalize(id,{...(result.review||blank(id)),etag:result.etag??null}),current=this.read(id);
        if(!current.pending||same(current,remote)){this.cache.set(id,remote);this.conflicts.delete(id)}
        else if(current.legacyImport&&remote.revision){this.backup(id,current);this.cache.set(id,remote);this.conflicts.delete(id)}
        else if(current.etag!==remote.etag)this.conflicts.set(id,remote);
        this.loaded.set(id,Date.now());this.errors.delete(id);this.persist(id);
      }catch{this.errors.add(id);this.onChange(id);throw Error('Review sync unavailable')}
      finally{this.loading.delete(id)}
    })();this.loading.set(id,job);return job;
  }
  async flush(id,{keepalive=false}={}){
    clearTimeout(this.timers.get(id));this.timers.delete(id);
    if(!this.endpoint||!this.read(id).pending||this.conflicts.has(id))return;
    if(this.writing.has(id))return this.writing.get(id);
    const job=(async()=>{
      try{
        await this.load(id);if(this.conflicts.has(id)||!this.read(id).pending)return;
        const snapshot={...this.read(id),tags:[...this.read(id).tags]};this.onChange(id);
        const response=await this.request(id,{method:'PUT',keepalive,headers:{'Content-Type':'application/json'},body:JSON.stringify({gameId:id,text:snapshot.text,tags:snapshot.tags,revision:snapshot.revision,etag:snapshot.etag})});
        const result=await response.json();
        if(response.status===409){this.conflicts.set(id,normalize(id,{...(result.review||blank(id)),etag:result.etag??null}));this.backup(id,this.read(id));this.persist(id);return}
        if(!response.ok)throw Error('save');
        const latest=this.read(id);latest.etag=result.etag??null;
        if(latest.revision===snapshot.revision){latest.pending=false;latest.legacyImport=false;latest.updatedAt=result.review?.updatedAt||latest.updatedAt}
        this.errors.delete(id);this.attempts.delete(id);this.persist(id);
      }catch{this.errors.add(id);this.onChange(id);const attempt=(this.attempts.get(id)||0)+1;this.attempts.set(id,attempt);if(attempt<=4)this.schedule(id,[2000,5000,15000,30000][attempt-1])}
      finally{this.writing.delete(id);this.onChange(id);if(this.read(id).pending&&!this.errors.has(id)&&!this.conflicts.has(id))this.schedule(id,0)}
    })();this.writing.set(id,job);return job;
  }
  useRemote(id){const remote=this.conflicts.get(id);if(!remote)return;this.backup(id,this.read(id));this.cache.set(id,remote);this.conflicts.delete(id);this.errors.delete(id);this.persist(id)}
  async keepMine(id){const remote=this.conflicts.get(id);if(!remote)return;this.read(id).etag=remote.etag;this.conflicts.delete(id);this.edit(id,{});await this.flush(id)}
  restoreDraft(id){const draft=this.draft(id);if(draft)this.edit(id,{text:draft.text,tags:draft.tags})}
  acceptExternal(id,value){if(this.cache.get(id)?.pending)return;this.cache.set(id,normalize(id,value));this.onChange(id)}
  retry(){for(const [id,r] of this.cache)if(r.pending){this.attempts.delete(id);this.schedule(id,0)}}
  flushAll(){for(const [id,r] of this.cache)if(r.pending)void this.flush(id,{keepalive:true})}
}
export function createReviewPanel({onFocus=()=>{}}={}){
  const textarea=document.querySelector('#review-text'),status=document.querySelector('#review-save-status'),counter=document.querySelector('#review-char-count'),chips=[...document.querySelectorAll('[data-review-tag]')];
  const conflict=document.querySelector('#review-conflict'),remoteText=document.querySelector('#review-remote-text'),restore=document.querySelector('#review-restore-draft');
  let current=null,lastRenderedText='';let storage;try{storage=window.localStorage}catch{storage={getItem(){return null},setItem(){throw Error('Storage unavailable')}}}
  const store=new ReviewStore({storage,endpoint:REVIEW_API,onChange:id=>{if(id===current)paint(false)}});
  function paint(replaceText){
    if(!current)return;const review=store.read(current),other=store.conflicts.get(current);
    if(replaceText||document.activeElement!==textarea||textarea.value===lastRenderedText)textarea.value=review.text;lastRenderedText=textarea.value;
    counter.textContent=`${review.text.length} / 4000`;chips.forEach(b=>b.setAttribute('aria-pressed',String(review.tags.includes(b.dataset.reviewTag))));
    conflict.hidden=!other;if(other)remoteText.textContent=[other.text,...other.tags].filter(Boolean).join('\n');restore.hidden=!store.draft(current)||!!other;
    let message='输入后自动保存',state='idle';
    if(store.localFailures.has(current)){message=store.endpoint&&!review.pending?'共享记录已保存 · 本机备份不可用':'本机未能保存，请保留此页面';state='error'}
    else if(other){message='共享记录有新修改 · 你的草稿已保留';state='offline'}
    else if(store.errors.has(current)){message=review.pending?'本机已保存 · 正在重试同步':'暂时未能读取共享记录';state='offline'}
    else if(review.pending){message='正在保存共享记录';state='saving'}
    else if(review.revision){message=store.endpoint?'已保存 · 所有人可见':'已保存 · 当前浏览器';state='saved'}
    else if(store.loaded.has(current)){message='共享记录已连接';state='saved'}
    status.textContent=message;status.dataset.state=state;
  }
  textarea.addEventListener('focus',onFocus);textarea.addEventListener('input',()=>{if(current)store.edit(current,{text:textarea.value})});textarea.addEventListener('blur',()=>{if(current)void store.flush(current)});
  for(const chip of chips){chip.addEventListener('focus',onFocus);chip.addEventListener('click',()=>{if(!current)return;onFocus();const tags=new Set(store.read(current).tags),tag=chip.dataset.reviewTag;tags.has(tag)?tags.delete(tag):tags.add(tag);store.edit(current,{tags:[...tags]});store.schedule(current,0)})}
  document.querySelector('#review-use-remote').onclick=()=>{store.useRemote(current);paint(true)};
  document.querySelector('#review-keep-mine').onclick=()=>void store.keepMine(current);
  restore.onclick=()=>{store.restoreDraft(current);paint(true)};
  document.querySelector('#review-storage-note').textContent=REVIEW_API?'评论和标签由所有访客共享；收藏与已玩仅保存在本机。':'评论保存在当前浏览器。';
  async function refresh(){if(current&&document.visibilityState!=='hidden'){try{await store.load(current,{force:true});if(store.read(current).pending)store.schedule(current,0)}catch{}}}
  window.addEventListener('online',()=>{store.retry();void refresh()});window.addEventListener('focus',()=>void refresh());window.addEventListener('pagehide',()=>store.flushAll());
  document.addEventListener('visibilitychange',()=>{if(document.hidden)store.flushAll();else void refresh()});
  window.addEventListener('storage',event=>{if(event.key?.startsWith(PREFIX)){try{store.acceptExternal(event.key.slice(PREFIX.length),JSON.parse(event.newValue||'null'))}catch{}}});
  return{open(game){if(current)void store.flush(current);current=game.id;document.querySelector('#review-game-name').textContent=game.title;paint(true);void refresh()},flush:()=>store.flushAll()};
}
