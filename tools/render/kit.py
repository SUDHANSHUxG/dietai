# Blender helpers for the Diet AI food pieces: seen straight from above, one soft window light from the top left.
import bpy,bmesh,math,random,os,sys
import numpy as np
from mathutils import Vector,Euler,Matrix
D=bpy.data
def srgb(h):
    if isinstance(h,(tuple,list)):return tuple(h)+((1,) if len(h)==3 else ())
    h=h.lstrip('#');c=[int(h[i:i+2],16)/255 for i in (0,2,4)];return tuple((x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4) for x in c)+(1,)
def reset(samples=72):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene;s.render.engine='CYCLES';c=s.cycles;c.device='CPU';c.samples=samples;c.use_denoising=True
    try:c.denoiser='OPENIMAGEDENOISE'
    except Exception as e:print('no oidn',e)
    c.max_bounces=5;c.diffuse_bounces=2;c.glossy_bounces=3;c.transmission_bounces=3;c.transparent_max_bounces=8;c.caustics_reflective=False;c.caustics_refractive=False
    c.use_adaptive_sampling=True;c.adaptive_threshold=.04
    s.render.film_transparent=True;s.view_settings.view_transform='Standard';s.view_settings.exposure=.12;s.view_settings.gamma=1.0
    s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.render.threads_mode='AUTO'
    # world: a pale room, brighter towards the window, darker opposite, so steel has something to reflect
    w=D.worlds.new('w');s.world=w;w.use_nodes=True;n=w.node_tree.nodes;l=w.node_tree.links;n.clear()
    out=n.new('ShaderNodeOutputWorld');bg=n.new('ShaderNodeBackground');geo=n.new('ShaderNodeTexCoord');mp=n.new('ShaderNodeMapping');gr=n.new('ShaderNodeTexGradient');rp=n.new('ShaderNodeValToRGB')
    mp.inputs['Rotation'].default_value=(0,0,math.radians(-45));mp.inputs['Location'].default_value=(.5,0,0);mp.inputs['Scale'].default_value=(.5,.5,.5)
    l.new(geo.outputs['Generated'],mp.inputs[0]);l.new(mp.outputs[0],gr.inputs[0]);l.new(gr.outputs[0],rp.inputs[0]);l.new(rp.outputs[0],bg.inputs[0]);l.new(bg.outputs[0],out.inputs[0])
    e=rp.color_ramp.elements;e[0].position=.0;e[0].color=(.16,.17,.19,1);e[1].position=1;e[1].color=(.95,.95,.93,1);m=e.new(.5);m.color=(.62,.64,.67,1)
    bg.inputs[1].default_value=.55
    cam=D.cameras.new('c');cam.type='ORTHO';co=D.objects.new('c',cam);s.collection.objects.link(co);co.location=(0,0,12);s.camera=co
    def area(loc,size,power,col=(1,1,1),rot=None):
        L=D.lights.new('a','AREA');L.shape='RECTANGLE';L.size=size[0];L.size_y=size[1];L.energy=power;L.color=col;o=D.objects.new('a',L);s.collection.objects.link(o);o.location=loc
        d=Vector((0,0,0))-Vector(loc);o.rotation_euler=d.to_track_quat('-Z','Y').to_euler();o.visible_camera=False;return o
    area((-5,5,6.5),(5,4),620,(1,.975,.94));area((5.5,-3,6),(5,3),120,(.93,.96,1));area((0,-6.5,4),(6,1.6),70,(1,1,1))
    return s
def catcher(z=0):
    bpy.ops.mesh.primitive_plane_add(size=30,location=(0,0,z));o=bpy.context.object;o.is_shadow_catcher=True;return o
def tree(m):
    m.use_nodes=True;return m.node_tree.nodes,m.node_tree.links
def principled(name='m',color='#ffffff',rough=.5,metal=0,sss=0,sssc=None,coat=0,coatr=.1,spec=.5,bump=None,trans=0,ior=1.45,var=None,sheen=0):
    """color: hex, or an image datablock; bump: (scale,strength,detail) noise; var: (scale, hex2, amount) colour variation"""
    m=D.materials.new(name);n,l=tree(m);b=[x for x in n if x.type=='BSDF_PRINCIPLED'][0]
    src=None
    if isinstance(color,bpy.types.Image):
        t=n.new('ShaderNodeTexImage');t.image=color;src=t.outputs[0];l.new(src,b.inputs['Base Color'])
    else:b.inputs['Base Color'].default_value=srgb(color)
    if var:
        tc=n.new('ShaderNodeTexCoord');ns=n.new('ShaderNodeTexNoise');ns.inputs['Scale'].default_value=var[0];ns.inputs['Detail'].default_value=4;l.new(tc.outputs['Object'],ns.inputs['Vector'])
        rp=n.new('ShaderNodeValToRGB');rp.color_ramp.elements[0].position=.5-var[2]/2;rp.color_ramp.elements[1].position=.5+var[2]/2;l.new(ns.outputs[0],rp.inputs[0])
        mx=n.new('ShaderNodeMix');mx.data_type='RGBA';l.new(rp.outputs[0],mx.inputs['Factor'])
        A=[i for i in mx.inputs if i.name=='A' and i.type=='RGBA'][0];Bn=[i for i in mx.inputs if i.name=='B' and i.type=='RGBA'][0]
        if src:l.new(src,A)
        else:A.default_value=srgb(color)
        Bn.default_value=srgb(var[1]);O=[o for o in mx.outputs if o.type=='RGBA'][0];l.new(O,b.inputs['Base Color'])
    b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal;b.inputs['IOR'].default_value=ior
    b.inputs['Specular IOR Level'].default_value=spec;b.inputs['Coat Weight'].default_value=coat;b.inputs['Coat Roughness'].default_value=coatr;b.inputs['Transmission Weight'].default_value=trans;b.inputs['Sheen Weight'].default_value=sheen
    if sss:b.inputs['Subsurface Weight'].default_value=sss;b.inputs['Subsurface Radius'].default_value=(1,.5,.25) if not sssc else sssc;b.inputs['Subsurface Scale'].default_value=.06
    if bump:
        tc=n.new('ShaderNodeTexCoord');ns=n.new('ShaderNodeTexNoise');ns.inputs['Scale'].default_value=bump[0];ns.inputs['Detail'].default_value=bump[2] if len(bump)>2 else 3;l.new(tc.outputs['Object'],ns.inputs['Vector'])
        bp=n.new('ShaderNodeBump');bp.inputs['Strength'].default_value=bump[1];bp.inputs['Distance'].default_value=.05;l.new(ns.outputs[0],bp.inputs['Height']);l.new(bp.outputs[0],b.inputs['Normal'])
    return m
def link(o,coll=None):(coll or bpy.context.scene.collection).objects.link(o);return o
def mesh(name,verts,faces,mat=None,smooth=True,uvs=None):
    me=D.meshes.new(name);me.from_pydata([tuple(v) for v in verts],[],[tuple(f) for f in faces]);me.update()
    if uvs is not None:
        u=me.uv_layers.new(name='uv');
        idx=np.empty(len(me.loops),dtype=np.int64);me.loops.foreach_get('vertex_index',idx);u.data.foreach_set('uv',np.asarray(uvs,dtype=np.float32)[idx].ravel())
    if smooth:me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    o=D.objects.new(name,me)
    if mat:me.materials.append(mat)
    return o
def lathe(profile,seg=128,mat=None,name='lathe'):
    P=np.array(profile,float);n=len(P);a=np.linspace(0,2*np.pi,seg,endpoint=False);V=np.stack([np.outer(P[:,0],np.cos(a)),np.outer(P[:,0],np.sin(a)),np.repeat(P[:,1][:,None],seg,1)],-1).reshape(-1,3)
    F=[(i*seg+j,i*seg+(j+1)%seg,(i+1)*seg+(j+1)%seg,(i+1)*seg+j) for i in range(n-1) for j in range(seg)]
    return link(mesh(name,V,F,mat))
def disc(r,z=0,rings=48,seg=128,height=None,mat=None,name='disc',edge=None):
    """radial grid with height(x,y,rn); uv covers -r..r"""
    rs=np.linspace(0,1,rings+1)[1:];a=np.linspace(0,2*np.pi,seg,endpoint=False);X=[0.];Y=[0.];R=[0.]
    for q in rs:
        e=np.ones(seg) if edge is None else 1+edge(a)*q**2
        X+=list(r*q*np.cos(a)*e);Y+=list(r*q*np.sin(a)*e);R+=[q]*seg
    X=np.array(X);Y=np.array(Y);R=np.array(R);Z=np.full_like(X,z) if height is None else z+height(X,Y,R)
    F=[(0,1+j,1+(j+1)%seg) for j in range(seg)]+[(1+i*seg+j,1+(i+1)*seg+j,1+(i+1)*seg+(j+1)%seg,1+i*seg+(j+1)%seg) for i in range(rings-1) for j in range(seg)]
    return link(mesh(name,np.stack([X,Y,Z],-1),F,mat,uvs=np.stack([X/r/2/1.12+.5,Y/r/2/1.12+.5],-1)))
# value noise in numpy, for heights and textures
def _lat(seed,n=64):return np.random.RandomState(seed).rand(n,n)
def noise(x,y,scale=1,seed=0,octaves=3,gain=.5):
    x=np.asarray(x,float)*scale+100.3;y=np.asarray(y,float)*scale+100.7;v=0;amp=1;tot=0
    for o in range(octaves):
        L=_lat(seed+o*17);xi=np.floor(x).astype(int);yi=np.floor(y).astype(int);fx=x-xi;fy=y-yi;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);g=lambda i,j:L[i%64,j%64]
        v=v+amp*((g(xi,yi)*(1-fx)+g(xi+1,yi)*fx)*(1-fy)+(g(xi,yi+1)*(1-fx)+g(xi+1,yi+1)*fx)*fy);tot+=amp;amp*=gain;x=x*2.03+7.1;y=y*2.03+3.3
    return v/tot
def image(arr,name='tex'):
    """arr HxWx3 in sRGB 0..1"""
    h,w,_=arr.shape;im=D.images.new(name,w,h);px=np.ones((h,w,4),dtype=np.float32);px[...,:3]=np.clip(arr,0,1)[::-1];im.pixels.foreach_set(px.ravel());im.pack();return im
def hexrgb(h):h=h.lstrip('#');return np.array([int(h[i:i+2],16)/255 for i in (0,2,4)])
def poisson(r,mind,n,rng,k=40,inside=None):
    P=[]
    for _ in range(n*k):
        a=rng.random()*2*math.pi;q=r*math.sqrt(rng.random());x,y=q*math.cos(a),q*math.sin(a)
        if inside and not inside(x,y):continue
        if all((x-u)**2+(y-v)**2>mind*mind for u,v in P):
            P.append((x,y))
            if len(P)>=n:break
    return P
def inst(src,loc,rot=(0,0,0),sc=1):
    o=D.objects.new(src.name+'i',src.data);o.location=loc;o.rotation_euler=rot;o.scale=(sc,)*3 if not isinstance(sc,(tuple,list)) else sc;return link(o)
def hide(o):o.hide_render=True;return o
def ico(r=1,sub=3,mat=None,deform=None,name='ico'):
    bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=r)
    if deform:
        for v in bm.verts:v.co=Vector(deform(v.co.copy()))
    me=D.meshes.new(name);bm.to_mesh(me);bm.free();me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));
    if mat:me.materials.append(mat)
    return hide(link(D.objects.new(name,me)))
def rbox(sx,sy,sz,bev=.02,mat=None,seg=3,name='box',jitter=0,rng=None):
    bm=bmesh.new();bmesh.ops.create_cube(bm,size=1);bmesh.ops.scale(bm,vec=(sx,sy,sz),verts=bm.verts)
    if jitter:
        for v in bm.verts:v.co+=Vector([(rng.random()-.5)*jitter for _ in range(3)])
    bmesh.ops.bevel(bm,geom=bm.edges[:]+bm.verts[:],offset=bev,segments=seg,profile=.6,affect='EDGES')
    me=D.meshes.new(name);bm.to_mesh(me);bm.free();me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    if mat:me.materials.append(mat)
    return hide(link(D.objects.new(name,me)))
def cyl(r,h,mat=None,seg=24,bev=.01,name='cyl',caps=None):
    bm=bmesh.new();bmesh.ops.create_cone(bm,cap_ends=True,segments=seg,radius1=r,radius2=r,depth=h);
    if bev:bmesh.ops.bevel(bm,geom=[e for e in bm.edges if e.is_boundary or abs(e.verts[0].co.z-e.verts[1].co.z)<1e-6],offset=bev,segments=2,affect='EDGES')
    me=D.meshes.new(name);bm.to_mesh(me);bm.free();me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    if mat:me.materials.append(mat)
    return hide(link(D.objects.new(name,me)))
def render(name,px,scale,out='out'):
    s=bpy.context.scene;s.camera.data.ortho_scale=scale;s.render.resolution_x=s.render.resolution_y=px;s.render.filepath=f'{out}/{name}.png';bpy.ops.render.render(write_still=True)
