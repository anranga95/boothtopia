const BoothSound = (() => {
  const button=document.getElementById('sound');
  const music=document.getElementById('setup-music');
  const tap=new Audio('audio/piece.wav');
  const till=new Audio('audio/register.wav');
  let muted=false;
  // Carry an explicit setup mute through this launch. Fresh visits start with sound on.
  if(!music) {
    try {
      muted=sessionStorage.getItem('booth-launch-muted')==='yes';
      sessionStorage.removeItem('booth-launch-muted');
    } catch {}
  }
  function musicStart() {
    if (music && !muted && !document.hidden && music.paused) music.play().catch(()=>{});
  }
  function sync(){
    button.textContent=muted?'Sound off':'Sound on';
    button.setAttribute('aria-pressed',String(!muted));
    if (muted) {music?.pause();tap.pause();till.pause();}
    else musicStart();
  }
  button.onclick=()=>{
    muted=!muted;
    sync();
  };
  if(music){
    music.volume=.22;
    document.addEventListener('click',e=>{if(!e.target.closest('#sound,#start')) musicStart();});
    document.addEventListener('visibilitychange',()=>document.hidden?music.pause():musicStart());
    window.addEventListener('pagehide',()=>music.pause());
    window.addEventListener('pageshow',musicStart);
    document.getElementById('start').addEventListener('click',()=>{
      music.pause();
      try { sessionStorage.setItem('booth-launch-muted',muted?'yes':'no'); } catch {}
    });
  }
  sync();
  function play(clip){
    if(muted || document.hidden)return;
    clip.currentTime=0; clip.play().catch(()=>{});
  }
  return {piece:()=>play(tap), register:()=>play(till)};
})();
