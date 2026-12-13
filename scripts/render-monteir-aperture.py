"""Render the original MONTEIR aperture with Blender: blender -b -t 4 --python scripts/render-monteir-aperture.py"""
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

gold=metal("Frosted silver M",(.40,.59,.65),.23,.71)
edge=metal("Silver chamfer",(.66,.88,.92),.15,.84)
titanium=metal("Gunmetal body",(.034,.079,.12),.32,.82)
dark=metal("Dark chrome",(.068,.161,.21),.24,.90)
glow=emission("Ice-blue slot",(.012,.62,1.0),5)
dim=emission("Cold surface lines",(.012,.36,.78),1.2)

# Draw the M in its own local XY plane. The extrusion becomes depth after a rigid rotation.
shape=[(-1.25,-.97),(-1.25,.98),(-.78,.98),(0,.03),(.78,.98),(1.25,.98),(1.25,-.97),(.77,-.97),(.77,.21),(0,-.69),(-.77,.21),(-.77,-.97)]
shape=list(reversed(shape))
n=len(shape)
vertices=[(x,y,z) for z in [-.20,.20] for x,y in shape]
faces=[tuple(reversed(range(n))),tuple(range(n,n*2))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
mesh=bpy.data.meshes.new("MONTEIR M original polygon")
mesh.from_pydata(vertices,[],faces)
mesh.update()
obj=bpy.data.objects.new("MONTEIR M",mesh)
bpy.context.collection.objects.link(obj)
for mat in [gold,dark,edge]:obj.data.materials.append(mat)
for p in obj.data.polygons:p.material_index=0 if p.index<2 else 1
chamfer=obj.modifiers.new("Machined bevel","BEVEL")
chamfer.width=.060;chamfer.segments=3;chamfer.material=2
obj.modifiers.new("Weighted reflections","WEIGHTED_NORMAL")
obj.rotation_euler=(math.radians(86),math.radians(-5),math.radians(-9))
obj.location=(0,-.20,.28)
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

axis=(86,-7,14);center=(0,.06,.36)
lathe("Machined aperture",
      [(1.37,-.31),(1.54,-.42),(1.76,-.42),(1.88,-.35),(1.91,-.29),(1.91,.26),(1.86,.34),(1.74,.39),(1.63,.37),(1.57,.28),(1.45,.20),(1.38,.05)],
      center,axis,[1,0,2,1,0,1,2,1,2,1,2,1])
from mathutils import Euler
rot=Euler(tuple(math.radians(v) for v in axis),"XYZ").to_matrix()
def rim(name,radius,tube,z,mat):
    offset=rot@Vector((0,0,z))
    ring(name,radius,tube,Vector(center)+offset,*axis,mat)
rim("Front cyan engraving",1.728,.026,.394,glow)
rim("Outer slot",1.905,.025,.236,glow)
rim("Inner glow ring",1.53,.014,.295,dim)
rim("Aft metallic edge",1.88,.036,-.32,edge)
for i in range(20):
    angle=math.tau*i/20;v=rot@Vector((1.89*math.cos(angle),1.89*math.sin(angle),.275))
    bpy.ops.mesh.primitive_cube_add(size=1,location=Vector(center)+v)
    cube=bpy.context.object;cube.name="Aperture perimeter fin";cube.scale=(.077,.046,.18)
    cube.rotation_euler=(rot@Euler((0,0,angle)).to_matrix()).to_euler()
    cube.data.materials.append(edge if i%5==0 else dark)

def platform(name,r,depth,z,mat):
    bpy.ops.mesh.primitive_cylinder_add(vertices=128,radius=r,depth=depth,location=(0,0,z))
    o=bpy.context.object;o.name=name;o.data.materials.append(mat)
    bevel=o.modifiers.new("Machined edges","BEVEL");bevel.width=.045;bevel.segments=3
    o.modifiers.new("Weighted reflections","WEIGHTED_NORMAL")
    return o
platform("Dock lower body",2.4,.22,-1.74,titanium)
platform("Dock middle trim",2.33,.08,-1.61,dark)
platform("Dock upper plate",2.19,.13,-1.53,titanium)
for r,t,z,m in [(2.33,.024,-1.60,glow),(2.14,.017,-1.46,edge),(1.98,.016,-1.453,dim),(1.73,.019,-1.452,glow),(1.6,.01,-1.45,dim)]:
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
lamp("Cool white softbox",(-2.8,-4.4,4.0),1150,(.72,.91,1),3.7)
lamp("Cold rim",(-3.2,1.3,1.5),900,(.19,.72,1.0),2.6)
lamp("White edge strip",(3.1,-2.1,2.4),1150,(.80,.94,1),2.0)
lamp("Cyan bounce",(.55,-3.0,-2.7),280,(.16,.65,1),2.5)
lamp("Blue floor",(3.2,2.3,-1.7),500,(.17,.5,1),3.4)
bpy.ops.object.camera_add(location=(3.85,-8.1,3.8))
cam=bpy.context.object;aim(cam,(0,0,.03));cam.data.type="ORTHO";cam.data.ortho_scale=5.75;S.camera=cam
S.render.filepath="/tmp/monteir-aperture.png"
bpy.ops.render.render(write_still=True)
