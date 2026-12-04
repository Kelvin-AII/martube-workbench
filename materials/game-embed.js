// Keep game tools available while the portal owns the shared navigation.
if(document.documentElement.classList.contains('is-embedded')){
 const main=document.querySelector('#main'),catalogButton=document.querySelector('#catalog-open'),soundButton=document.querySelector('#sound-toggle');
 const bar=document.createElement('div');bar.className='embedded-game-bar';
 const tools=document.createElement('div');tools.className='embedded-game-tools';
 if(catalogButton)catalogButton.hidden=true;
 if(soundButton)tools.append(soundButton);
 bar.append(tools);main?.prepend(bar);
}
