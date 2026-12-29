(() => {
'use strict'
const T=THREE, root=document.querySelector('main')
const host=typeof acquireVsCodeApi==='function' && acquireVsCodeApi()
const {sin,cos,PI,pow,sqrt,abs}=Math, tau=PI*2
const clamp=x=>Math.min(1,Math.max(0,x))
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)}
const mix=(a,b,t)=>a+(b-a)*t
const V=(...args)=>new T.Vector3(...args)
const radians=T.MathUtils.degToRad
function rng(seed){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
// Inclination is measured from the viewer. Curvature functions return
// the local tangent angle along a tepal, measured from the floral axis.
const species={
  'Red spider lily':{
    id:'lycoris',rings:[6,6,6,6,6,6],pigment:['700514','de0710','fa3020'],angle:39,
    length:1.16,width:.082,taper:.83,fold:.33,edge:.16,duration:3.35,
    curve:(t,l,b)=>.26+.7*cos(b)+3.55*t*t+.16*sin(10*t+b)
  },
  'Ivory lily':{
    id:'lilium',rings:[3,3],pigment:['81962b','fff9df','fff8f1'],angle:23,
    length:2.07,width:.41,taper:.75,fold:.27,edge:.055,duration:3.15,
    curve:(t,l)=>.42+.95*t+1.78*t**3-.18*l
  },
  'Pink lotus':{
    id:'nelumbo',rings:[10,9,7,5],pigment:['ecac35','ffe7e0','da1350'],angle:62,
    length:1.76,width:.5,taper:.76,fold:.46,edge:.023,duration:4.05,
    curve:(t,l)=>2.02-.32*l-1.03*t+.18*t**5
  },
  'Velvet rose':{
    id:'rosa',rings:[6,6,5,5,4,4,3],pigment:['40040b','ae0419','d51a34'],angle:21,
    length:1.68,width:.73,taper:.36,fold:.4,edge:.067,duration:4.2,
    curve:(t,l)=>1.55-.182*l-1.55*t+2.08*t**6
  },
  'Golden sunflower':{
    id:'helianthus',rings:[29,23],pigment:['913009','fc9c00','ffd82b'],angle:8,
    length:1.13,width:.167,taper:.7,fold:.36,edge:.06,disc:.68,duration:3.25,
    curve:(t,l)=>1.52+.38*t-.18*l+.14*sin(6*t)
  },
  'California poppy':{
    id:'eschscholzia',rings:[2,2],pigment:['d94600','ff7b03','ffbd13'],angle:43,
    length:1.62,width:1.06,taper:.45,fold:.32,edge:.056,duration:2.45,
    curve:(t,l)=>1.21-.17*l-.95*t+1.12*t*t
  },
  'Snowdrop':{
    id:'galanthus',rings:[3,3],pigment:['83a34f','f9fff6','edf0e6'],angle:55,
    length:1.52,width:.38,taper:.55,fold:.28,edge:.024,duration:3,
    curve:(t,l)=>1.14-.61*l-.67*t+.63*t**3
  },
  'Amethyst dahlia':{
    id:'dahlia',rings:[19,17,15,13,11,9,7,5],pigment:['390525','82115a','d264a9'],angle:11,
    length:1.7,width:.274,taper:.64,fold:.86,edge:.036,duration:4.55,
    curve:(t,l)=>2.2-.238*l-1.16*t+.25*t**4
  },
  'Coral peony':{
    id:'paeonia',rings:[9,8,8,7,6,6],pigment:['8b0c19','f43e48','ff987d'],angle:29,
    length:1.65,width:.59,taper:.34,fold:.43,edge:.113,duration:3.86,
    curve:(t,l)=>2-.24*l-1.68*t+.82*t*t
  },
  'Blue anemone':{
    id:'anemone',rings:[4,4],pigment:['ece2fd','4132bd','514fd1'],angle:18,
    length:1.54,width:.57,taper:.49,fold:.23,edge:.058,duration:2.8,
    curve:(t,l)=>1.71-.22*l-.91*t+.85*t*t
  },
  'Blush tulip':{
    id:'tulipa',rings:[3,3],pigment:['ffcd45','e61a4f','ffafaa'],angle:54,
    length:1.8,width:.63,taper:.52,fold:.46,edge:.038,duration:3.7,
    curve:(t,l)=>1.5-.22*l-2.04*t+1.44*t**4
  },
  'Wild daisy':{
    id:'bellis',rings:[21,18],pigment:['eabd54','fffdf1','efdce4'],angle:14,
    length:1.28,width:.14,taper:.43,fold:.2,edge:.038,disc:.34,duration:2.75,
    curve:(t,l)=>1.59+.28*t-.26*l+.11*cos(5*t)
  },
  'Evening star':{
    id:'platycodon',rings:[5],pigment:['ebe5fd','7250c3','382087'],angle:25,
    length:1.74,width:.65,taper:.9,fold:.34,edge:.045,duration:2.98,
    curve:t=>.62+1.86*t
  }
}
const scene=new T.Scene(),camera=new T.OrthographicCamera(-3,3,3,-3,.1,55)
camera.position.z=15
const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'})
renderer.setClearColor(0x030203)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
root.append(renderer.domElement)
const key=new T.DirectionalLight(0xfff9f2,3.27)
key.position.set(-4.2,6,5)
key.castShadow=true
key.shadow.mapSize.set(1024,1024)
Object.assign(key.shadow.camera,{left:-5.9,right:5.9,top:5.9,bottom:-5.9,near:.2,far:21})
key.shadow.normalBias=.018
key.shadow.bias=-.00032
const rim=new T.DirectionalLight(0xffeff0,1.68)
rim.position.set(4,2,-3.6)
scene.add(key,rim,new T.HemisphereLight(0xfff6ef,0xb6a8a5,.77))
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let name,kind,flowers=[],state='sleep',clock=0,last=0,elapsed=0
let w,h,drag=null,selected=null,replay=0,dirty=true
const kit=[]
function keep(x){kit.push(x);return x}
function matte(color){return keep(new T.MeshStandardMaterial({color,roughness:.91,metalness:0,side:T.DoubleSide}))}
function object(parent,geo,mat){
  const m=new T.Mesh(keep(geo),mat)
  m.castShadow=m.receiveShadow=true
  parent.add(m)
  return m
}
// Height and absorption share a branching vein network. Two texture
// variants are distributed across the whorls by reversing texture coordinates.
function makeSurface(k,random){
  const W=k.form?192:320,H=k.form?320:544,N=W*H
  const albedo=new Uint8Array(4*N),rough=new Uint8Array(4*N),normal=new Uint8Array(4*N)
  const relief=new Float32Array(N),colors=k.pigment.map(c=>[0,2,4].map(i=>parseInt(c.slice(i,i+2),16)))
  const broad=['paeonia','rosa','anemone','eschscholzia'].includes(k.id)
  const cellular=Float32Array.from({length:96*160},()=>random()-.5)
  const byte=x=>Math.max(0,Math.min(255,Math.round(x)))
  for(let j=0;j<H;j++){
    const t=j/(H-1),base=smooth(t*3.6),tip=smooth((t-.44)/.56)
    const rgb=colors[0].map((a,q)=>mix(mix(a,colors[1][q],base),colors[2][q],tip))
    for(let i=0;i<W;i++){
      const x=i/W*2-1,n=j*W+i,u=abs(x+.015*sin(9*t))
      const branch=u*(broad?.54:.95)-t+.14*u*u+.009*sin(14*u+4*t)
      const rib=Math.exp(-u*76),network=pow(.5+.5*cos(branch*76+sin(branch*39)),18)*smooth(u*23)
      const grain=random()-.5,cell=cellular[(j>>2)*96+(i>>2)]
      const fibers=sin(151*x+5*sin(t*4+x*6)+3*t)+.6*sin(x*295+7*sin(t*3+x))
      const tone=1.03-.075*network+.045*rib+.021*fibers+.044*grain+.035*cell+.044*sin(17*x+6*t)
      relief[n]=.86*rib+.48*network+.076*fibers+.082*grain+.062*cell
      for(let q=0;q<3;q++){
        const edge=k.rim?smooth((u-.66-.052*sin(t*21+x*4))/.29):0
        const stripe=k.id==='lilium'?.12*pow(1-u,5):0
        albedo[n*4+q]=byte(mix(rgb[q]*(1-stripe),k.rim?.[q]||0,edge)*tone)
        rough[n*4+q]=byte(218+grain*28+cell*22-13*rib)
      }
      albedo[4*n+3]=rough[4*n+3]=255
    }
  }
  // Scattered raised papillae concentrate around the throat. Add
  // texture relief at the same locations as the pigment markings.
  for(let i=0;i<(k.spots||0);i++){
    const cx=W*(.15+.7*random()),cy=H*(.12+.63*random()**1.6)
    const radius=W*(.003+.012*random()),stretch=1+random()*1.8
    for(let y=Math.floor(cy-radius*stretch);y<=cy+radius*stretch;y++){
      for(let x=Math.floor(cx-radius);x<=cx+radius;x++){
        const d=((x-cx)/radius)**2+((y-cy)/radius/stretch)**2
        if(d>1)continue
        const n=y*W+x,a=.89*smooth((1-d)*3)
        relief[n]+=.73*a
        for(let c=0;c<3;c++)albedo[n*4+c]=mix(albedo[n*4+c],[67,9,23][c],a)
      }
    }
  }
  for(let n=0;n<N;n++){
    normal[n*4]=byte(128+44*((relief[n-1]||0)-(relief[n+1]||0)))
    normal[n*4+1]=byte(128+36*((relief[n-W]||0)-(relief[n+W]||0)))
    normal[n*4+2]=normal[n*4+3]=255
  }
  function texture(data){
    const m=keep(new T.DataTexture(data,W,H))
    m.generateMipmaps=m.needsUpdate=true
    m.minFilter=T.LinearMipmapLinearFilter;m.magFilter=T.LinearFilter
    return m
  }
  const map=texture(albedo);map.colorSpace=T.SRGBColorSpace
  const material=keep(new T.MeshStandardMaterial({map,normalMap:texture(normal),
    normalScale:new T.Vector2(.63,.54),roughnessMap:texture(rough),roughness:.99,
    vertexColors:true,side:T.DoubleSide,metalness:0}))
  // A small fraction of diffuse light passes through thin tips. Absorb
  // the rest as a function of pigment and the distance from the margin.
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float margin=pow(abs(2.*vMapUv.x-1.),3.);
      float thickness=1.15-.37*vMapUv.y-.31*margin;
      float back=max(0.,dot(-normal,normalize(mat3(viewMatrix)*vec3(4.,2.,-3.6))));
      outgoingLight+=.095*reflectedLight.indirectDiffuse*back*exp(-thickness*(1.-diffuseColor.rgb));
      #include <opaque_fragment>
    `)
  }
  return material
}

// Five authored growth poses per blade, combined in one draw per head.
// Local coordinates follow the midrib from the ovary to the petal tip.
function corolla(f,k,random,paint){
  const id=k.id,spider=id==='lycoris',rose=id==='rosa',snow=id==='galanthus'
  const specs=[],rings=k.rings.length, spin=random()*tau
  f.spin=spin
  const many=k.rings.reduce((a,b)=>a+b)>32
  const X=f.hero?(many?12:24):(many?7:12),Y=f.hero?(many?24:38):(many?15:22)
  const count=(X+1)*(Y+1)
  k.rings.forEach((number,l)=>{
    const az=spin+l*(rose?2.4:PI/number)+random()*.12
    for(let i=0;i<number;i++){
      const b=tau*i/number
      const angle=spider?spin+l*tau/rings:az+b+(random()-.5)*.43/number
      const depth=spider?0:l/Math.max(1,rings-1)
      const lag=spider?.29*l/rings:depth*(rose?.55:.46)
      const shortening=snow?.43:id==='dahlia'?.65:rose?.52:id==='nelumbo'?.37:.16
      specs.push({l,i,depth,b,angle,phase:random()*tau,
        delay:lag+.12*(1+cos(angle+f.phase))*.5+random()*.055,
        size:k.length*(1-depth*shortening)*(.943+random()*.11),
        width:k.width*(1-depth*(rose?.44:.24))*(.92+.16*random()),
        curl:random()*.28-.14,travel:0,speed:0,touch:0})
    }
  })
  const N=specs.length*count
  const index=[],uv=new Float32Array(N*2),color=new Float32Array(N*3)
  const poses=Array.from({length:5},()=>new Float32Array(N*3))
  for(let n=0;n<specs.length;n++){
    const p=specs[n],start=n*count
    const {phase,angle,depth,b,l}=p
    const hue=.86+.21*random(),span=spider?.95*sin(b):0
    for(let j=0;j<=Y;j++){
      const t=j/Y
      for(let i=0;i<=X;i++){
        const v=start+j*(X+1)+i,x=i/X*2-1
        if(i<X&&j<Y)index.push(v,v+X+1,v+1,v+1,v+X+1,v+X+2)
        const warp=.041*sin(phase+6*t)*(1-x*x)
        uv[2*v]=(n%2?1-i/X:i/X)+warp
        uv[2*v+1]=t+.04*sin(phase+4*x)*sin(PI*t)
        // Occlusion in the throat and along overlapping inner whorls.
        const shade=hue*(.46+.54*smooth(t*2.75))*(1-.24*depth)*(.955+.045*sin(x*5+phase))
        const spot=snow&&l===1&&t>.81-.11*abs(x)&&abs(x)<.62
        color[v*3]=shade*(spot?.19:1)
        color[v*3+1]=shade*(spot?.49:.95+.05*sin(phase))
        color[v*3+2]=shade*(spot?.07:.97+.072*cos(phase))
      }
    }
    for(let frame=0;frame<5;frame++){
      const pose=poses[frame],q=frame/4
      const expansion=smooth(q)
      let r=(k.disc||.027)*(.36+.56*expansion),z=0
      if(spider){r=.026+.28*expansion;z=.08}
      if(rose)r+=.12*(1-depth)
      const baseR=r
      for(let j=0;j<=Y;j++){
        const t=j/Y
        const travel=.16+.17*(.5+.5*sin(phase+k.form))
        const release=smooth((q-travel*t)/(1-travel*t))
        const shut=(spider?.27:k.disc?.68:.99)*(1-2.02*t)-.012
        const recoil=.45*sin(PI*q)*t*t
        const arc=mix(shut,k.curve(t,l,b)+p.curl*t,release)-recoil
        const len=p.size*(.71+.29*expansion)/Y
        if(j){r+=len*sin(arc);z+=len*cos(arc)}
        const girth=pow(Math.max(.00001,sin(PI*t)),k.taper)
        const flare=k.flare??.19
        const width=p.width*girth*(.53+.47*expansion)*(1+flare*(2*t-1))
        const a=angle+span*expansion+.041*sin(phase+4*t)+
          (rose?.64*t*(.5+depth):id==='platycodon'?.29*t:0)
        const ca=cos(a),sa=sin(a)
        for(let i=0;i<=X;i++){
          const u=i/X*2-1
          const rag=k.edge*(sin(t*33+phase+u)+.45*sin(59*t-7*u+phase))
          const fold=width*(k.fold*u*u+.095*u*sin(phase+6*t)+.024*cos(PI*4*u)+
            t*rag*(u*u+.23*sin(9*u+phase)))
          const transverse=u*width*(1+u*u*.32*rag)+.026*t*sin(phase+5*t)
          const rr=r-fold*cos(arc),offset=3*(start+j*(X+1)+i)
          pose[offset]=rr*ca-transverse*sa
          pose[offset+1]=rr*sa+transverse*ca
          pose[offset+2]=z+fold*sin(arc)
          if(spider){
            pose[offset]+=baseR*(cos(angle)*smooth(t*5)-ca)
            pose[offset+1]+=baseR*(sin(angle)*smooth(t*5)-sa)
          }
        }
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setIndex(index)
  const attribute=(data,n=3)=>new T.BufferAttribute(data,n)
  geo.setAttribute('uv',attribute(uv,2))
  geo.setAttribute('color',attribute(color))
  const normals=poses.map(pose=>{
    geo.setAttribute('position',attribute(pose))
    geo.computeVertexNormals()
    return geo.attributes.normal.array.slice()
  })
  const pos=attribute(poses[0].slice()),norm=attribute(normals[0].slice())
  geo.setAttribute('position',pos.setUsage(T.DynamicDrawUsage))
  geo.setAttribute('normal',norm.setUsage(T.DynamicDrawUsage))
  geo.boundingSphere=new T.Sphere(V(),3)
  const petals=object(f.head,geo,paint)
  petals.userData.blades=specs
  petals.userData.faces=2*X*Y
  f.petals=petals
  f.form=(progress,dt)=>{
    for(let n=0;n<specs.length;n++){
      const p=specs[n]
      const goal=smooth((progress-p.delay)/(1-p.delay))+.125*p.touch
      p.touch*=Math.exp(-dt*3.6)
      if(reduced.matches){p.travel=goal;p.speed=0}
      else{
        const steps=Math.ceil(dt*80),h=dt/steps
        const omega=12+2.1*sin(p.phase)
        for(let j=0;j<steps;j++){
          p.speed+=h*((goal-p.travel)*omega*omega-1.51*omega*p.speed)
          p.travel+=p.speed*h
        }
      }
      // Row-specific lag keeps the margins moving after the base settles.
      for(let row=0;row<=Y;row++){
        const along=row/Y
        const lag=along*along*(.19*(f.windX*cos(p.angle)+f.windY*sin(p.angle))+.013*f.vx*sin(p.phase)-.052*p.speed+.009*sin(clock*1.33+p.phase)+.019*p.touch)
        const t=4*clamp(p.travel+lag)
        const from=Math.min(3,Math.floor(t)),a=t-from
        const lo=poses[from],hi=poses[from+1],nl=normals[from],nh=normals[from+1]
        const start=(n*count+row*(X+1))*3,end=start+(X+1)*3
        for(let i=start;i<end;i++){
          pos.array[i]=mix(lo[i],hi[i],a)
          norm.array[i]=mix(nl[i],nh[i],a)
        }
      }
    }
    pos.needsUpdate=norm.needsUpdate=true
  }
}
function branch(group,points,radius,material,segments=18){
  const path=new T.CatmullRomCurve3(points)
  return object(group,new T.TubeGeometry(path,segments,radius,7,false),material)
}
function ellipsoid(group,material,x,y,z,rx,ry,rz){
  const m=object(group,new T.SphereGeometry(1,rx<.1?10:24,rx<.1?8:16),material)
  m.scale.set(rx,ry,rz);m.position.set(x,y,z)
  return m
}
function grains(group,amount,fn){
  const geo=keep(new T.SphereGeometry(1,7,5))
  const mat=matte(0xffffff)
  const mesh=keep(new T.InstancedMesh(geo,mat,amount))
  const dummy=new T.Object3D()
  for(let i=0;i<amount;i++){
    const [x,y,z,r,h,color]=fn(i)
    dummy.position.set(x,y,z)
    dummy.scale.set(r,r,h)
    dummy.rotation.set(.13*sin(i),.15*cos(i),i)
    dummy.updateMatrix()
    mesh.setMatrixAt(i,dummy.matrix)
    mesh.setColorAt(i,new T.Color(color).multiplyScalar(.71+.27*sin(i*49)))
  }
  mesh.receiveShadow=true
  group.add(mesh)
}
// Batch each set of anthers and filaments into two static buffers.
function combineParts(parent){
  const batches=new Map()
  for(const part of parent.children){
    if(part.isInstancedMesh)continue
    if(!batches.has(part.material))batches.set(part.material,[])
    batches.get(part.material).push(part)
  }
  for(const [material,parts] of batches){
    if(parts.length<2)continue
    const points=[],normals=[],index=[]
    for(const part of parts){
      part.updateMatrix()
      const geo=part.geometry
      geo.applyMatrix4(part.matrix)
      const start=points.length/3
      for(const j of geo.index.array)index.push(j+start)
      points.push(...geo.attributes.position.array)
      normals.push(...geo.attributes.normal.array)
      parent.remove(part)
      geo.dispose()
    }
    const merged=new T.BufferGeometry()
    merged.setIndex(index)
    merged.setAttribute('position',new T.Float32BufferAttribute(points,3))
    merged.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
    object(parent,merged,material)
  }
}
function organs(f,k,random,mats){
  const g=new T.Group()
  f.head.add(g)
  const id=k.id,disc=k.disc,spider=id==='lycoris',lily=id==='lilium',lotus=id==='nelumbo'
  const tulip=id==='tulipa',anemone=id==='anemone'
  const {olive}=mats
  
  if(disc||anemone){
    const r=disc||.267
    const color=anemone?0x190d23:id==='bellis'?0xf4a006:0x542306
    ellipsoid(g,matte(color),0,0,.07,r,r,r*.37)
    const amount=f.hero?Math.round(1000*r):Math.round(490*r)
    grains(g,amount,i=>{
      const a=2.399963*i,rho=sqrt(i/amount),d=r*rho
      return [cos(a)*d,sin(a)*d,.076+.37*r*sqrt(1-rho*rho),r*1.2/sqrt(amount),.042,
        rho>.87&&!anemone?0xe38c09:color]
    })
  }
  if(lotus){
    const pod=object(g,new T.CylinderGeometry(.257,.117,.32,32),matte(0xd2a32c))
    pod.rotation.x=PI/2;pod.position.z=.22
    grains(g,19,i=>[.05*sqrt(i)*sin(i*2.4),.05*sqrt(i)*cos(i*2.4),.384,.029,.024,0x74632c])
  }
  const N=spider?k.rings.length*6:lily||tulip||id==='galanthus'?6:lotus?44:anemone?30:
    id==='eschscholzia'||id==='paeonia'?24:id==='platycodon'?5:0
  if(lily||tulip||id==='platycodon'){
    const h=lily?(k.form===4?1.62:1.18):.74
    branch(g,[V(),V(.02,.01,h*.6),V(.06,0,h)],.024,olive)
    for(let j=0;j<3;j++)ellipsoid(g,olive,.06+.031*cos(tau*j/3),.031*sin(tau*j/3),h,.042,.042,.051)
  }
  const thread=matte(spider?0xb61c1c:anemone?0x332339:lotus?0xffba1a:0xf6d485)
  const pollen=matte(lily?0x90340b:tulip?0x302016:spider?0xe9a05c:anemone?0x150a21:0xf7b12a)
  for(let i=0;i<N;i++){
    const a=i*tau/N+f.phase*.22
    const reach=(spider?1.25+random()*.59:lily?(k.form===4?.34:.49):lotus||anemone?.4:.27)*(.86+.24*random())
    const z=(spider?1.27+.41*cos(4*i):lily?(k.form===4?1.47:1.02):tulip?.68:anemone?.24:.43)*(.8+.26*random())
    const x=cos(a)*reach,y=sin(a)*reach
    branch(g,[V(0,0,.01),V(x*.51,y*.51,z*(spider?.29:.59)),V(x,y,z)],spider?.007:lily?.016:.011,thread,9)
    const tip=ellipsoid(g,pollen,x,y,z,lily?.142:tulip?.088:.028,lily?.038:.021,lily?.041:.029)
    tip.rotation.set(.24,.16,a+PI/2+.4*random())
  }
  combineParts(g)
  f.core=g
}

// Profiles are local botanical studies, not literal catalogue cultivars.
// The six lily forms each have their own throat, arc, width and reflex.
const lilyForms=[
 {label:'Stargazer',pigment:['ffce52','d00655','fc407c'],width:.51,taper:.71,edge:.088,
  rim:[255,245,237],spots:75,curve:(t,l)=>.68+1.18*t+1.23*t**4-.23*l},
 {label:'Tiger',pigment:['ffc117','ff5800','f0440b'],width:.335,taper:.71,length:2.28,spots:134,
  curve:(t,l)=>.41+3.78*t**1.64-.12*l},
 {label:'Oriental',pigment:['a5bb2a','fff5ec','fffcfc'],length:2.13,width:.54,taper:.79,edge:.106,spots:22,
  curve:(t,l)=>.49+1.21*t+1.07*t**3-.24*l},
 {label:'Asiatic',pigment:['cc4602','ffb800','ffe648'],width:.445,taper:.87,spots:46,
  curve:(t,l)=>1.02+.69*t+.34*t*t-.19*l},
 {label:'Trumpet',pigment:['f5ac06','ffe09c','fffde4'],length:2.39,width:.49,taper:.56,flare:.59,spots:0,
  curve:(t,l)=>.19+.36*t+2.39*t**3-.1*l},
 {label:'Recurved',pigment:['ffbd23','de1020','8c0524'],width:.357,length:2.25,edge:.095,spots:68,
  curve:(t,l)=>.8+3.63*t**1.78-.12*l}
]
// Pigments and whorl counts vary within each family. Width, fluting,
// overlap and the release of the tip are coordinated with these traits.
const familyPalettes={
 lycoris:['c7010c','fff2c5','fd5121','ffbd18','e42364','f0231c'],
 nelumbo:['f72476','fff9f1','ee365a','ffdb65','fd86aa','fff3d6'],
 rosa:['c30522','ff7252','ffd9bc','9c003b','ffbd1a','e73472'],
 helianthus:['ffb400','d54909','f5df52','922309','ff8511','ffd23a'],
 eschscholzia:['ff6512','ffe140','ff364a','fff2c6','ef5400','fa8085'],
 galanthus:['faf9ee','e4f0db','fffdf9','fff9d9','e8f4ef','f2efd9'],
 dahlia:['bd0c72','ff4509','ffb01a','95062c','f32c85','fff0de'],
 paeonia:['f52248','ff8886','e50948','fff6e9','f95040','ca1353'],
 anemone:['3522cd','df061a','faf9ed','8a14b4','e71c66','4e4df3'],
 tulipa:['f41852','ff9308','ed111c','fff1c8','69114f','ffdc1b'],
 bellis:['fff6de','e34367','ffd9dd','feffff','e12f54','ffe8f4'],
 platycodon:['5724bf','fffaf1','974fc5','f4b3c7','334acf','dec1fa']
}
const whorls={
 rosa:[[7,6,5,5,4,3],[5,5,4,3],[8,8,7,6,5,4],[6,5,5,4,3],[5,4,4],[9,7,7,6,5]],
 nelumbo:[[10,9,7,5],[8,6,5],[13,12,10,8],[7,6,4],[9,8,8,7],[8,6]],
 dahlia:[[17,16,14,12,10,9,6],[12,11,10,9,8],[20,18,16,14,12,9,7],[10,9,8,7],[15,13,10,8,6],[11,10,9,8,7,6]],
 paeonia:[[9,8,8,7,6,6],[7,7,6],[11,10,8,8,7],[8,8,7,6],[8,7,6,5,4],[7,6,5]],
 bellis:[[20,16],[16,14,11],[25,20],[21],[17,16,15,12],[23,19]],
 helianthus:[[29,23],[22,19],[24,22,17],[17,16],[31,28],[21,18]],
 anemone:[[4,4],[3,3],[5,5],[4,3],[5,4,3],[4,4,3]]
}
function study(k,i){
  if(k.id==='lilium')return {...k,...lilyForms[i],form:i}
  const shade=familyPalettes[k.id][i]
  const slim=[1,.81,1.13,.91,.79,1.06][i],roll=[0,.36,-.25,.57,-.36,.23][i]
  const palette=[k.pigment[0],shade,i===0?k.pigment[2]:shade]
  if(k.id==='galanthus')palette[2]=shade
  const out={...k,pigment:palette,form:i,label:k.id+'-'+i,
    rings:whorls[k.id]?.[i]||k.rings,
    width:k.width*slim,length:k.length*[1,1.09,.93,1,.91,1.05][i],
    flare:[.18,.36,.07,.21,.3,.13][i],fold:k.fold*(1+roll*.71),
    edge:k.edge*(1+.3*sin(i*4)),taper:k.taper*(1+.27*sin(i*3.7)),
    curve:(t,l,b)=>k.curve(t,l,b)+roll*(t*t*1.42-.22)+.09*sin(t*4+i)*t}
  if(k.disc)out.disc=k.disc*(.99+.17*sin(i*3.7))
  if(k.id==='galanthus'&&i===3)out.rings=[3,4,4,3]
  if(k.id==='tulipa'&&i===3)out.rings=[3,3,3,3]
  if(k.id==='lycoris')out.rings=Array.from({length:[6,5,7,4,6,5][i]},()=>6)
  if(i===2&&['dahlia','tulipa','rosa','nelumbo'].includes(k.id))out.rim=[255,241,227]
  return out
}

// Each point fixes a floral axis in space. Start the bud in that same
// direction so a downward bloom never swings up through its neighbours.
const layouts=[
 [[.53,.45,1,0],[.13,.23,.79,.85],[.79,.79,.76,1.67],[.09,.83,.59,2.81],[.88,.12,.63,.37],[.49,.97,.43,3.42]],
 [[.61,.35,1.03,.16],[.19,.66,.96,1.39],[.12,.09,.82,.58],[.79,.88,.68,2.66],[.98,.55,.55,1.92],[.39,.94,.58,3.21]],
 [[.42,.55,1.02,0],[.82,.32,.74,1.5],[.12,.15,.58,2.34],[.76,.94,.8,.75],[.02,.8,.66,3.22],[.55,.05,.51,1.97]],
 [[.58,.57,1.07,.1],[.25,.14,.85,.37],[.03,.61,.65,1.61],[.9,.14,.64,2.52],[.29,.97,.62,1.17],[.99,.81,.54,3.42]]
]
const plan={lycoris:0,lilium:1,nelumbo:2,rosa:3,helianthus:1,eschscholzia:2,galanthus:3,
 dahlia:0,paeonia:1,anemone:3,tulipa:2,bellis:0,platycodon:1}
// One pigment sport per rare cycle. Preserve the normal and roughness
// maps and the original midrib pattern even on the pale varieties.
const sports={
  lycoris:['a99458','fff8df'],lilium:['641138','f795bc'],
  nelumbo:['b18529','fffbe4'],rosa:['180609','680f28'],
  helianthus:['44110b','b34017'],eschscholzia:['cd8928','fff2cb'],
  galanthus:['74811c','fff6be'],dahlia:['852800','ff9340'],
  paeonia:['af671b','fff2be'],anemone:['540722','e51841'],
  tulipa:['821445','fff4d9'],bellis:['922042','ff90ae'],
  platycodon:['a68266','fff7ff']
}
let sportMix={value:0},variants=new Map(),fall=null,shed=null,previousPointer=null
function unusual(paint){
  if(variants.has(paint))return variants.get(paint)
  const [base,tip]=sports[kind.id].map(c=>[0,2,4].map(i=>parseInt(c.slice(i,i+2),16)))
  const {data,width,height}=paint.map.image
  const pixels=data.slice()
  for(let y=0;y<height;y++){
    const t=y/height
    for(let x=0;x<width;x++){
      const offset=4*(y*width+x)
      const light=Math.max(data[offset],data[offset+1],data[offset+2])/255
      const stripe=kind.id==='tulipa'?.65*pow(.5+.5*sin(x*.122+3*t+sin(x*.046)),5):0
      const amount=clamp(.24+t*.76-stripe)
      for(let j=0;j<3;j++){
        pixels[offset+j]=mix(base[j],tip[j],amount)*(.53+.47*light)
      }
    }
  }
  const map=keep(new T.DataTexture(pixels,width,height))
  map.colorSpace=T.SRGBColorSpace
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true;map.needsUpdate=true
  const variant=keep(paint.clone())
  variants.set(paint,variant)
  variant.onBeforeCompile=shader=>{
    paint.onBeforeCompile(shader)
    shader.uniforms.ordinaryPigment={value:paint.map}
    shader.uniforms.sportMix=sportMix
    shader.fragmentShader='uniform sampler2D ordinaryPigment; uniform float sportMix;\n'+
      shader.fragmentShader.replace('#include <map_fragment>',
        'diffuseColor *= mix(texture2D(ordinaryPigment,vMapUv),texture2D(map,vMapUv),sportMix);')
  }
  variant.map=map
  return variant
}
function arrange(){
  if(!flowers.length)return
  sportMix.value=0
  const rare=Math.random()<1/12?1+Math.floor(Math.random()*3):-1
  for(const [i,f] of flowers.entries()){
    const home=f.home
    const jitter=()=>Math.random()-.5
    f.delay=Math.max(0,home.delay+jitter()*.62)
    f.duration=kind.duration*(.72+Math.random()*.26)
    f.closeDelay=i===0?1.18:.08+Math.random()*1.1
    f.closeTime=1.47+Math.random()*.45
    f.stage=i===0?1:i===5?.82+Math.random()*.15:.94+.06*Math.random()
    f.pose={
      x:home.x+jitter()*(i?.071:.041),y:home.y+jitter()*(i?.083:.04),
      r:home.r*(1+jitter()*(i?.31:.07)),
      side:home.side+jitter()*(i?.33:.12),roll:home.roll+jitter()*.12,
      pitch:home.pitch+jitter()*(i?.28:.065),
      bow:jitter()*.42
    }
    f.nextMaterial=i===rare?unusual(f.paint):f.paint
    f.petals.userData.sport=i===rare
    for(const blade of f.petals.userData.blades){
      blade.originalDelay??=blade.delay
      blade.delay=Math.min(.74,Math.max(0,blade.originalDelay+jitter()*.10))
    }
  }
}
function drift(f,dt){
  const rate=reduced.matches?1:1-Math.exp(-dt*1.34)
  for(const key in f.pose)f[key]=mix(f[key],f.pose[key],rate)
  if(f.nextMaterial&&(!replay||replay<.29)){
    f.petals.material=f.nextMaterial;f.nextMaterial=null
  }
  // A damped head and a delayed response in the flexible petal tips.
  for(let i=0;i<4;i++){
    const step=dt/4
    f.vx+=(-34*f.windX-6.6*f.vx)*step
    f.vy+=(-40*f.windY-7.5*f.vy)*step
    f.windX+=step*f.vx;f.windY+=step*f.vy
  }
}
function wind(e){
  if(reduced.matches||!flowers.length||e.pointerType==='touch')return
  const rect=root.getBoundingClientRect()
  const x=e.clientX-rect.left,y=e.clientY-rect.top,t=e.timeStamp
  const lastPoint=previousPointer
  previousPointer={x,y,t}
  if(!lastPoint||t-lastPoint.t>170)return
  const dx=x-lastPoint.x,dy=y-lastPoint.y
  const velocity=Math.min(1,Math.hypot(dx,dy)/Math.max(5,t-lastPoint.t))
  for(const f of flowers){
    const c=f.head.getWorldPosition(V()).project(camera)
    const d=Math.hypot(x-(1+c.x)*w/2,y-(1-c.y)*h/2)
    const radius=Math.min(w,h)*(.16+.3*f.r)
    const strength=Math.exp(-d*d/(radius*radius))*(.36+velocity)*8/Math.min(w,h)
    f.vx=T.MathUtils.clamp(f.vx+dx*strength,-2.2,2.2)
    f.vy=T.MathUtils.clamp(f.vy-dy*strength,-1.4,1.4)
  }
  dirty=true
}
root.onpointerleave=()=>{previousPointer=null}

function clearFall(restore){
  if(fall){
    scene.remove(fall.mesh)
    fall.mesh.material.dispose();fall.mesh.geometry.dispose()
    fall=null
  }
  if(restore&&shed){
    shed.index.array.set(shed.indices,shed.start)
    shed.index.needsUpdate=true;shed=null
  }
}
function detach(){
  const f=flowers[0],petals=f.petals
  if(reduced.matches||fall||shed||f.progress<.85)return
  const geo=petals.geometry,block=petals.userData.faces*3
  const count=geo.attributes.position.count/petals.userData.blades.length
  petals.updateWorldMatrix(true,false)
  // Select a visible outer petal, freeze its current curvature, and
  // remove exactly those triangles from the parent until the next bud.
  let pick=0,best=-Infinity
  for(let n=0;n<kind.rings[0];n++){
    const tip=V().fromBufferAttribute(geo.attributes.position,(n+1)*count-1).applyMatrix4(petals.matrixWorld)
    const score=tip.z*.45-tip.y+Math.random()*.42
    if(score>best){pick=n;best=score}
  }
  const start=pick*block,index=geo.index
  const indices=index.array.slice(start,start+block)
  const loose=new T.BufferGeometry()
  for(const [key,a] of Object.entries(geo.attributes)){
    const first=pick*count*a.itemSize
    loose.setAttribute(key,new T.BufferAttribute(a.array.slice(first,first+count*a.itemSize),a.itemSize))
  }
  loose.setIndex(Array.from(indices,i=>i-pick*count))
  loose.applyMatrix4(petals.matrixWorld)
  loose.computeBoundingBox()
  const center=loose.boundingBox.getCenter(V())
  loose.translate(-center.x,-center.y,-center.z)
  shed={index,start,indices}
  index.array.fill(0,start,start+block);index.needsUpdate=true
  const material=petals.material.clone()
  material.onBeforeCompile=petals.material.onBeforeCompile
  material.transparent=true;material.depthWrite=false
  const mesh=new T.Mesh(loose,material)
  mesh.name='Falling petal'
  mesh.position.copy(center);scene.add(mesh)
  fall={mesh,center,age:0,spin:Math.random()<.5?-1:1}
}
function descent(dt){
  if(!fall)return
  const {mesh,center,spin}=fall
  const t=fall.age+=dt
  // Gravity with linear drag, a slow flutter and lateral drift.
  mesh.position.x=center.x+spin*(.39*t+.24*sin(3.3*t))
  mesh.position.y=center.y-2.28*(t-(1-Math.exp(-2*t))*.5)
  mesh.position.z=center.z+.57*sin(1.6*t)
  mesh.rotation.set(.98*t+.45*sin(4*t),spin*t*1.7,.42*t)
  mesh.material.opacity=1-smooth((t-1.52)/.94)
  if(t>=2.46)clearFall(false)
}

// Focus follows the actual depth buffer. The direct render path stays
// active when the camera is at rest or motion reduction is requested.
const lens={push:0,focus:1.6,aperture:0}
function makeLens(){
  const target=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1),colorSpace:T.SRGBColorSpace})
  const screen=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const uniforms={
    image:{value:target.texture},depthMap:{value:target.depthTexture},
    focusAt:{value:0},stepSize:{value:new T.Vector2()},aperture:{value:0}
  }
  const mat=new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 tex;
      void main(){tex=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`varying vec2 tex;
      uniform sampler2D image,depthMap;
      uniform vec2 stepSize;
      uniform float aperture,focusAt;
      void main(){
        float z=texture2D(depthMap,tex).r;
        float amount=smoothstep(.009,.081,abs(z-focusAt))*aperture;
        vec3 color=texture2D(image,tex).rgb;
        if(amount>.035){
          vec2 offset=vec2(0.,1.);
          float total=1.;
          for(int i=0;i<12;i++){
            offset=mat2(-.73737,.67549,-.67549,-.73737)*offset;
            vec2 p=tex+stepSize*offset*amount*sqrt(float(i+1)/12.);
            float depth=texture2D(depthMap,p).r;
            float weight=1.-.9*(1.-smoothstep(.008,.03,abs(depth-focusAt)));
            color+=weight*texture2D(image,p).rgb;
            total+=weight;
          }
          color/=total;
        }
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`})
  screen.add(new T.Mesh(new T.PlaneGeometry(2,2),mat))
  return {target,screen,ortho,uniforms}
}
let pass
function photograph(dt){
  const processing=['prompt','work','generate'].includes(state)
  const reveal=state==='bloom'&&!replay?1-smooth(elapsed/4.5):0
  const tracking=processing?1:reveal
  const movement=reduced.matches?0:tracking
  const follow=1-Math.exp(-dt*.99)
  lens.push=mix(lens.push,movement*(.154+.024*sin(clock*.52)),follow)
  lens.aperture=mix(lens.aperture,movement,follow)
  const hero=flowers[0]
  if(!hero){renderer.render(scene,camera);return}
  const rack=processing?.36-.36*cos(clock*.64):0
  lens.focus=mix(lens.focus,mix(hero.depth+.68,flowers[1].depth+.46,rack),follow)
  const zoom=lens.push
  camera.zoom=1+zoom
  camera.position.x=zoom*(hero.base.position.x+sin(clock*.36)*.52)
  camera.position.y=zoom*(hero.base.position.y+.53+.36*cos(clock*.31))
  camera.updateProjectionMatrix()
  if(lens.aperture<.035||!renderer.capabilities?.isWebGL2){
    renderer.render(scene,camera);return
  }
  pass??=makeLens()
  const {target,screen,ortho,uniforms}=pass
  const {width,height}=renderer.domElement
  target.setSize(width,height)
  uniforms.stepSize.value.set(1/width,1/height)
  uniforms.focusAt.value=(camera.position.z-lens.focus-camera.near)/(camera.far-camera.near)
  uniforms.aperture.value=lens.aperture*Math.min(4,Math.min(width,height)*.0055)
  renderer.setRenderTarget(target)
  renderer.render(scene,camera)
  renderer.setRenderTarget(null)
  renderer.render(screen,ortho)
}


function select(next){
  if(!Object.hasOwn(species,next)||next===name)return
  clearFall(true);variants.clear();ending=false;previousPointer=null;replay=0
  for(const f of flowers)scene.remove(f.base)
  for(const resource of kit)resource.dispose()
  kit.length=0;flowers=[];selected=null;drag=null
  name=next;kind=species[name];elapsed=0
  const random=rng(Math.floor(Math.random()*4294967296))
  const mats={olive:matte(0x909331)}
  const mirror=random()<.5?-1:1
  layouts[plan[kind.id]].forEach(([x,y,r,delay],i)=>{
    const hero=i===0,k=study(kind,i),paint=makeSurface(k,random)
    const base=new T.Group(),head=new T.Group()
    base.add(head);scene.add(base)
    // Signed inclinations include an inverted diagonal and a view just
    // beyond the plane of the camera. The large bloom remains readable.
    const inclination=[kind.id==='galanthus'?55:-kind.angle,-35,18,-5,46,112][i]
    const side=[0,58,-24,12,-67,21][i]*mirror
    const f={base,head,hero,phase:random()*tau,progress:0,tilt:0,yaw:0,
      x:.5+mirror*(x-.5)*.91+(random()-.5)*.027,
      y:.5+(y-.5)*.91+(random()-.5)*.03,
      r:r*(['tulipa','galanthus'].includes(kind.id)?1.13:1),
      delay:delay*(.92+.16*random()),stage:1,depth:[1.6,-1.32,.23,.68,-2.1,-.47][i],
      pitch:radians(inclination+(random()-.5)*(hero?5:14)),side:radians(side),
      roll:random()*tau,duration:k.duration,rate:.74+random()*.56,form:k.label,
      paint,bow:0,vx:0,vy:0,windX:0,windY:0}
    f.home={x:f.x,y:f.y,r:f.r,side:f.side,roll:f.roll,pitch:f.pitch,delay:f.delay}
    flowers.push(f)
    corolla(f,k,random,paint)
    f.petals.userData.theme=name
    f.petals.userData.form=k.label
    organs(f,k,random,mats)
  })
  root.setAttribute('aria-label',name==='Ivory lily'?'Lilies':name)
  arrange();position();dirty=true
}
function position(){
  if(!w)return
  const ratio=w/h,span=4.46
  const width=span*Math.max(1,ratio),height=span*Math.max(1,1/ratio)
  camera.left=-width/2;camera.right=width/2;camera.top=height/2;camera.bottom=-height/2
  camera.updateProjectionMatrix()
  const diagonal=Math.min(1.27,Math.pow(Math.max(ratio,1/ratio),.29))
  for(const f of flowers){
    const size=f.r*(f.hero?1:diagonal)
    f.base.scale.setScalar(size)
    f.base.position.set(width*(f.x-.5),height*(.5-f.y),f.depth)
  }
}
function resize(){
  w=Math.max(1,root.clientWidth);h=Math.max(1,root.clientHeight)
  renderer.setPixelRatio(Math.min(1.7,devicePixelRatio,1600/Math.max(w,h)))
  renderer.setSize(w,h,false);position();dirty=true
}
let ending=false
function update(data){
  const changed=data.flower&&data.flower!==name
  if(data.flower)select(data.flower)
  if(data.state && (data.state!==state || data.restart)){
    if(data.state==='sleep'&&state==='bloom'&&!ending){detach();ending=true}
    if(data.state==='bloom'){
      if(!changed)arrange()
      ending=false
      if(!fall)clearFall(true)
    }
    if(data.restart && state==='bloom' && data.state==='bloom')replay=.95
    else replay=0
    for(const f of flowers)f.start=undefined
    state=data.state;elapsed=0
  }
  dirty=true
}
const ray=new T.Raycaster()
root.onpointerdown=e=>{
  if(drag||e.button!==0)return
  const rect=root.getBoundingClientRect()
  ray.setFromCamera({x:(e.clientX-rect.left)/w*2-1,y:1-(e.clientY-rect.top)/h*2},camera)
  const hit=ray.intersectObjects(flowers.map(f=>f.petals),false)[0]
  selected=flowers.find(f=>f.petals===hit?.object)||flowers[0]
  if(hit){
    const {blades,faces}=hit.object.userData
    blades[Math.floor(hit.faceIndex/faces)].touch=1
  }
  root.setPointerCapture(e.pointerId)
  drag={id:e.pointerId,x:e.clientX,y:e.clientY}
  dirty=true
}
root.onpointermove=e=>{
  if(!drag){wind(e);return}
  if(drag.id!==e.pointerId)return
  selected.yaw+=(e.clientX-drag.x)*5/Math.min(w,h)
  selected.tilt=T.MathUtils.clamp(selected.tilt+(e.clientY-drag.y)*4/Math.min(w,h),-1.1,1.1)
  drag.x=e.clientX;drag.y=e.clientY
  dirty=true
}
root.onpointerup=root.onlostpointercapture=root.onpointercancel=e=>{
  if(e.pointerId===drag?.id)drag=null
}
root.ondblclick=()=>{for(const f of flowers)f.yaw=f.tilt=0;dirty=true}
function animate(f,dt){
  const beat=sin(clock*1.21+f.phase),wave=sin(clock*.74+f.phase)
  const fail=state==='fail',working=state==='work'||state==='generate'
  const start=smooth((elapsed-.25*f.delay)/1.13)
  const rest=.024+.037*(1+sin(f.phase))+.005*beat
  let target=rest
  if(state==='edit')target=rest+.13+.085*sin(f.phase*2+clock*1.85)
  if(state==='prompt')target=rest+(.19+.07*wave)*start
  if(working){
    const rolling=.5-.5*cos(clock*f.rate+f.phase+f.delay)
    target=rest+start*(state==='generate'?.34+.42*rolling:.16+.34*rolling)
  }
  if(fail){
    f.beforeFailure??=f.progress
    target=f.beforeFailure*.78
  }else f.beforeFailure=undefined
  if(state==='bloom'&&!replay){
    if(f.start===undefined)f.start=f.progress
    target=mix(f.start,f.stage,smooth((elapsed-f.delay)/f.duration))
    const release=8.35+f.closeDelay
    if(elapsed>release)target=mix(f.stage,rest,smooth((elapsed-release)/f.closeTime))
  }else f.start=undefined
  const speed=reduced.matches?50:replay?4.8:state==='bloom'?9:fail?2.2:1.65
  f.progress=mix(f.progress,target,1-Math.exp(-speed*dt))
  f.droop=mix(f.droop||0,fail?1:0,1-Math.exp(-dt*2.6))
  const opening=smooth(f.progress/.87)
  const bend=f.windX+.011*wave+f.bow*.18
  const drop=f.windY+.009*beat-f.droop*.06
  const axis=f.pitch+f.tilt+.105*f.droop+.007*beat
  const bank=f.side+bend*.42
  // Rotate the local floral axis first, then offset the ovary behind
  // the optical centre. Side views grow along the axis, not up the frame.
  f.head.rotation.set(axis,bank,f.roll+f.yaw,'YXZ')
  const projection=.59*(1-.26*opening)
  f.head.position.set(bend-projection*sin(bank)*cos(axis),drop+projection*sin(axis),0)
  f.form(f.progress,dt)
  const emerging=.16+.84*smooth((f.progress-.14)/.73)
  f.core.scale.set(emerging,emerging,.28+.72*emerging)
  f.core.rotation.y=.012*sin(clock*1.47+f.phase)
}

function frame(now){
  requestAnimationFrame(frame)
  const rest=(state==='sleep'&&elapsed>4||state==='bloom'&&elapsed>15)&&!flowers.some(f=>Math.abs(f.vx)+Math.abs(f.vy)>.02)
  if(document.hidden||(!dirty&&now-last<(drag?16:rest?100:32)))return
  const dt=Math.max(.001,Math.min(.125,(now-last)/1000));last=now
  if(!reduced.matches)clock+=dt
  if(replay){replay=Math.max(0,replay-dt);elapsed=0}
  else elapsed+=dt*(reduced.matches&&elapsed<.9?8:1)
  const complete=state==='bloom'&&!replay
  if(complete&&!ending&&elapsed>8.55){detach();ending=true}
  // Browser-only showcase. The extension never initiates its own success.
  if(!host&&complete&&!reduced.matches&&elapsed>12.7&&!drag){
    arrange();elapsed=0;ending=false
    for(const f of flowers)f.start=undefined
  }
  if(complete)sportMix.value=smooth(elapsed/2.18)
  for(const f of flowers)drift(f,dt)
  if(elapsed<6||replay)position()
  for(const f of flowers)animate(f,dt)
  descent(dt)
  if(shed&&!fall&&(!complete||flowers[0].progress<.12))clearFall(true)
  photograph(dt)
  dirty=false
}
window.addEventListener('resize',resize)
resize()
if(host){
  window.addEventListener('message',e=>update(e.data))
  host.postMessage('ready')
}else{
  const picker=document.querySelector('#species')
  picker.onchange=()=>update({flower:picker.value,state:'bloom'})
  for(const b of document.querySelectorAll('button'))b.onclick=()=>update({state:b.dataset.state,restart:true})
  update({flower:picker.value,state:'bloom'})
}
requestAnimationFrame(frame)
})()
