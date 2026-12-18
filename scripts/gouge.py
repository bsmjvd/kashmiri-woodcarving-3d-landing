"""Run with Blender 4.5 in background mode. Origin is the centre of the cutting lip."""
import bpy, math, os
from math import sin, cos, pi
bpy.ops.wm.read_factory_settings(use_empty=True)
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def mat(name,c,metal=.9,rough=.32):
    m=bpy.data.materials.new(name)
    m.diffuse_color=(*c,1)
    m.metallic=metal
    m.roughness=rough
    return m

steel=mat('Honed steel',(.48,.49,.5))
bevel=mat('Mirror edge',(.92,.92,.88),1,.15)
brass=mat('Brass',(.62,.31,.085))
black=mat('Oxide',(.052,.037,.021))
wood=mat('Rosewood',(.14,.038,.012),0,.38)

def mesh(name,verts,faces,m):
    me=bpy.data.meshes.new(name)
    me.from_pydata(verts,[],faces)
    me.update()
    ob=bpy.data.objects.new(name,me)
    bpy.context.collection.objects.link(ob)
    me.materials.append(m)
    for poly in me.polygons: poly.use_smooth=True
    return ob

def turn(name,profile,m):
    v=[]; f=[]
    for i,(x,r) in enumerate(profile):
        for j in range(64):
            a=j*pi/32
            v.append((x,r*cos(a),r*sin(a)+.012))
            if i:
                k=i*64+j; t=i*64+(j+1)%64
                f.append((k-64,t-64,t,k))
    return mesh(name,v,f,m)

turn('Turned handle',[(1.26,0),(1.26,.116),(1.28,.139),(1.33,.15),(1.41,.139),(1.5,.142),(1.78,.181),(2.12,.214),(2.48,.224),(2.72,.212),(2.79,.19),(2.81,.13),(2.81,0)],wood)
turn('Socket',[(.947,0),(.947,.083),(.963,.099),(.976,.103),(1.24,.121),(1.26,.119),(1.26,0)],brass)
for i,(x,r) in enumerate([(.985,.104),(1.016,.106),(1.198,.119),(1.222,.121),(1.38,.146),(1.413,.141),(2.622,.22)]):
    turn('Incised ring',[(x-.006,r-.004),(x-.004,r),(x+.004,r),(x+.006,r-.004)],black)
turn('Shoulder',[(.83,.048),(.851,.071),(.864,.072),(.88,.055),(.94,.055),(.945,.074),(.952,.074)],steel)

# Cross sections blend the hollow-ground flute into a round tang.
v=[];f=[]
for i,(x,width,t,curve) in enumerate([(0,.084,.001,.04),(.008,.085,.003,.04),(.075,.088,.018,.039),(.105,.088,.019,.039),(.3,.083,.02,.035),(.51,.071,.023,.03),(.64,.06,.028,.022),(.75,.05,.041,.008),(.84,.048,.048,0),(.96,.046,.046,0)]):
    for j in range(64):
        a=j*pi/32
        y=cos(a)
        v.append((x,y*width,curve*y*y+t*math.copysign(abs(sin(a))**(.35 if i<6 else 1),sin(a))+.012*min(1,x/.2)))
        if i:
            k=i*64+j; q=i*64+(j+1)%64
            f.append((k-64,q-64,q,k))
ob=mesh('Sweep gouge',v,f,steel)
ob.data.materials.append(bevel)
for i,p in enumerate(ob.data.polygons):
    if i<128 or i%64 in (0,31,32,63): p.material_index=1
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(root,'art','gouge.blend'))
bpy.ops.export_scene.gltf(filepath=os.path.join(root,'public','gouge.glb'),export_format='GLB',export_yup=True)
