// Deterministic classifier and distance-based sampling of the Blender tube centerline.
export const classes = [
  {name:'DATA', color:0x1674c9, skills:'Python · SQL'},
  {name:'LOGIC', color:0xe5a52d, skills:'Data structures · algorithms'},
  {name:'SYSTEMS', color:0xe66b54, skills:'APIs · cloud integrations'}
];
export function classify(sample) {
  if (!Number.isInteger(sample) || sample<0) throw new RangeError('Invalid sample');
  return sample%classes.length;
}
export function routePoint(route,t) {
  if (!route || route.length<2 || !Number.isFinite(t)) throw new RangeError('Invalid route');
  t=Math.max(0,Math.min(1,t));
  const d=route.slice(1).map((p,i)=>Math.hypot(...p.map((v,j)=>v-route[i][j])));
  let rem=t*d.reduce((a,b)=>a+b,0);
  for(let i=0;i<d.length;i++) {
    if(rem<=d[i] || i===d.length-1) {
      const u=d[i]===0?0:Math.min(1,rem/d[i]);
      return route[i].map((v,j)=>v+(route[i+1][j]-v)*u);
    }
    rem-=d[i];
  }
  return route.at(-1).slice();
}
