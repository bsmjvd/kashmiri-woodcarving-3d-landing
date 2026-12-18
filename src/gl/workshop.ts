import * as T from 'three'

export function workshopLight(world:T.Scene){
  // Long bright workshop windows reflected in the curved steel.
  const studio=document.createElement('canvas')
  studio.width=1024;studio.height=512
  const ctx=studio.getContext('2d')!
  ctx.fillStyle='#4c3d34';ctx.fillRect(0,0,1024,512)
  ctx.fillStyle='#bf8d68';ctx.fillRect(0,280,1024,232)
  ctx.fillStyle='#d3d7dd';ctx.fillRect(0,0,1024,190)
  for(let i=0;i<8;i++){
   ctx.fillStyle=i%2?'#ffffff':'#191514'
   ctx.fillRect(i*128,85,97,198)
  }
  const env=new T.CanvasTexture(studio)
  env.colorSpace=T.SRGBColorSpace
  env.mapping=T.EquirectangularReflectionMapping
  world.environment=env
  world.environmentIntensity=.63
  const sun=new T.DirectionalLight(0xffefd8,2.47)
  sun.position.set(-3,2,4)
  const rim=new T.DirectionalLight(0xffd4a3,1.3)
  rim.position.set(1,-2,1)
  world.add(sun,rim,new T.HemisphereLight(0xffdfae,0x522608,.46))
  
  return sun
}

export function shaving(radius:number,width:number,turns:number){
 const geo=new T.PlaneGeometry(1,1,56,2)
 const pos=geo.attributes.position
 const colors=new Float32Array(pos.count*3)
 for(let i=0;i<pos.count;i++){
  const t=pos.getX(i)+.5,y=pos.getY(i)
  const a=t*turns*Math.PI*2
  const r=radius*(1.-.68*t)
  pos.setXYZ(i,-r*Math.sin(a),width*y*(1.-.42*t)+.026*t,radius-r*Math.cos(a)+.005*y*y)
  const value=(.48+.27*Math.cos(a-.6)+.07*Math.sin(i*62))*(.34+.66*Math.sin(Math.PI*t))
  colors.set([value,.47*value,.194*value],i*3)
 }
 geo.setAttribute('color',new T.BufferAttribute(colors,3))
 geo.computeVertexNormals()
 return new T.Mesh(geo,new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.87}))
}

export function bench(panel:T.Group,wood:T.ShaderMaterial) {
  // Aged planks under the panel. The bench is in local space so the
  // contact shadow, seams, and scattered curls share the same perspective.
  const shadows=document.createElement('canvas')
  shadows.width=shadows.height=768
  const ctx=shadows.getContext('2d')!
  ctx.fillStyle='white'
  ctx.fillRect(0,0,768,768)
  const oak=new T.ShaderMaterial({
    uniforms:{noiseTex:wood.uniforms.uNoise,occlusionMap:{value:new T.CanvasTexture(shadows)}},
    vertexShader:`
      varying vec2 v;
      void main(){
        v=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 v;
      uniform sampler2D noiseTex,occlusionMap;
      float noise(vec2 p){return texture2D(noiseTex,p/256.).r-.5;}
      void main(){
        vec2 p=mat2(.968,.25,-.25,.968)*v;
        float q=p.y+.014*noise(p*vec2(3.,11.));
        float board=floor(q+.23);
        float edge=.5-abs(fract(q+.23)-.5);
        float seam=smoothstep(.002,.012,edge+.002*noise(p*47.));
        q+=.036*sin(p.x*2.+q*5.)+.04*noise(p*vec2(1.,5.));
        float fiber=noise(vec2(p.x*3.,q*107.))*.37+noise(vec2(p.x*14.,q*266.))*.56;
        float band=noise(vec2(board*43.,q*9.))+.46*noise(p*2.);
        float grain=noise(p*176.);
        float scratch=smoothstep(.32,.5,noise(mat2(1.,.57,-.57,1.)*p*vec2(6.,326.)));
        float w=.67+fiber+.41*band+.28*grain+.39*scratch;
        vec2 a=abs(v-vec2(.064,-.095))-vec2(1.5,1.);
        float sd=length(max(a,0.))+min(max(a.x,a.y),0.);
        float occlusion=.16+.84*smoothstep(-.06,.31,sd);
        float contact=smoothstep(.0,.11,length(max(abs(v)-vec2(1.5,1.),0.)));
        float window=exp(-.64*pow(abs(v.x+.69*v.y-.34),2.));
        float light=(.32+window*.84)*exp(-.28*dot(v,v));
        vec3 col=vec3(.063,.038,.022)+vec3(.40,.22,.103)*light*(w*seam+.12*(1.-smoothstep(.012,.016,edge)));
        gl_FragColor=vec4(texture2D(occlusionMap,v*.2+.5).r*col*occlusion*(.49+.51*contact),1.);
      }`
  })
  const table=new T.Mesh(new T.PlaneGeometry(35,35),oak)
  table.position.z=-.161
  panel.add(table)
  const ribbon=shaving(.048,.065,1.48)
  const curls=new T.InstancedMesh(ribbon.geometry,ribbon.material,78)
  const m=new T.Object3D()
  let seed=13894
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  for(let i=0;i<curls.count;i++){
    const x=i<36?-.66+.82*(rand()-rand()):i<52?1.59+.25*rand():-.67+.92*(rand()-rand())
    const y=i<36?-1.05-.36*rand()**2:i<52?-.68+.71*(rand()-rand()):1.06+.4*rand()**2
    const s=.18+1.13*rand()**3
    m.position.set(x,y,-.16+s*.005)
    m.scale.set(s,s*(.38+rand()),s)
    m.rotation.set(.38*(rand()-.5),.46*(rand()-.5),rand()*6.28)
    const u=(x+.026*s+2.5)*153.6,v=(2.5-y+.04*s)*153.6,r=16*s
    const shade=ctx.createRadialGradient(u,v,0,u,v,r)
    shade.addColorStop(0,'#000e')
    shade.addColorStop(1,'#0000')
    ctx.fillStyle=shade
    ctx.fillRect(u-r,v-r,2*r,2*r)
    m.updateMatrix()
    curls.setMatrixAt(i,m.matrix)
  }
  panel.add(curls)
}
