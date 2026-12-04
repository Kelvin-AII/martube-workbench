/* Keep basic navigation controls independent of the application module graph. */
(()=>{
 const content=document.getElementById('topbar-content');
 const button=document.getElementById('topbar-toggle');
 if(!content||!button)return;
 const key='martube-materials:topbar-collapsed';
 const setCollapsed=(collapsed,persist=true)=>{
  if(collapsed&&content.contains(document.activeElement))button.focus();
  document.body.classList.toggle('topbar-collapsed',collapsed);
  content.inert=collapsed;
  button.setAttribute('aria-expanded',String(!collapsed));
  button.setAttribute('aria-label',collapsed?'展开顶部栏':'收起顶部栏');
  button.title=collapsed?'展开顶部栏':'收起顶部栏';
  if(persist){try{localStorage.setItem(key,JSON.stringify(collapsed))}catch{}}
  window.dispatchEvent(new Event('resize'));
 };
 let collapsed=false;
 try{collapsed=JSON.parse(localStorage.getItem(key))===true}catch{}
 setCollapsed(collapsed,false);
 button.onclick=()=>setCollapsed(!document.body.classList.contains('topbar-collapsed'));
})();
