// Integration checks shared by the photo views of Treasure Island, Coit
// and downtown. The western spans use the same datum as the sea plane.
import assert from 'node:assert/strict';
import {stage} from './stage.mjs';
const {bridgeWires,bridgeStations,easternSpan,estuaryGrid,eastBayGrid,easternSegments,
  crossingSheets,BAYDATA,bayGroup,reliefLibrary,sea,demAt}=
 stage('bridgeWires,bridgeStations,easternSpan,estuaryGrid,eastBayGrid,easternSegments,crossingSheets,BAYDATA,bayGroup,reliefLibrary,sea,demAt');
const island=BAYDATA.estuary;
assert.equal(island.lots.length,241);
assert.equal(island.quays.length,20);
assert(bridgeStations.length===5&&easternSpan.length>=30);
for(let i=0;i<5;i++){
   const [x,y,z]=bridgeStations[i];
   const [a,b]=i===4?island.tower:island.towers[i>1?i+1:i];
   assert(Math.hypot(x-a,z-b)<1.1,'tower '+i+' missed its surveyed pier');
   assert(Math.abs(y-160)<.3);
}
const bridgeLength=(a,b)=>Math.hypot(...bridgeStations[a].map((p,k)=>p-bridgeStations[b][k]));
for(const [i,j] of [[0,1],[2,3]])assert(Math.abs(bridgeLength(i,j)-704)<1);
assert(bridgeWires.length/6>=500);
for(let i=0;i<bridgeWires.length;i+=6){
   const [a,h,b,x,y,z]=bridgeWires.slice(i,i+6);
   assert(h>=y-.01, "stay below deck");
   // The east tower is between two decks. Stays fan out to the outer edge.
   assert(Math.hypot(a-x,b-z)<(a>4500?29.01:.26),"off-axis hanger");
   assert(y>=65&&h<=160);
}
for(const grid of [estuaryGrid,eastBayGrid]){
   const [, ,step,w,h,Y]=grid;
   assert(Y.every(Number.isFinite)&&Y.length===w*h&&step<=160);
   const max=Y.reduce((a,b)=>Math.max(a,b),0);
   assert(max>(grid===estuaryGrid?99:433));
}
assert(demAt(estuaryGrid,4169,-2292)>24);
assert(demAt(estuaryGrid,3100,-2100)<0);
assert(demAt(eastBayGrid,6520,-1838)<0);
assert.equal(reliefLibrary.estuary,sea.material.uniforms.easternChart.value);
let triangles=0;
for(const mesh of [...easternSegments,...crossingSheets]){
   const geo=mesh.geometry;
   assert(geo.attributes.position.array.every(Number.isFinite));
   assert(geo.attributes.normal.array.every(Number.isFinite));
   assert(!mesh.castShadow&&!mesh.receiveShadow);
   assert.equal(mesh.parent,bayGroup);
   if(geo.index)triangles+=geo.index.count/3;
}
console.log(island.lots.length,'roofs,',bridgeStations.length,'tower placements,',bridgeWires.length/6,'stays,',easternSpan.length,'approach piers,',triangles,'offshore triangles');
