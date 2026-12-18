import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { arc, passes } from '../core/passes'
import { MALLET_STRIKES, type CarveState, type Maps, type Stroke } from '../core/contract'
import { shaving, workshopLight } from './workshop'

const ease = T.MathUtils.smoothstep
const mix = T.MathUtils.lerp

// All tools use the cutting lip as their local origin. Turn the handles
// around X, leaving the Y/Z section free for the blade profile.
function turned(group:T.Group, material:T.Material, profile:number[][], sides=36) {
  const points = profile.map(([x,r])=>new T.Vector2(r,x))
  const part = new T.Mesh(new T.LatheGeometry(points,sides),material)
  part.rotation.z=-Math.PI/2
  group.add(part)
}

function metal(color:number, roughness=.28) {
  return new T.MeshStandardMaterial({color,roughness,metalness:.87})
}
function pencil() {
  const tool = new T.Group()
  turned(tool,new T.MeshStandardMaterial({color:0x29211a}),[[0,0],[.04,.009],[.043,0]])
  turned(tool,new T.MeshStandardMaterial({color:0xf6bb7c}),[[.038,.008],[.163,.037]],12)
  turned(tool,new T.MeshStandardMaterial({color:0x39251c,roughness:.37}),[[.156,.037],[1.34,.037],[1.34,0]],6)
  const gold=metal(0xf6c373)
  for (const x of [1.246,1.27,1.328]) turned(tool,gold,[[x,.0373],[x+.01,.0373]],6)
  return tool
}

// Brushed planes on the flat chisel need fine variation between the broad
// reflections from the workshop lights, especially at grazing angles.
function brushedSteel() {
  const m=metal(0xb9bfca,.24)
  m.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 forged;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nforged=position;')
    shader.fragmentShader='varying vec3 forged;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float mark=fract(sin(dot(floor(forged.xy*vec2(91.,1280.)),vec2(19.31,17.72)))*4329.);
      float reflection=sin(forged.y*27.+forged.x*9.+3.*dot(normal,normalize(vViewPosition)));
      float gloss=smoothstep(.4,1.,reflection);
      float line=smoothstep(.071,.082,abs(forged.y));
      outgoingLight*=.64+.36*mark;
      outgoingLight+=vec3(.96,.89,.71)*(.038+.46*gloss+.5*line)*(.64+.36*mark);
      #include <opaque_fragment>
    `)
  }
  return m
}

function handle(color:number) {
  const m=new T.MeshStandardMaterial({color,roughness:.49})
  m.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 blank;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nblank=position;')
    shader.fragmentShader='varying vec3 blank;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float r=length(blank.xz+vec2(.3+.012*sin(blank.y*6.),.31))+.0018*sin(blank.y*42.+blank.x*11.);
      float ring=sin(243.*r+sin(32.*r)*3.+sin(78.*r));
      float pore=fract(sin(dot(floor(vec2(r,blank.y)*vec2(870.,30.)),vec2(13.67,52.31)))*8172.);
      diffuseColor.rgb *= .58+.13*ring+.29*pore+.055*sin(845.*r);
    `)
  }
  return m
}

function mallet(){
  const head=new T.Group()
  const beech=handle(0xaf6836)
  turned(head,beech,[[0,0],[0,.142],[.022,.161],[.114,.146],[.234,.145],[.36,.153],[.398,.15],[.416,.136],[.416,0]])
  const band=metal(0x5e4732,.57)
  for(const x of [.046,.344])turned(head,band,[[x,.158],[x+.022,.156]])
  const handleRoot=new T.Group()
  turned(handleRoot,handle(0x834824),[[.08,.053],[.17,.07],[.33,.049],[.6,.05],[.798,.065],[.84,.055],[.84,0]],18)
  handleRoot.rotation.z=Math.PI/2
  handleRoot.position.x=.21
  head.add(handleRoot)
  return head
}

function flatChisel() {
  const chisel=new T.Group()
  const brass=metal(0xd79640)
  const blade=brushedSteel()
  const polish=metal(0xfff7e9,.14)
  const grip=handle(0x8f451d)
  const ebony=new T.MeshStandardMaterial({color:0x281507})
  turned(chisel,grip,[[.66,0],[.66,.088],[.706,.105],[.748,.109],[.779,.1],[.915,.082],
    [1.13,.111],[1.295,.129],[1.42,.123],[1.474,.112],[1.48,0]],12)
  turned(chisel,brass,[[.52,0],[.52,.06],[.529,.071],[.67,.085],[.68,.08],[.68,0]])
  turned(chisel,brass,[[1.463,.112],[1.467,.12],[1.513,.12],[1.52,.112],[1.52,0]])
  for(const x of [.55,.564,.636])turned(chisel,ebony,[[x,.074+(x-.55)*.1],[x+.006,.075+(x-.55)*.1]])
  turned(chisel,blade,[[.34,.026],[.43,.035],[.453,.051],[.49,.041],[.54,.041]])
  const cross=[[0,.087,.001],[.074,.087,.021],[.31,.08,.024],[.42,.031,.028]]
  const vertices:number[]=[],idx:number[]=[]
  for (const [x,w,h] of cross) vertices.push(x,-w,h, x,-w,-h, x,w,-h, x,w,h)
  for(let i=0;i<3;i++)for(let k=0;k<4;k++) {
    const a=i*4+k,b=i*4+(k+1)%4
    idx.push(a,b,a+4,b,b+4,a+4)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setIndex(idx)
  const sharp=g.toNonIndexed()
  sharp.computeVertexNormals()
  sharp.addGroup(0,24,1)
  sharp.addGroup(24,48,0)
  chisel.add(new T.Mesh(sharp,[blade,polish]))
  return chisel
}

async function gouge(){
  const model=(await new GLTFLoader().loadAsync('/gouge.glb')).scene
  model.rotation.x=Math.PI/2
  model.scale.set(.61,.64,.64)
  model.traverse(obj=>{
    if(!(obj instanceof T.Mesh))return
    const m=obj.material as T.MeshStandardMaterial
    if(m.name==='Honed steel')m.roughness=.24
    const wood=m.name==='Rosewood'
    if(wood||m.name==='Honed steel'||m.name==='Brass'){
      m.customProgramCacheKey=()=>wood?'turned':'forged'
      m.onBeforeCompile=shader=>{
        shader.vertexShader='varying vec3 localP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalP=position;')
        shader.fragmentShader='varying vec3 localP;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          float fiber=localP.y+localP.z*.54+.004*sin(localP.x*17.);
          float scratch=fract(sin(dot(floor(vec2(localP.x,fiber)*vec2(32.,1260.)),vec2(32.12,18.29)))*8467.);
          diffuseColor.rgb *= ${wood?'(.81+.18*sin(440.*fiber)+.36*scratch)':'(.78+.36*scratch)'};
        `)
      }
    }
  })
  const group=new T.Group()
  group.add(model)
  return group
}

const sizes=[[1.71,.057,.136],[1.52,.088,.11],[1.34,.012,.036]]
export async function bindTools(scene:T.Scene,panel:T.Group,material:T.ShaderMaterial,maps:Maps) {
  const [flute,chisel,lead]=[await gouge(),flatChisel(),pencil()]
  const models=[flute,chisel,lead]
  const hammer=mallet()
  panel.add(hammer)
  panel.add(...models)
  const curl=shaving(.091,.089,1.45)
  panel.add(curl)
  const sun=workshopLight(scene)
  const {uTools,uHandles,uRails,uLightPos}=material.uniforms
  const point=new T.Vector3(),next=new T.Vector3(),dir=new T.Vector3()
  const {pixels,width,height}=maps

  function place(id:number,x:number,y:number,z:number,angle:number,pitch:number,roll=0) {
    const model=models[id]
    model.visible=true
    model.position.set(x,y,z)
    model.rotation.set(roll,-pitch,angle,'ZYX')
    const [length,lip,handle]=sizes[id]
    const tipHeight=Math.max(z,0)
    const endHeight=tipHeight+Math.sin(pitch)*length
    const light=uLightPos.value
    const sx=-light.x*.34, sy=-light.y*.34
    uTools.value[id].set(x+tipHeight*sx,y+tipHeight*sy,lip,tipHeight)
    dir.set(length,0,0).applyQuaternion(model.quaternion)
    uHandles.value[id].set(x+dir.x+sx*endHeight,y+dir.y+sy*endHeight,handle,endHeight)
  }

  // Match the height sampled by the displaced wood at the tool's centre.
  function depth(x:number,y:number,s:CarveState) {
    const col=Math.round((x/3+.5)*(width-1)),row=Math.round((.5-y/2)*(height-1))
    const index=4*(row*width+col)
    const strength=1-pixels[index]/255
    const order=pixels[index+1]/255
    return -strength*(.034*ease(material.uniforms.uRoughP.value-order,-.009,.009)+.051*ease(s.deep-order,-.009,.009))
  }

  function sample(i:number,t:number,out:T.Vector3) {
    const a=passes[i]
    const d=arc(i,t)
    out.set(mix(a[0],a[2],t)+(a[0]===a[2]?d:0),mix(a[1],a[3],t)+(a[0]===a[2]?0:d),0)
  }

  const stroke: Stroke = { x:0, y:0, pressure:0, speed:0, hit:false }
  let lastProgress = -1, lastBeat = 0
  return (s:CarveState, dt:number)=>{
    const p=s.progress
    const beat=Math.floor(s.rough*MALLET_STRIKES)
    const delta=lastProgress<0 ? 0 : Math.abs(p-lastProgress)
    stroke.speed=Math.min(1,delta*18/Math.max(.001,dt))
    stroke.hit=false
    const impact=beat!==lastBeat && delta<.02
    lastProgress=p
    lastBeat=beat
    hammer.visible=false
    for(let i=0;i<models.length;i++){
      models[i].visible=false
      uTools.value[i].set(9,9,0,0)
      uHandles.value[i].set(9,9,0,0)
    }
    sun.position.copy(uLightPos.value).applyQuaternion(panel.quaternion)
    const front=mix(-.51,-1.21,ease(p,0,.071))
    const back=mix(1.21,-1.21,ease(p,.101,.183))
    uRails.value.set(front,back,0)
    let angle=0,pitch=0,lift=0,press=0,tool=0
    if(p<.2){
      // Cut two straight mouldings before laying out the botanical work.
      const cross=ease(p,.071,.101)
      const exit=ease(p,.183,.2)
      point.set(mix(front,back,cross),mix(-.698,.698,cross),-.014)
      lift=Math.sin(cross*Math.PI)*.48+exit*1.6
      angle=.18+.09*Math.sin(53*p)+.58*cross*ease(point.x,-.6,.93)
      pitch=.34+.048*Math.cos(88*p)
      press=(1-ease(p,.066,.072))+ease(p,.1,.11)*(1-ease(p,.175,.183))
      const away=ease(p,.016,.071)
      if(away<1){
        place(1,-1.03,.42+away*3.5,.008+away,.107,.079)
        place(2,-.93,.21+away*3.7,.01+away*.93,-.06,.022)
      }
    }else if(p<.88){
      // The edge advances fastest just after each strike. Both the tool
      // and the displacement map consume this same phase.
      const stage=s.chapter===2?s.sketch:s.chapter===3?material.uniforms.uRoughP.value:s.chapter===4?s.deep:s.detail
      tool=s.chapter===2?2:s.chapter===3?1:0
      let i=0
      while(i<passes.length-1 && stage>=passes[i+1][4])i++
      const pass=passes[i]
      const t=T.MathUtils.clamp((stage-pass[4])/(pass[5]-pass[4]),0,1)
      sample(i,t,point)
      const reposition=i<passes.length-1?ease(stage,pass[5],passes[i+1][4]):0
      if(reposition>0){
        sample(i+1,0,next)
        point.lerp(next,reposition)
      }
      press=ease(t,0,.05)*(1-ease(t,.92,1))
      lift=.23*Math.sin(reposition*Math.PI)+1.6*(1-ease(stage,0,.018)+ease(stage,.982,1))
      point.z=depth(point.x,point.y,s)-.003*press
      // Work from the near edge. Lean the handle toward the body and
      // rotate it around the cutting lip as it enters each new pass.
      const vertical=i===1||i===2
      const right=ease(point.x,-.44,1.24)
      const skew=vertical ? 1.35 : .28-.24*point.y
      const nextSkew=(i===0||i===1)?1.35:.28-.24*point.y
      angle=mix(skew,nextSkew,reposition)+.057*Math.sin(stage*68)
      // Keep the moving handle on the bench side of the chapter text.
      angle=mix(angle,1.65,right*(s.chapter%2 ? 1 : .56))
      pitch=(tool===2?1.03:tool===1?.62:.37)+.075*Math.cos(stage*64)
    }else{
      curl.visible=false
      stroke.x=stroke.y=0
      stroke.pressure=Math.sin(Math.PI*s.polish)
      return stroke
    }
    stroke.x=point.x
    stroke.y=point.y
    stroke.pressure=lift<.015 ? press : 0
    stroke.hit=tool===1 && impact && stroke.pressure>.05 && delta>0
    const z=point.z+lift
    // Carry a lifted tool off the top of the bench during tool changes.
    place(tool,point.x,point.y+Math.max(0,lift-.45)*3.8,z,angle,pitch,.066*Math.sin(p*273))
    if(tool===1) {
      // The mallet swings onto the brass end cap. Its striking face is
      // centred on the same local axis as the chisel, including on a tilt.
      const phase=(s.rough*MALLET_STRIKES)%1
      const arcHeight=.235*Math.sin(Math.PI*phase*phase)**2
      hammer.visible=true
      hammer.quaternion.copy(chisel.quaternion)
      hammer.position.set(1.52+arcHeight,0,0).applyQuaternion(chisel.quaternion).add(chisel.position)
      hammer.rotateX(.29)
      hammer.rotateZ(-arcHeight*.87)
      const projected=hammer.position
      uTools.value[0].set(projected.x+.32,projected.y-.39,.17,.82)
      dir.set(.416,0,0).applyQuaternion(hammer.quaternion)
      uHandles.value[0].set(projected.x+.32+dir.x,projected.y-.39+dir.y,.17,.82)
    }
    curl.visible=tool!==2 && press>0
    curl.position.copy(point)
    curl.position.z+=.009
    curl.rotation.set(.18*Math.cos(p*98),0,angle)
    curl.scale.setScalar(press*(tool===1?1.04:s.chapter===5?.48:.84)*(.98+.21*Math.sin(407*p)))
    return stroke
  }
}
