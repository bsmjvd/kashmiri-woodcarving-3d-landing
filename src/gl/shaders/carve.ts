export const fibres = /* glsl */ `
  float n(vec2 p) { return texture2D(uNoise, p / 256.).x - .5; }
  float soft(vec2 p) {
    vec2 f = fract(p);
    return n(floor(p)+.5 + f*f*(3.-2.*f));
  }
  float knot(vec2 p) {
    return exp(-dot(p,p));
  }

  // The face cuts through a gently meandering cylinder of uneven growth rings.
  // Interpolate continuous fibre coordinates before sampling individual pores.
  vec3 walnut(vec2 p, out float bump) {
    vec2 a = (p-vec2(.55,-.29))*vec2(4.,9.);
    vec2 b = (p-vec2(-1.28,.55))*vec2(6.,14.);
    float branch = knot(a) + .6*knot(b);
    float y = p.y + .056*p.x + .04*sin(2.3*p.x+1.4*p.y)
            + .075*soft(p*vec2(1.8,2.)) + .024*soft(p*vec2(3.,6.))
            + .009*soft(p*vec2(6.,18.))
            + .003*soft(p*vec2(15.,33.))
            + .00095*n(p*vec2(50.,121.));
    y += (p.y+.29)*knot(a*.75) + (p.y-.55)*knot(b*.85);
    float z = .57 + .20*sin(1.47*p.x+2.1+p.y*.72) + .11*soft(vec2(.65*p.x,y))
            + .065*soft(vec2(2.*p.x,3.*y)) + .19*branch;
    float r = length(vec2(y-.135,z)) + .0025*soft(vec2(p.x*8.,y*21.));
    float ring = 36.*r + .53*soft(vec2(12.*r,2.))
               + .32*n(vec2(48.*r,3.)) + .046*n(vec2(105.*r,p.x*9.));
    float bands = sin(6.283*ring);
    float late = smoothstep(.2,.99,bands)*(1.-smoothstep(.15,.60,fwidth(ring)));
    float tone = .44*soft(vec2(7.*r,1.2*p.x))
               + .27*soft(vec2(21.*r,p.x))
               + .19*n(vec2(58.*r,p.x*2.))
               + .13*n(vec2(151.*r,p.x*5.))
               + .14*soft(vec2(p.x*1.8,y*9.));
    vec2 f = vec2(p.x,y);
    float strand = n(f*vec2(9.,111.))*.48 + n(f*vec2(39.,283.))*.5;
    vec3 pore = texture2D(uNoise, f*vec2(66.,510.)/256.,-.6).rgb-.5;
    float split = smoothstep(.16,.46,pore.x+.12*late);
    float grit = texture2D(uNoise,p*2.8,-.55).a-.5;
    float vein = tone + .23*strand + .14*pore.y + .10*grit
                 - .15*split - late*(.095 + .115*soft(vec2(r*31.,p.x*3.)));
    float strength = 1.+.14*smoothstep(.08,.20,uProgress);
    float value = .55 + .03*uSketchP + .05*uRoughP + (vein*strength - .26*branch)*(1. - .25*uSketchP - .30*uRoughP);
    bump = (pore.z*.045+grit*.042+strand*.044-.048*split);
    return mix(vec3(.168,.062,.028),vec3(.924,.606,.343),clamp(value,0.,1.));
  }

`

const common = /* glsl */ `
  uniform sampler2D uHeightOrder, uDetail, uSketch;
  uniform float uSketchP, uRoughP, uDeepP, uDetailP, uPolishP;
  uniform vec3 uLightPos;
  uniform vec3 uRails;
  varying vec2 vUv;
  varying vec3 vPosition, vView;

  float cut(float stage, float order) {
    return smoothstep(-.009, .009, stage - clamp(order,.01,.99));
  }

  float depthAt(vec4 m, vec2 uv) {
    float rough = cut(uRoughP, m.g);
    float deep = cut(uDeepP, m.g);
    vec2 p=(uv-.5)*vec2(3.,2.);
    float reach = p.y < 0. ? uRails.x : uRails.y;
    float groove=1.-smoothstep(.0,.029,abs(abs(p.y)-.698));
    float border=.026*groove*smoothstep(reach-.014,reach+.014,p.x)*(1.-smoothstep(1.19,1.215,abs(p.x)));
    return max(border*(1.-rough),(1. - m.r)*(.034*rough + .051*deep) + .006*m.b*cut(uDetailP, m.g));
  }
`

export const vertexShader = common + /* glsl */ `
  void main() {
    vUv = uv;
    vPosition = position;
    vPosition.z -= depthAt(texture2D(uHeightOrder, uv),uv);
    vec4 eye = modelViewMatrix * vec4(vPosition, 1.);
    vView = -eye.xyz * mat3(modelViewMatrix);
    gl_Position = projectionMatrix * eye;
  }
`

export const fragmentShader = common + /* glsl */ `
  uniform float uProgress, uTime;
  uniform sampler2D uNoise;

  ${fibres}

  // Each pair encodes a cast shadow from the cutting lip to the heel.
  // The penumbra widens as the handle rises away from the surface.
  uniform vec4 uTools[3],uHandles[3];
  float toolShade(vec2 p, vec4 a, vec4 b) {
    vec2 seg=b.xy-a.xy;
    float t=clamp(dot(p-a.xy,seg)/max(.00001,dot(seg,seg)),0.,1.);
    float d=length(p-a.xy-t*seg);
    float width=mix(a.z,b.z,smoothstep(.25,.72,t));
    float blur=.012+mix(a.w,b.w,t)*.36;
    float shadow=(1.-smoothstep(max(0.,width-blur),width+blur*1.8,d));
    return 1.-shadow*.80*exp(-blur*3.5);
  }

  float sampleDepth(vec2 p) {
    return depthAt(texture2D(uHeightOrder,p),p);
  }

  void main() {
    vec3 L = normalize(uLightPos-vPosition);
    vec3 H = normalize(L+normalize(vView));
    float bump;
    vec3 wood = walnut(vPosition.xy,bump);

    vec4 m = texture2D(uHeightOrder,vUv);
    float rough = cut(uRoughP,m.g);
    float deep = cut(uDeepP,m.g);
    float detail = cut(uDetailP,m.g);
    float d = depthAt(m,vUv);
    vec2 slope = vec2(0.);
    float shade = 1.;
    if (uRoughP > 0. || abs(vPosition.y)>.64) {
      vec2 stepUV = max(1./vec2(textureSize(uHeightOrder,0)),.65*fwidth(vUv));
      float west = sampleDepth(vUv-vec2(stepUV.x,0.));
      float east = sampleDepth(vUv+vec2(stepUV.x,0.));
      float south = sampleDepth(vUv-vec2(0.,stepUV.y));
      float north = sampleDepth(vUv+vec2(0.,stepUV.y));
      slope = vec2(east-west,north-south)/(stepUV*vec2(6.,4.))*.52;
      float cavity = max(0.,d-(west+east+south+north)*.25);
      vec2 dir = L.xy/vec2(3.,2.);
      float near = d - sampleDepth(vUv+dir*.012)-.009*L.z;
      float far = d - sampleDepth(vUv+dir*.036)-.026*L.z;
      float shadow = smoothstep(.002,.035,max(near,far));
      shade = (1.-shadow*.42)*(1.-.51*smoothstep(.0,.085,d))*exp(-cavity*25.);
    }

    vec2 edge = min(vUv,1.-vUv)*vec2(3.,2.);
    slope += sign(vUv-.5)*(1.-smoothstep(vec2(0.),vec2(.012),edge))*.8;
    vec3 N = normalize(vec3(slope+vec2(bump*.35,bump),1.));
    float lambert = max(0.,dot(N,L));
    float gloss = max(0.,dot(N,H));
    float polish = smoothstep(.0,1.,uPolishP);
    float fresh = max(rough*(1.-rough),deep*(1.-deep))*4.;
    float sketch = texture2D(uSketch,vUv).a * cut(uSketchP,m.g)*(1.-rough);
    wood *= 1.-.89*sketch;
    wood = mix(wood,vec3(.96,.72,.42),fresh*.34);
    wood += vec3(.13,.092,.041)*smoothstep(.001,.024,d)*(1.-rough);
    wood *= mix(vec3(1.),vec3(.90,.78,.71),polish);
    float lamp = 1.44 + .13*rough - .22*length(uLightPos-vPosition);
    float light = clamp(lamp,.39,1.20);
    float sheen = (.10+.07*polish)*pow(gloss,11.)
                + (.16+.40*polish)*pow(gloss,46.);
    sheen *= .98+.02*sin(uTime*1.1);
    vec3 color = wood * (.38+light*(.39+lambert*(.77+.12*deep)))
               + vec3(1.,.77,.5)*sheen*light;
    color *= shade;
    for(int i=0;i<3;i++) color *= toolShade(vPosition.xy,uTools[i],uHandles[i]);
    for(int i=0;i<3;i++) {
      float distanceToTip=length(vPosition.xy-uTools[i].xy);
      color *= 1.-.60*exp(-distanceToTip*32.)*exp(-uTools[i].w*21.);
    }
    color *= vec3(1.,.958,.91)*(1.-.19*smoothstep(.87,1.81,length(vPosition.xy)));
    color *= 1.-.34*texture2D(uDetail,vUv).b*detail;
    gl_FragColor = vec4(color,1.);
  }
`


