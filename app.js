'use strict';
const $ = id => document.getElementById(id);

const solutionLabel = document.createElement('label');
solutionLabel.textContent = 'Solution type';
const solutionType = document.createElement('select');
solutionType.id = 'solution-type';
solutionType.add(new Option('Balanced solution', 'balanced'));
solutionType.add(new Option('Focal point solution', 'focal'));
solutionLabel.append(solutionType);
$('changes').before(solutionLabel);
let calculation;

function renderSolution() {
  const { hole, target, tolerance } = calculation;
  const mode = solutionType.value;
  const plan = FanBalance.solve(target, tolerance, mode);
  $('hole').textContent = hole;
  $('count').textContent = plan.count;
  $('target').textContent = target.toFixed(2) + ' g';
  $('result').textContent = plan.mag.toFixed(2) + ' g';
  $('error').textContent = plan.error.toFixed(4) + ' g';
  $('changes').replaceChildren();
  for (const row of FanBalance.rows(plan, hole)) {
    const change = document.createElement('div');
    change.className = 'change';
    const position = document.createElement('b');
    const screw = document.createElement('span');
    const weight = document.createElement('small');
    position.textContent = 'Hole ' + row.hole;
    screw.textContent = row.label;
    weight.textContent = '+' + row.delta.toFixed(2) + ' g';
    change.append(position, screw, weight);
    $('changes').append(change);
  }
  if (!plan.count) $('changes').textContent = 'No screw changes in the modeled result.';
  const goal = mode === 'focal'
    ? 'Fewest screw changes, grouped as tightly as possible around the target hole'
    : 'Fewest screw changes';
  $('status').textContent = plan.within
    ? goal + ' within ' + tolerance.toFixed(2) + ' g, using the modeled symmetric positions.'
    : 'No solution within the selected tolerance. Showing nearest modeled result; review required.';
}

solutionType.addEventListener('change', () => {
  if (!calculation || $('results').hidden) return;
  renderSolution();
  window.MXTrack?.send('action', solutionType.value === 'focal' ? 'focal-point-solution' : 'balanced-solution');
});

$('form').addEventListener('submit', async event => {
  event.preventDefault();
  $('message').textContent = '';
  $('results').hidden = true;
  if (!$('form').reportValidity()) return;
  $('calculate').disabled = true;
  $('calculate').textContent = 'Calculating…';
  await new Promise(resolve => setTimeout(resolve, 20));
  try {
    const vibe = Number($('vibe').value);
    const phase = Number($('phase').value);
    const column = Number(document.querySelector('[name="column"]:checked').value);
    const tolerance = Number($('tolerance').value);
    if (!Number.isFinite(vibe) || vibe < 0 || vibe > 4) throw Error('Enter vibration from 0 through 4 U₀.');
    calculation = {
      hole: FanBalance.phaseHole(phase, column),
      target: vibe * (column === 95 ? 32.2 : 28.6),
      tolerance
    };
    renderSolution();
    $('results').hidden = false;
    try { window.N1Usage?.calculation(); } catch {}
  } catch (error) {
    $('message').textContent = error.message;
  } finally {
    $('calculate').disabled = false;
    $('calculate').textContent = 'Calculate';
  }
});

for(const input of document.querySelectorAll('input'))input.addEventListener('input',()=>{$('results').hidden=true;});
$('share').addEventListener('click',async()=>{try{if(navigator.share)await navigator.share({title:'N1 Balance',url:location.href});else{await navigator.clipboard.writeText(location.href);$('share').textContent='Link copied';}}catch(e){if(e.name!=='AbortError')$('message').textContent='Copy the app address from your browser to share it.';}});
if('serviceWorker' in navigator){navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>$('offline').textContent='Offline ready').catch(()=>$('offline').textContent='Offline unavailable — open hosted link');}else $('offline').textContent='Open hosted link for offline setup';



