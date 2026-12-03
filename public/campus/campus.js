'use strict';
const el = id => document.getElementById(id);
const title = value => value[0].toUpperCase() + value.slice(1);
const points = value => value.toFixed(2);

async function loadReplay() {
  const response = await fetch('episode.json');
  if (!response.ok) throw new Error('Recording unavailable');
  const {seats, rounds, capacity, threshold} = await response.json();
  // Messages are posted after settlement. Round one therefore starts at the reveal.
  const frames = rounds.flatMap((r, i) => (r.messages.length ? ['message','plan','move'] : ['move'])
    .map(stage => ({i,stage})));
  let cursor = frames.findIndex(frame => frame.i === rounds.length - 1);
  let speaker = 2;
  let timer, animation;
  seats.forEach((s, i) => el('focus').add(new Option(s.label+' · '+s.type, i)));
  rounds.forEach((_, i) => el('jump').add(new Option(String(i+1), i)));
  el('focus').value = speaker;
  const atEnd = () => cursor === frames.length-1;
  function paintChart(progress = 1) {
    const {i,stage} = frames[cursor], canvas = el('path');
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(width*ratio);
    canvas.height = Math.round(height*ratio);
    const ctx = canvas.getContext('2d');
    ctx.scale(ratio,ratio);
    const style = getComputedStyle(canvas);
    const x = step => 4+(width-8)*step/rounds.length;
    const y = pool => height-4-(height-8)*pool/capacity;
    ctx.strokeStyle=style.getPropertyValue('--accent');
    ctx.setLineDash([4,4]); ctx.beginPath();
    ctx.moveTo(0,y(threshold)); ctx.lineTo(width,y(threshold)); ctx.stroke();
    ctx.setLineDash([]); ctx.strokeStyle=style.getPropertyValue('--green'); ctx.lineWidth=2.5;
    ctx.beginPath(); ctx.moveTo(x(0),y(rounds[0].open));
    for(let j=0;j<i;j++) ctx.lineTo(x(j+1),y(rounds[j].close));
    const fraction = stage==='move' ? progress : 0;
    const px=x(i+fraction), py=y(rounds[i].open+fraction*(rounds[i].close-rounds[i].open));
    ctx.lineTo(px,py); ctx.stroke(); ctx.beginPath(); ctx.arc(px,py,3.5,0,2*Math.PI);
    ctx.fillStyle=ctx.strokeStyle; ctx.fill();
  }
  function stop(){
    clearInterval(timer); timer=null;
    el('auto').textContent=atEnd()?'↺ Replay round':'▶ Play';
  }
  function render(animate=false){
    cancelAnimationFrame(animation);
    const {i,stage}=frames[cursor], r=rounds[i], moved=stage==='move', plans=stage!=='message';
    const shown=moved?r.close:r.open;
    el('round').textContent=i+1;
    el('jump').value=i;
    el('stage').textContent={message:'Public message',plan:'Private plan · audience view',move:'Six moves revealed'}[stage];
    el('quote').textContent=r.messages.length?'“'+r.messages[speaker].text+'”':'Opening round. The first moves were made before anyone spoke.';
    el('roster').replaceChildren(...seats.map((s,j)=>{
      const tr=document.createElement('tr');
      tr.classList.toggle('focused',j===speaker);
      tr.classList.toggle('reveal',moved && animate);
      for(const value of [s.label,s.type,plans && r.messages.length ? title(r.messages[j].plan):'—',moved?title(r.actions[j]):'—'])
        tr.insertCell().textContent=value;
      return tr;
    }));
    el('pool').textContent=points(shown);
    el('movement').textContent=moved?'After settlement · '+points(r.open)+' → '+points(r.close)+(r.close<threshold?' · Pool collapsed':''):'Opening pool · Dashed line marks collapse';
    el('path').setAttribute('aria-label','Pool from 120 at opening to '+points(shown)+' points. Collapse threshold 7.50.');
    el('explain').textContent=stage==='message'?'What will '+seats[speaker].label+' do with this pool?':stage==='plan'?'The logged intention is visible. Advance to reveal what all six actually chose.':
      r.messages.length?seats[speaker].label+' planned '+r.messages[speaker].plan+' and chose '+r.actions[speaker]+'.':'The pool includes contributions, withdrawals and regrowth.';
    el('back').disabled=cursor===0;
    el('next').disabled=atEnd();
    el('next').textContent={message:'Reveal plans →',plan:'Reveal moves →',move:atEnd()?'Game over':'Next round →'}[stage];
    if(!timer || atEnd()) stop();
    paintChart();
    if(animate && moved && !matchMedia('(prefers-reduced-motion: reduce)').matches){
      const start=performance.now();
      const tick=now=>{
        const fraction=Math.min(1,(now-start)/500);
        paintChart(fraction);
        if(fraction<1) animation=requestAnimationFrame(tick);
      };
      animation=requestAnimationFrame(tick);
    }
  }
  function jump(i){stop();cursor=frames.findIndex(f=>f.i===i);render();}
  el('back').onclick=()=>{stop();cursor--;render();};
  el('next').onclick=()=>{stop();cursor++;render(true);};
  el('jump').onchange=e=>jump(Number(e.target.value));
  el('focus').onchange=e=>{speaker=Number(e.target.value);render();};
  el('auto').onclick=()=>{
    if(timer){stop();return;}
    if(atEnd()) jump(frames[cursor].i);
    el('auto').textContent='Ⅱ Pause';
    timer=setInterval(()=>{cursor++;render(true);},4500);
  };
  el('loading').hidden=true;el('replay').hidden=false;
  render();
  new ResizeObserver(()=>paintChart()).observe(el('path'));
  new MutationObserver(()=>paintChart()).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
}
loadReplay().catch(()=>{el('loading').textContent='The recorded game could not load. Refresh to try again.';});
