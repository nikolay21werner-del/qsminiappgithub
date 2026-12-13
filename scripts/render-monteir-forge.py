"""Render the original MONTEIR Forge portal with Blender: blender -b -t 4 --python scripts/render-monteir-forge.py"""
import bpy
import math
from mathutils import Vector

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
S=bpy.context.scene
S.render.engine="CYCLES"
S.cycles.samples=54
S.cycles.use_denoising=False
S.render.resolution_x=640
S.render.resolution_y=640
S.render.resolution_percentage=100
S.render.image_settings.file_format="PNG"
S.render.image_settings.color_mode="RGBA"
S.render.film_transparent=True
S.world.use_nodes=True
S.world.node_tree.nodes["Background"].inputs["Color"].default_value=(.084,.111,.170,1)
S.world.node_tree.nodes["Background"].inputs["Strength"].default_value=.31
S.view_settings.view_transform="AgX"

def metal(name,color,roughness,metallic):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    p=m.node_tree.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value=(*color,1)
    p.inputs["Metallic"].default_value=metallic
    p.inputs["Roughness"].default_value=roughness
    return m

def emission(name,color,level):
    m=bpy.data.materials.new(name);m.use_nodes=True
    nodes=m.node_tree.nodes;nodes.clear()
    sh=nodes.new("ShaderNodeEmission");sh.inputs["Color"].default_value=(*color,1);sh.inputs["Strength"].default_value=level
    out=nodes.new("ShaderNodeOutputMaterial");m.node_tree.links.new(sh.outputs[0],out.inputs[0]);return m

gold=metal("Frosted silver M",(.015,.096,.134),.31,.60)
edge=metal("Silver chamfer",(.19,.31,.38),.21,.88)
titanium=metal("Gunmetal body",(.023,.045,.068),.33,.75)
dark=metal("Dark chrome",(.076,.124,.172),.25,.84)
glow=emission("Ice-blue slot",(.004,.48,1.0),3.5)
dim=emission("Cold surface lines",(.012,.36,.78),1.2)

# Draw the M in its own local XY plane. The extrusion becomes depth after a rigid rotation.
shape=[(-1.25,-.97),(-1.25,.98),(-.78,.98),(0,.03),(.78,.98),(1.25,.98),(1.25,-.97),(.77,-.97),(.77,.21),(0,-.69),(-.77,.21),(-.77,-.97)]
shape=list(reversed(shape))
n=len(shape)
vertices=[(x,y,z) for z in [-.016,.016] for x,y in shape]
faces=[tuple(reversed(range(n))),tuple(range(n,n*2))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
mesh=bpy.data.meshes.new("MONTEIR M original polygon")
mesh.from_pydata(vertices,[],faces)
mesh.update()
obj=bpy.data.objects.new("MONTEIR M",mesh)
bpy.context.collection.objects.link(obj)
for mat in [gold,dark,edge]:obj.data.materials.append(mat)
for p in obj.data.polygons:p.material_index=0 if p.index<2 else 1
chamfer=obj.modifiers.new("Machined bevel","BEVEL")
chamfer.width=.012;chamfer.segments=3;chamfer.material=2
obj.modifiers.new("Weighted reflections","WEIGHTED_NORMAL")
obj.rotation_euler=(math.radians(87),math.radians(-2),math.radians(-14))
obj.location=(0,-.40,.38)
obj.scale=(.81,.81,.74)

def ring(name,radius,tube,loc,rx,ry,rz,mat):
    bpy.ops.mesh.primitive_torus_add(major_segments=120,minor_segments=10,major_radius=radius,minor_radius=tube,location=loc,rotation=tuple(math.radians(v) for v in (rx,ry,rz)))
    o=bpy.context.object;o.name=name;o.data.materials.append(mat)
    for p in o.data.polygons:p.use_smooth=True
def lathe(name, profile, loc, orient, bands):
    count=160;n=len(profile)
    v=[(r*math.cos(2*math.pi*i/count),r*math.sin(2*math.pi*i/count),z) for i in range(count) for r,z in profile]
    f=[(i*n+j,((i+1)%count)*n+j,((i+1)%count)*n+(j+1)%n,i*n+(j+1)%n) for i in range(count) for j in range(n)]
    m=bpy.data.meshes.new(name);m.from_pydata(v,[],f);m.update()
    o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o);o.location=loc
    o.rotation_euler=tuple(math.radians(v) for v in orient)
    for ma in [titanium,dark,edge,glow,dim]:m.materials.append(ma)
    for p in m.polygons:p.material_index=bands[p.index%n];p.use_smooth=True
    return o

axis=(87,-2,-14);center=(0,.03,.38)
lathe("Machined aperture",
      [(1.37,-.55),(1.49,-.69),(1.75,-.69),(1.90,-.59),(1.95,-.47),(1.95,.42),(1.90,.50),(1.77,.57),(1.67,.53),(1.59,.43),(1.45,.32),(1.37,.04)],
      center,axis,[1,0,2,1,0,1,2,1,2,1,2,1])
from mathutils import Euler
rot=Euler(tuple(math.radians(v) for v in axis),"XYZ").to_matrix()
def rim(name,radius,tube,z,mat):
    offset=rot@Vector((0,0,z))
    ring(name,radius,tube,Vector(center)+offset,*axis,mat)
def segments(name,r,z,material,count,span=.7,thickness=.016):
    curve=bpy.data.curves.new(name,"CURVE");curve.dimensions="3D";curve.bevel_depth=thickness;curve.bevel_resolution=3
    for i in range(count):
        spline=curve.splines.new("POLY");spline.points.add(34)
        for j,p in enumerate(spline.points):
            a=math.tau*(i+j/34*span)/count
            p.co=(r*math.cos(a),r*math.sin(a),z,1)
    o=bpy.data.objects.new(name,curve);bpy.context.collection.objects.link(o);o.rotation_euler=tuple(math.radians(v) for v in axis);o.location=center;o.data.materials.append(material)
segments("Front segmented light guides",1.745,.575,glow,6,.68,.016)
segments("Lateral cooling slots",1.962,.30,glow,12,.31,.019)
segments("Hologram optical scale",1.47,.37,dim,32,.16,.009)
rim("CNC front lip",1.865,.033,.52,edge)
rim("Rear chamfer",1.914,.033,-.61,edge)
rim("Interior ring",1.42,.012,.14,dim)
for shift in (-.39,-.21,.04,.22):
    rim("Side machining seam",1.949,.012,shift,dark)
segments("Projection surround",1.23,.47,dim,3,.56,.009)
# A sparse wire outline reads as projected light, not another metal object.
outline=bpy.data.curves.new("Projected M outline","CURVE");outline.dimensions="3D";outline.bevel_depth=.010
spline=outline.splines.new("POLY");spline.points.add(len(shape)-1);spline.use_cyclic_u=True
for p,(x,y) in zip(spline.points,shape):p.co=(x,y,.018,1)
trace=bpy.data.objects.new("M light outline",outline);bpy.context.collection.objects.link(trace)
trace.location=obj.location;trace.rotation_euler=obj.rotation_euler;trace.scale=obj.scale;trace.data.materials.append(glow)
for i in range(20):
    angle=math.tau*i/20;v=rot@Vector((1.940*math.cos(angle),1.940*math.sin(angle),-.32))
    bpy.ops.mesh.primitive_cube_add(size=1,location=Vector(center)+v)
    cube=bpy.context.object;cube.name="Aperture perimeter fin";cube.scale=(.051,.105,.27)
    cube.rotation_euler=(rot@Euler((0,0,angle)).to_matrix()).to_euler()
    cube.data.materials.append(edge if i%5==0 else dark)

def platform(name,r,depth,z,mat):
    bpy.ops.mesh.primitive_cylinder_add(vertices=128,radius=r,depth=depth,location=(0,0,z))
    o=bpy.context.object;o.name=name;o.data.materials.append(mat)
    bevel=o.modifiers.new("Machined edges","BEVEL");bevel.width=.045;bevel.segments=3
    o.modifiers.new("Weighted reflections","WEIGHTED_NORMAL")
    return o
platform("Dock lower body",2.46,.30,-1.80,titanium)
platform("Dock middle trim",2.39,.10,-1.61,dark)
platform("Dock upper plate",2.19,.13,-1.53,titanium)
for r,t,z,m in [(2.40,.017,-1.60,glow),(2.14,.017,-1.46,edge),(1.98,.016,-1.453,dim),(1.73,.019,-1.452,glow),(1.6,.01,-1.45,dim)]:
    ring("Dock instrument track",r,t,(0,0,z),0,0,0,m)
for i in range(36):
    theta=math.tau*i/36
    bpy.ops.mesh.primitive_cube_add(size=1,location=(2.058*math.cos(theta),2.058*math.sin(theta),-1.446))
    t=bpy.context.object;t.name="Dock etched calibration mark";t.scale=(.07,.009,.006);t.rotation_euler.z=theta;t.data.materials.append(edge)
def aim(o,p):
    o.rotation_euler=(Vector(p)-o.location).to_track_quat("-Z","Y").to_euler()
def lamp(name,location,power,color,size):
    data=bpy.data.lights.new(name,"AREA");data.energy=power;data.color=color;data.shape="DISK";data.size=size
    o=bpy.data.objects.new(name,data);o.location=location;bpy.context.collection.objects.link(o);aim(o,(0,0,0))
lamp("Cool white softbox",(-2.8,-4.4,4.0),800,(.69,.88,1),3.3)
lamp("Cold rim",(-3.2,1.3,1.5),740,(.12,.66,1.0),2.1)
lamp("White edge strip",(3.1,-2.1,2.4),720,(.50,.83,1),2.1)
lamp("Cyan bounce",(.55,-3.0,-2.7),280,(.16,.65,1),2.5)
lamp("Blue floor",(3.2,2.3,-1.7),500,(.17,.5,1),3.4)
bpy.ops.object.camera_add(location=(4.45,-8.3,3.3))
cam=bpy.context.object;aim(cam,(0,0,.03));cam.data.type="ORTHO";cam.data.ortho_scale=5.8;S.camera=cam
S.render.filepath="/tmp/monteir-forge/portal.png"
bpy.ops.render.render(write_still=True)
