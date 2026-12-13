"""Original MONTEIR Crystal studio instruments. Run: blender -b -t 4 --python scripts/render-crystal-tools.py"""
import bpy, math
from mathutils import Vector
from pathlib import Path
PI=math.pi
OUT=Path('/tmp/monteir-crystal')
OUT.mkdir(exist_ok=True,parents=True)
def material(key,rgb,metal=.8,rough=.24,emission=0):
    m=bpy.data.materials.get(key)
    if m: return m
    m=bpy.data.materials.new(key);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*rgb,1)
    p.inputs['Metallic'].default_value=metal
    p.inputs['Roughness'].default_value=rough
    if emission:
        p.inputs['Emission Color'].default_value=(*rgb,1);p.inputs['Emission Strength'].default_value=emission
    return m
def glass(name,rgb,rough=.14,transmit=.68):
    m=material(name,rgb,.10,rough,.04)
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['IOR'].default_value=1.46
    p.inputs['Transmission Weight'].default_value=transmit
    p.inputs['Coat Weight'].default_value=.31
    p.inputs['Coat Roughness'].default_value=.10
    return m
steel=glass('Violet frosted glass',(.32,.23,.65),.23,.42)
black=material('Shadow amethyst alloy',(.06,.046,.11),.72,.34)
rim=material('Champagne iridescent edge',(.52,.38,.50),.76,.18)
blue=glass('Violet optical crystal',(.29,.12,.62),.135,.66)
pink=glass('Rose champagne crystal',(.79,.33,.31),.16,.60)
cyan=material('Violet light guide',(.54,.18,.88),.25,.25,2.1)
pale=material('Apricot light',(.90,.47,.30),.35,.20,1.3)
darklight=material('Rose lavender image',(.26,.12,.48),.43,.23,.52)
def settle(name,mat,bevel=0,smooth=False):
    o=bpy.context.object;o.name=name;o.data.materials.append(mat)
    if smooth:
        for p in o.data.polygons:p.use_smooth=True
    if bevel:
        b=o.modifiers.new('Cut edges','BEVEL');b.width=bevel;b.segments=3
        o.modifiers.new('Surface normals','WEIGHTED_NORMAL')
    return o
def cube(name,loc,dimensions,mat=steel,bevel=.045,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc,rotation=rot)
    o=bpy.context.object;o.scale=dimensions
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    return settle(name,mat,bevel)
def cylinder(name,loc,radius,depth,mat=steel,axis='z',bevel=.025,scale=(1,1,1)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=72,radius=radius,depth=depth,location=loc,rotation=(PI/2,0,0) if axis=='y' else (0,0,0))
    o=bpy.context.object;o.scale=scale
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    return settle(name,mat,bevel,True)
def ring(name,loc,r,t,mat,axis='z'):
    bpy.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=t,major_segments=80,minor_segments=8,location=loc,rotation=(PI/2,0,0) if axis=='y' else (0,0,0))
    return settle(name,mat,0,True)
def line(name,coords,mat=cyan,width=.015):
    c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.bevel_depth=width;c.bevel_resolution=3
    s=c.splines.new('POLY');s.points.add(len(coords)-1)
    for p,v in zip(s.points,coords):p.co=(*v,1)
    o=bpy.data.objects.new(name,c);bpy.context.collection.objects.link(o);o.data.materials.append(mat)
    return o
def prism(name,xz,y,depth,mat):
    n=len(xz);v=[(x,y+j,z) for j in (0,-depth) for x,z in xz]
    f=[tuple(reversed(range(n))),tuple(range(n,n*2))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    m=bpy.data.meshes.new(name);m.from_pydata(v,[],f);m.update()
    o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o);o.data.materials.append(mat)
    return o
def badge(x,y,z):
    for i in range(3):cube('Tool marking',(x+i*.075,y,z),(.041,.016,.018),pale,.003)
def image():
    for x,y,z,d,m,t in [(-.28,.27,-.11,(1.98,.17,1.27),pink,-.14),(.32,.09,.08,(2.02,.16,1.26),steel,-.06),(-.01,-.16,.17,(2.19,.17,1.37),blue,.10)]:
        cube('Polished image pane',(x,y,z),d,m,.084,rot=(0,t,0))
    line('Front light border',[(-.92,-.252,-.48),(-.89,-.252,.62),(.96,-.252,.81)],pale,.014)
    prism('Glass skyline',[(-.96,-.45),(-.43,.23),(-.16,-.05),(.23,.36),(.88,-.43)],-.253,.017,darklight)
    line('Optical panorama',[(-.90,-.278,-.38),(-.43,-.278,.23),(-.16,-.278,-.05),(.23,-.278,.36),(.82,-.278,-.37)],pale,.015)
    cylinder('Small luminous lens',(.61,-.27,.53),.11,.02,pale,'y')
def video():
    cube('Crystal clapper base',(0,0,-.17),(2.20,.34,1.22),blue,.095)
    cube('Inner plate',(0,-.191,-.15),(1.98,.053,1.03),steel,.065)
    prism('Playback glyph',[(-.20,-.44),(-.20,.12),(.32,-.16)],-.233,.025,pale)
    cube('Fixed hinge crosspiece',(0,-.04,.47),(2.23,.35,.23),rim,.04)
    ang=-.34
    cube('Raised clapper arm',(0,0,.91),(2.20,.27,.25),blue,.046,rot=(0,ang,0))
    for i in range(6):
        x=-.94+i*.33;z=.91-math.sin(ang)*x
        cube('Reflective clapper stripe',(x,-.15,z),(.14,.08,.23),pink,.015,rot=(0,ang,0))
    cylinder('Clapper pivot',(-.95,-.186,.54),.105,.075,rim,'y')
    line('Inset light',[(.72,-.225,-.70),(-.68,-.225,-.70),(-.94,-.225,-.48)],cyan,.012)
def voice():
    cylinder('Mic platform',(0,0,-.8),.64,.15,black,bevel=.036)
    ring('Mic dock light',(0,0,-.722),.52,.013,cyan)
    cylinder('Desk stand',(0,0,-.57),.086,.40,rim)
    cube('Microphone capsule',(0,0,.25),(.78,.61,1.51),blue,.28)
    cube('Glass cutaway aurora',(0,-.33,.01),(.40,.10,.46),pink,.09)
    cube('Inner pop filter',(0,-.292,.45),(.58,.12,.87),black,.10)
    for j in range(7):
        for i in range(6):
            cylinder('Acoustic perforation',(-.20+i*.08,-.358,.18+j*.085),.014,.016,rim,'y',.004)
    line('Shock mount',[(-.49,0,.43),(-.49,0,-.14),(-.37,0,-.35),(0,0,-.44),(.37,0,-.35),(.49,0,-.14),(.49,0,.43)],rim,.029)
    cube('Capture light',(0,-.312,-.12),(.23,.021,.027),cyan,.009)
def music():
    cube('Turntable chassis',(0,0,-.49),(2.34,1.84,.24),black,.10)
    cube('Deck face',(0,0,-.35),(2.19,1.70,.10),steel,.07)
    cylinder('Vinyl platter',(-.17,0,-.23),.83,.14,black,bevel=.031)
    ring('Platter outer edge',(-.17,0,-.205),.81,.018,rim)
    ring('Platter cyan track',(-.17,0,-.158),.77,.014,cyan)
    for i in range(15):ring('Pressed vinyl grooves',(-.17,0,-.155),.40+i*.023,.004,steel if i%2 else rim)
    cylinder('Label',(-.17,0,-.15),.289,.032,blue)
    ring('Center emboss',(-.17,0,-.128),.18,.011,pale)
    cylinder('Spindle',(-.17,0,-.102),.048,.078,rim)
    cylinder('Tonearm pivot',(.78,.50,-.22),.15,.32,steel)
    line('Tonearm',[(.78,.5,-.05),(.83,.22,-.02),(.84,-.12,-.03),(.61,-.46,-.08)],rim,.034)
    cube('Cartridge',(.58,-.50,-.105),(.22,.15,.13),black,.032,rot=(0,0,-.27))
    line('Transport indicator',[(-1.03,-.94,-.44),(-.68,-.94,-.44)],pale,.012)
def tools():
    cube('Workshop case',(0,0,-.05),(2.24,1.36,1.24),blue,.11)
    cube('Champagne glass lid',(0,0,.49),(2.32,1.40,.26),pink,.085)
    cube('Base corner guard',(0,0,-.55),(2.27,1.37,.22),steel,.075)
    for x in (-.77,.77):
        cube('Latching rail',(x,-.70,.09),(.22,.14,.55),rim,.035)
        cube('Latch catch',(x,-.775,.20),(.14,.06,.15),black,.023)
    line('Carry handle',[(-.43,0,.63),(-.43,0,.89),(-.31,0,1.01),(.31,0,1.01),(.43,0,.89),(.43,0,.63)],rim,.049)
    cube('Grip',(0,0,1.01),(.49,.16,.13),black,.05)
    line('Side routing groove',[(1.06,-.70,.34),(.89,-.705,.16),(.47,-.705,.16)],cyan,.018)
    cube('Tool serial panel',(-.04,-.695,-.16),(.66,.043,.19),blue,.033)
    badge(-.18,-.719,-.16)
def services():
    for i in range(3):
        x,z=(-.18+i*.18),-.52+i*.43
        cube('Slot module '+str(i),(x,0,z),(2.05,1.00,.38),steel if i==2 else pink if i==1 else blue,.075)
        cube('Glass front '+str(i),(x,-.505,z),(1.85,.082,.255),blue,.047)
        for k in range(4):cube('Port '+str(k),(x-.66+k*.16,-.554,z),(.075,.029,.052),pale if k==0 else rim,.010)
        line('Service light',[(x+.38,-.557,z-.060),(x+.76,-.557,z-.060)],cyan,.014)
        for y in (.16,.32):cube('Top fins',(x+.60,y,z+.204),(.61,.052,.025),rim,.008)
    cube('Optical stack cap',(.18,.0,.56),(1.85,.87,.10),black,.052)
    ring('Mode inlay',(.18,0,.612),.23,.020,darklight)
    line('Mode crosshair',[(.08,0,.615),(.28,0,.615)],pale,.009)
def aim(o,p):
    o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
def lamp(name,loc,energy,color,size,target=(0,0,0)):
    d=bpy.data.lights.new(name,'AREA');d.energy=energy;d.color=color;d.shape='DISK';d.size=size
    o=bpy.data.objects.new(name,d);bpy.context.collection.objects.link(o);o.location=loc;aim(o,target)
def render(key,model):
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
    S=bpy.context.scene
    S.render.engine='CYCLES';S.cycles.samples=48;S.cycles.use_denoising=False
    S.render.resolution_x=396;S.render.resolution_y=320;S.render.resolution_percentage=100
    S.render.image_settings.file_format='PNG';S.render.image_settings.color_mode='RGBA';S.render.film_transparent=True
    S.world.use_nodes=True;w=S.world.node_tree.nodes['Background'];w.inputs['Color'].default_value=(.18,.115,.22,1);w.inputs['Strength'].default_value=.31
    S.view_settings.view_transform='AgX'
    model()
    lamp('Large daylight strip',(-3,-4,4),475,(.82,.73,1),2.6)
    lamp('Cyan edge',(3,-1,2.1),445,(1,.56,.27),1.6)
    lamp('Cold reverse light',(-2,3,2),500,(.44,.36,1),1.7)
    lamp('White panel reflection',(0,1,5.3),270,(1,.78,.62),2.1)
    bpy.ops.object.camera_add(location=(3.25,-5.7,3.35 if key!='music' else 5.25))
    o=bpy.context.object;aim(o,(0,0,0 if key!='music' else -.19));o.data.type='ORTHO';o.data.ortho_scale=3.38 if key not in ('voice','video') else 3.17
    S.camera=o;S.render.filepath=str(OUT/(key+'.png'));bpy.ops.render.render(write_still=True)
for k,f in [('image',image),('video',video),('voice',voice),('music',music),('tools',tools),('services',services)]:render(k,f)
