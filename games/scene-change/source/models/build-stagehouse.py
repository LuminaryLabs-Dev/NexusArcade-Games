import bpy, math
from pathlib import Path
p=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.unit_settings.system='METRIC'
def mat(name,color,metal,rough):
 m=bpy.data.materials.new(name);m.use_nodes=True;m.diffuse_color=(*color,1)
 bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*color,1);bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough
 return m
iron=mat('Green black cast iron',(.08,.11,.09),.55,.73)
rim=mat('Boot polished iron',(.34,.28,.17),.63,.44)
brass=mat('Tarnished pale bronze',(.56,.43,.22),.48,.48)
wet=mat('Pooled low sheen',(.10,.32,.30),.26,.19)
def prism(name,pts,z0,z1,m,bev=.002):
 v=[(x,-z,y) for y in (z0,z1) for (x,z) in pts]
 n=len(pts);f=[tuple(range(n)),tuple(reversed(range(n,n*2)))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)]
 me=bpy.data.meshes.new(name);me.from_pydata(v,[],f);me.update()
 o=bpy.data.objects.new(name,me);sc.collection.objects.link(o);me.materials.append(m)
 bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
 bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT')
 if bev:
  b=o.modifiers.new('Cast edge','BEVEL');b.width=bev;b.segments=3;o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
 return o
def pad(n,x,z,w,d,y,h,m,ch=.006):
 a=w/2;b=d/2;ch=min(ch,a*.9,b*.9)
 return prism(n,[(x+u,z+v) for u,v in [(-a+ch,-b),(a-ch,-b),(a,-b+ch),(a,b-ch),(a-ch,b),(-a+ch,b),(-a,b-ch),(-a,-b+ch)]],y,y+h,m)

red=mat('Oxblood scenic paint',(.39,.065,.041),.06,.76)
oak=mat('Dark stained theatre timber',(.18,.105,.057),.05,.75)
brass=mat('Aged copper fly rig',(.44,.263,.097),.51,.49)
paper=mat('Pale stage cue stencils',(.76,.64,.38),0,.82)
black=mat('Black painted catwalk trim',(.069,.077,.083),.17,.78)
# Transform scene coordinates explicitly: Blender X and Z are stage X and height.
flat=prism('Scenic flat blank',[(-1.01,-.14),(.95,-.14),(1.01,-.07),(1.01,.085),(.93,.14),(-.94,.14),(-1.01,.061),(-1.01,-.074)],-.58,.58,red,.023)
ivory=mat('Cream-painted clearance index',(.94,.89,.74),0,.65)
# Static pointer tips mark 1.00 m; the flat's actual lower silhouette is the moving half of the cue.
for i,z in enumerate((.95,-1.48)):
 for j,x in enumerate((-1.15,1.15)):
  pad(f'Fly frame post {i}-{j}',x,z,.14,.23,.0,2.91,oak,.015)
  direction=-1 if x>0 else 1
  xcue=x+direction*.134
  plate=pad(f'Clearance dark backer {i}-{j}',xcue,z+.235,.314,.076,.860,.280,black,.014)
  # Bent solid arrow pointing into the opening. Its tip is at the clearance height.
  pts=[(xcue+direction*u,y) for u,y in [(-.132,.954),(.006,.954),(.006,.910),(.132,1.000),(.006,1.090),(.006,1.046),(-.132,1.046)]]
  arrow=prism(f'Clearance ivory notch {i}-{j}',pts,z+.270,z+.286,ivory,.002)
  pad(f'Copper post shoe {i}-{j}',x,z,.22,.31,.014,.12,brass,.011)
 pad(f'Rig arch beam {i}',0,z,2.58,.28,2.84,.19,oak,.028)
 pad(f'High black rig slot {i}',0,z-.025,1.89,.18,2.83,.066,black,.012)
for x in [-.55,.55]:pad(f'Callboard post {x:+.2f}',x,-4.46,.14,.25,.012,.88,oak,.016)
pad('Callboard fascia',0,-4.48,1.32,.124,.67,.25,brass,.022)
pad('Callboard face',0,-4.39,1.18,.086,.70,.155,paper,.019)
assert sum(o.type=='MESH' for o in bpy.data.objects)==25
bpy.ops.wm.save_as_mainfile(filepath=str(p/'stagehouse.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(p/'stagehouse.glb'),export_format='GLB',export_yup=True,export_apply=True,export_cameras=False,export_lights=False,export_normals=False,export_texcoords=False)
