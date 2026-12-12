"""Render the original MONTEIR M with Blender: blender -b -t 4 --python scripts/render-monteir-monogram.py"""
import bpy
import math
from mathutils import Vector

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
S=bpy.context.scene
S.render.engine="CYCLES"
S.cycles.samples=72
S.cycles.use_denoising=False
S.render.resolution_x=540
S.render.resolution_y=540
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

gold=metal("Satin champagne",(.80,.514,.237),.24,.82)
edge=metal("Diamond polished chamfer",(1,.76,.39),.16,.85)
titanium=metal("Blue titanium",(.19,.28,.40),.26,.84)
dark=metal("Dark brass",(.33,.21,.10),.28,.8)
blue=metal("Blue sapphire alloy",(.09,.24,.41),.3,.77)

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
obj.rotation_euler=(math.radians(79),math.radians(-8),math.radians(-11))
obj.location=(0,-.28,.12)

def ring(name,radius,tube,loc,rx,ry,rz,mat):
    bpy.ops.mesh.primitive_torus_add(major_segments=120,minor_segments=10,major_radius=radius,minor_radius=tube,location=loc,rotation=tuple(math.radians(v) for v in (rx,ry,rz)))
    o=bpy.context.object;o.name=name;o.data.materials.append(mat)
    for p in o.data.polygons:p.use_smooth=True
ring("Primary champagne aperture",1.77,.029,(.02,.18,.04),65,-13,15,edge)
ring("Outer titanium ring",1.94,.014,(.02,.21,.04),65,-13,15,titanium)
ring("Sapphire ring",1.64,.018,(.02,.35,.04),65,-13,15,blue)
ring("Near orbital rim",1.83,.012,(.02,.24,.04),77,31,-12,dark)

def aim(o,p):
    o.rotation_euler=(Vector(p)-o.location).to_track_quat("-Z","Y").to_euler()
def lamp(name,location,power,color,size):
    data=bpy.data.lights.new(name,"AREA");data.energy=power;data.color=color;data.shape="DISK";data.size=size
    o=bpy.data.objects.new(name,data);o.location=location;bpy.context.collection.objects.link(o);aim(o,(0,0,0))
lamp("Champagne softbox",(-2.8,-4.4,4.0),990,(1.0,.82,.59),3.7)
lamp("Cold rim",(-3.2,1.3,1.5),780,(.32,.68,1.0),2.6)
lamp("White edge strip",(3.1,-2.1,2.4),950,(.81,.92,1),2.0)
lamp("Amber bounce",(.55,-3.0,-2.7),280,(1,.46,.20),2.5)
lamp("Blue floor",(3.2,2.3,-1.7),530,(.25,.5,1),3.4)
bpy.ops.object.camera_add(location=(3.15,-7.1,2.55))
cam=bpy.context.object;aim(cam,(0,0,.03));cam.data.type="ORTHO";cam.data.ortho_scale=4.52;S.camera=cam
S.render.filepath="/tmp/monteir-cinematic-m.png"
bpy.ops.render.render(write_still=True)
