// Run from an isolated game copy with its test harness beside this file.
import {localGame} from './local-game.mjs'
import {mountLocal} from './import-local.mjs'
import assert from 'node:assert/strict'
const {glue:g,window:w,G,tick,key}=localGame({expose:'prepareCoach,useCoach,driveCarriage,standbyCar,sandValve,carriage,control:moveControls,THREE'})
let duplicates=0
for(const lod of [null,0,1]){
 const car=lod===null?null:await mountLocal(g,{lod})
 for(const lesson of ['L1','L5','L2','L5','L4']){
   w.__lesson(lesson)
   tick()
   G.S.t=14
   key('x')
   w.__sim(.133)
   tick()
   const old=!!g.sandValve.visible,modern=!!car?.nodes.sand_assembly.visible
   const count=Number(old)+Number(modern)
   console.log(lod===null?'fallback':'LOD'+lod,lesson,old,modern,count)
   if(old&&modern)duplicates++
   else assert.equal(count,Number(lesson==='L5'))
   if(car && lesson==='L5')assert(car.nodes.lever_sand.rotation.x>.4)
   key('x',false)
   tick()
 }
}
assert.equal(duplicates,0,'Duplicate sand control in both cab LODs')

