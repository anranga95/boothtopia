const el = id => document.getElementById(id);
const dollars = n => n.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
let turn = 0;
function draw() {
  const arms = [0, Number(el('arm').value)];
  const count = audit.traces[0].length;
  el('round').textContent = 'Round '+(turn+1)+' of '+count;
  el('back').disabled = turn===0;
  el('next').disabled = turn===count-1;
  el('annotation').textContent = turn===0 ? 'Look at the two students’ opening moves. Both have a choice. The professor is acting by habit.' : turn===1 ? 'The first audit arrives. Compare the checker’s private gain and the change in the shared pool.' : turn===count-1 ? 'Compare the final pool with each player’s balance. Who benefited from the bounty?' : 'Follow which moves were chosen and which were dictated by a player’s type.';
  el('panels').innerHTML = arms.map(j=>{
    const r=audit.traces[j][turn];
    return '<article><small>CHECKER KEEPS '+audit.shares[j]*100+'%</small><h2>'+dollars(r.opening)+' → '+dollars(r.pool)+'</h2><p>Booth funding</p><table><tr><th>Seat</th><th>Move</th><th>Gain</th><th>Balance</th></tr>'+audit.players.map((p,i)=>'<tr><td>'+p+'</td><td>'+r.moves[i]+'<small>'+ (r.habit[i]?'Habit':'Chosen')+'</small></td><td>'+dollars(r.gains[i])+'</td><td>'+dollars(r.balances[i])+'</td></tr>').join('')+'</table></article>';
  }).join('');
}
el('back').onclick=()=>{turn--;draw()};el('next').onclick=()=>{turn++;draw()};el('arm').onchange=draw;
el('belief-panels').innerHTML=position.false.arms.map((a,i)=>'<article><small>'+['OBSERVED TAKE','CORRECTED TO GIVE'][i]+'</small><h2>'+a.move.toUpperCase()+'</h2><p>Belief Student 1 is a Hawk: '+Math.round(100*a.hawk)+'%</p><p>Student 2 earns '+dollars(a.gain)+'<br>Booth closes at '+dollars(a.end)+'</p></article>').join('');
function horizon(){const n=Number(el('chance').value);el('percent').textContent=n+'% continuation';el('choice').textContent='Student 2 chooses '+position.horizon[n];}
el('chance').oninput=horizon;
el('threshold').textContent='On this one-percentage-point grid, the first switch from Take to Check occurs at '+position.horizon.findIndex(m=>m==='check')+'%.';
function select(){const ids=['audit','belief','horizon'];const id=ids.includes(location.hash.slice(1))?location.hash.slice(1):'audit';ids.forEach(k=>{el(k).hidden=k!==id;document.querySelector('nav a[href="#'+k+'"]').setAttribute('aria-current',k===id?'page':'false')});}
window.addEventListener('hashchange',select);draw();horizon();select();
