// Keep game tools available while the portal owns the shared navigation.
if(document.documentElement.classList.contains('is-embedded')){
 const main=document.querySelector('#main'),catalogButton=document.querySelector('#catalog-open'),soundButton=document.querySelector('#sound-toggle');
 const reviewPanel=document.querySelector('#review-panel'),playLayout=document.querySelector('.play-layout');
 const bar=document.createElement('div');bar.className='embedded-game-bar';
 const tools=document.createElement('div');tools.className='embedded-game-tools';
 const reviewToggle=document.createElement('button');reviewToggle.id='review-toggle';reviewToggle.className='review-toggle';reviewToggle.type='button';reviewToggle.setAttribute('aria-controls','review-panel');
 const key='pause-arcade:reviews-collapsed';
 const read=()=>{try{return localStorage.getItem(key)==='true'}catch{return false}};
 const apply=(collapsed,persist=true)=>{
  if(!reviewPanel)return;
  if(collapsed&&reviewPanel.contains(document.activeElement))reviewToggle.focus();
  reviewPanel.hidden=collapsed;reviewPanel.inert=collapsed;
  playLayout?.classList.toggle('review-collapsed',collapsed);
  reviewToggle.textContent=collapsed?'展开评论':'收起评论';
  reviewToggle.setAttribute('aria-expanded',String(!collapsed));
  if(persist){try{localStorage.setItem(key,JSON.stringify(collapsed))}catch{}}
 };
 reviewToggle.onclick=()=>apply(!reviewPanel.hidden);
 if(catalogButton)bar.append(catalogButton);
 if(soundButton)tools.append(soundButton);
 if(reviewPanel)tools.append(reviewToggle);
 bar.append(tools);main?.prepend(bar);apply(read(),false);
 window.addEventListener('storage',event=>{if(event.key===key)apply(read(),false)});
}
