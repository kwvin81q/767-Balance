(function(scope){
'use strict';
const weights=[0,3.14,6.24,9.16,12,14.71,17.31];
const labels=['P14 / P07','P01 / P08','P02 / P09','P03 / P10','P04 / P11','P05 / P12','P06 / P13'];
const bands=[[0,9],[10,18],[19,28],[29,37],[38,47],[48,56],[57,66],[67,75],[76,85],[86,94],[95,104],[105,113],[114,123],[124,132],[133,142],[143,151],[152,161],[162,170],[171,180],[181,189],[190,198],[199,208],[209,217],[218,227],[228,236],[237,246],[247,255],[256,265],[266,274],[275,284],[285,293],[294,303],[304,312],[313,322],[323,331],[332,341],[342,350],[351,359]];
const wrap=n=>((n-1)%38+38)%38+1;
function phaseHole(phase,column){if(!Number.isInteger(phase)||phase<0||phase>360)throw Error('Enter a whole-degree phase from 0 to 360.');if(![95,99].includes(column))throw Error('Choose 95% or 99%.');const i=bands.findIndex(([a,b])=>(phase===360?0:phase)>=a&&(phase===360?0:phase)<=b);return wrap(25-i+(column===99?1:0));}
function enumerate(offsets){const groups=Array.from({length:20},()=>[]);function visit(i,mag,count,choices){if(i===offsets.length){groups[count].push({mag,count,choices});return;}const o=offsets[i],f=o===0?1:2*Math.cos(o*2*Math.PI/38);for(let s=0;s<weights.length;s++)visit(i+1,mag+weights[s]*f,count+(s?o===0?1:2:0),choices.concat([[o,s]]));}visit(0,0,0,[]);groups.forEach(g=>g.sort((a,b)=>a.mag-b.mag));return groups;}
let left,right;
function search(target,tolerance,left,right,requiredCount){let best=null;for(let count=requiredCount??0;count<=(requiredCount??19);count++){let candidate=null;for(let lc=0;lc<=count;lc++){const lg=left[lc]||[],rg=right[count-lc]||[];if(!rg.length)continue;for(const a of lg){const wanted=target-a.mag;let lo=0,hi=rg.length;while(lo<hi){const mid=(lo+hi)>>1;if(rg[mid].mag<wanted)lo=mid+1;else hi=mid;}for(const index of [lo-1,lo]){const b=rg[index];if(!b)continue;const mag=a.mag+b.mag,error=Math.abs(mag-target);if(!candidate||error<candidate.error-1e-12)candidate={mag,error,count,choices:a.choices.concat(b.choices)};}}}if(candidate&&(!best||candidate.error<best.error-1e-12))best=candidate;if(candidate&&candidate.error<=tolerance+1e-10)return {...candidate,within:true};}return {...best,within:false};}
function solve(target, tolerance = .15, mode = 'balanced') {
  if (!Number.isFinite(target) || target < 0 || target > 128.8) throw Error('Correction outside modeled range.');
  if (!Number.isFinite(tolerance) || tolerance < 0 || tolerance > 5) throw Error('Enter a calculation tolerance from 0 to 5 g.');
  if (mode !== 'balanced' && mode !== 'focal') throw Error('Choose a solution type.');
  left ??= enumerate([0, 1, 2, 3, 4]);
  right ??= enumerate([5, 6, 7, 8, 9]);
  const minimum = search(target, tolerance, left, right);
  if (mode === 'balanced' || !minimum.within || minimum.count === 0) return minimum;

  const radiusOfMinimum = Math.max(...minimum.choices.filter(([, weight]) => weight).map(([offset]) => offset));
  const offsets = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  // Only consider tighter layouts that retain the globally minimum screw count.
  for (let radius = Math.floor(minimum.count / 2); radius < radiusOfMinimum; radius++) {
    const allowed = offsets.slice(0, radius + 1);
    const inner = radius < 4 ? enumerate(allowed) : left;
    const outer = enumerate(allowed.slice(5));
    const candidate = search(target, tolerance, inner, outer, minimum.count);
    if (candidate.within) return candidate;
  }
  return minimum;
}

function rows(plan,hole){const out=[];for(const [offset,s] of plan.choices){if(!s)continue;for(const h of offset?[wrap(hole-offset),wrap(hole+offset)]:[hole])out.push({hole:h,label:labels[s],delta:weights[s]});}return out.sort((a,b)=>a.hole-b.hole);}
const api={weights,labels,bands,wrap,phaseHole,solve,rows};if(typeof module!=='undefined')module.exports=api;else scope.FanBalance=api;
})(globalThis);


