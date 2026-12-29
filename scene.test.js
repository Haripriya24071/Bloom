const assert=require('node:assert/strict')
const fs=require('fs')
global.window=global
require('./media/three.js')
const choices=require('./package.json').contributes.configuration.properties['bloom.flower'].enum
const html=fs.readFileSync('preview.html','utf8')
assert.match(html,/src="media\/scene\.js"/)
assert.deepEqual([...html.matchAll(/<option(?: value="([^"]+)" selected)?>([^<]+)<\/option>/g)].map(m=>m[1]||m[2]),choices)
const noop=()=>{}
const root={clientWidth:340,clientHeight:235,append:noop,setAttribute:noop,setPointerCapture:noop,
 getBoundingClientRect:()=>({left:0,top:0})}
const picker={value:choices[1]}
const buttons=['sleep','work','bloom','fail'].map(state=>({dataset:{state}}))
global.document={querySelector:s=>s==='main'?root:picker,querySelectorAll:()=>buttons}
global.devicePixelRatio=1
global.matchMedia=()=>({matches:false})
global.addEventListener=noop
let frame,scene,camera,time=0
global.requestAnimationFrame=f=>frame=f
THREE.WebGLRenderer=class{
 shadowMap={}
 setPixelRatio(){}
 setClearColor(){}
 setSize(){}
 render(s,c){
   scene=s;camera=c
   s.updateMatrixWorld()
   c.updateMatrixWorld()
 }
}
let seed=113
const originalRandom=Math.random
Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
require('./media/scene.js')
function advance(n){
  for(let i=0;i<n;i++)frame(time+=110)
}
function validate(expected=picker.value){
 const heads=[]
 scene.traverse(obj=>{
  if(!obj.isMesh)return
  assert.ok(obj.matrixWorld.elements.every(Number.isFinite))
  if(!obj.userData.blades)return
  heads.push(obj)
  const {material,geometry}=obj
  assert.ok(material.roughness>.85&&material.normalMap&&material.roughnessMap)
  assert.equal(material.emissive.getHex(),0)
  for(const key of ['position','normal'])assert.ok(geometry.attributes[key].array.every(Number.isFinite))
 })
 assert.equal(heads.length,6)
 assert.equal(new Set(heads.map(m=>m.userData.form)).size,6)
 assert.ok(heads.every(m=>m.userData.theme===expected))
 assert.ok(heads.every(m=>m.parent.parent.children.length===1))
 assert.equal(new Set(heads.map(m=>m.material.normalMap)).size,6)
 assert.ok(heads.filter(m=>m.userData.sport).length<=1)
 assert.equal(new Set(heads.map(m=>m.geometry)).size,6)
 return heads
}
for(const value of choices){
 picker.value=value
 picker.onchange()
 advance(1)
 const heads=validate()
 const first=heads[0]
 assert.ok(heads.every(m=>m.userData.theme===value))
 if(value==='Ivory lily'){
   assert.deepEqual(heads.map(m=>m.userData.form),['Stargazer','Tiger','Oriental','Asiatic','Trumpet','Recurved'])
   assert.ok(heads.every(m=>m.userData.blades.length===6))
 }
 const bud=first.geometry.attributes.position.array.slice()
 advance(20)
 const stages=heads.map(m=>m.userData.blades[0].travel)
 assert.ok(Math.max(...stages)-Math.min(...stages)>.06,value+' stagger')
 advance(49)
 validate()
 const open=first.geometry.attributes.position.array
 const diff=bud.reduce((sum,x,i)=>sum+Math.abs(x-open[i]),0)/bud.length
 assert.ok(diff>.07,value+' petal deformation')
 const axes=heads.map(m=>new THREE.Vector3(0,0,1).transformDirection(m.matrixWorld))
 assert.ok(axes.some(v=>v.y>.4)&&axes.some(v=>v.y<-.4),value+' divergent axes')
 assert.ok(axes.some(v=>v.z<0)&&axes.some(v=>v.z>.8),value+' depth')
 const angle=THREE.MathUtils.radToDeg(new THREE.Vector3(0,0,1).transformDirection(first.matrixWorld).angleTo(new THREE.Vector3(0,0,1)))
 if(value==='Pink lotus')assert.ok(angle>50&&angle<75)
 if(value==='Golden sunflower')assert.ok(angle<20)
 buttons[3].onclick();advance(12)
 assert.ok(first.userData.blades[0].travel<.997 && first.userData.blades[0].travel>.45)
 buttons[1].onclick();advance(25)
 assert.ok(first.userData.blades.some(b=>b.travel>.05&&b.travel<.87))
 buttons[0].onclick();advance(35)
 validate()
 assert.ok(first.userData.blades.every(b=>b.travel<.07))
 console.log(value,'passed')
}
const pointer={button:0,pointerId:1,clientX:165,clientY:130}
root.onpointerdown(pointer)
root.onpointermove({...pointer,clientX:220})
advance(1)
root.onpointerup(pointer)
root.ondblclick()
advance(2)
validate()

const primary=validate()[0]
const origin=primary.parent.parent.position.clone()
const intact=primary.geometry.index.array.slice()
buttons[1].onclick();advance(25)
assert.ok(camera.zoom>1.08)
const rect=primary.parent.getWorldPosition(new THREE.Vector3()).project(camera)
const x=(rect.x+1)*170,y=(1-rect.y)*117.5
root.onpointermove({clientX:x-40,clientY:y,timeStamp:100})
root.onpointermove({clientX:x,clientY:y,timeStamp:125})
const initial=primary.parent.position.x
advance(2)
assert.ok(primary.parent.position.x>initial+.035)
Math.random=()=>.02
buttons[2].onclick()
Math.random=originalRandom
advance(66)
assert.ok(camera.zoom<1.01)
assert.ok(origin.distanceTo(primary.parent.parent.position)>.01)
assert.equal(validate().filter(m=>m.userData.sport).length,1)
advance(16)
const fallen=scene.getObjectByName('Falling petal')
assert.ok(fallen)
assert.notDeepEqual(primary.geometry.index.array,intact)
const startY=fallen.position.y
advance(5)
assert.ok(fallen.position.y<startY)
advance(37)
assert.equal(scene.getObjectByName('Falling petal'),undefined)
assert.deepEqual(primary.geometry.index.array,intact)
console.log('Wind, camera, variation, falling geometry and restoration passed')

advance(52)
assert.ok(primary.userData.blades.some(b=>b.travel>.7),'browser demo loops')
let listener,ready
global.acquireVsCodeApi=()=>({postMessage:m=>ready=m})
global.addEventListener=(type,fn)=>{if(type==='message')listener=fn}
delete require.cache[require.resolve('./media/scene.js')]
require('./media/scene.js')
assert.equal(ready,'ready')
const set=state=>listener({data:{state,flower:'Ivory lily'}})
set('sleep');advance(20)
const lilies=validate('Ivory lily')
const travel=()=>lilies.map(h=>h.userData.blades[0].travel)
set('prompt');advance(7)
set('generate');advance(36)
assert.ok(Math.max(...travel())-Math.min(...travel())>.06)
set('bloom');advance(68)
assert.ok(travel()[0]>.85)
advance(25)
assert.ok(Math.max(...travel())-Math.min(...travel())>.12,'independent closing')
advance(30)
set('sleep');advance(125)
assert.ok(travel().every(v=>v<.07),'editor never initiates a demo loop')
console.log('Showcase replay and editor-only event transitions passed')
