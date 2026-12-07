import bpy
from pathlib import Path
bpy.ops.wm.read_factory_settings(use_empty=True)
root=Path(__file__).resolve().parent
sc=bpy.context.scene;sc.unit_settings.system='METRIC'
def material(name,col):
 m=bpy.data.materials.new(name);m.diffuse_color=(*col,1);m.use_nodes=True;m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(*col,1);return m
iron=material('Enamel shaft iron',(.09,.17,.19))
brass=material('Pale enamel witness',(.79,.68,.36))
def prism(name,x,z,xw,zw,y,h,ch,mat):
 a=xw/2;b=zw/2;pts=[(-a+ch,-b),(a-ch,-b),(a,-b+ch),(a,b-ch),(a-ch,b),(-a+ch,b),(-a,b-ch),(-a,-b+ch)]
 verts=[(x+u,-z-v,yy) for yy in [y,y+h] for u,v in pts];n=len(pts)
 f=[tuple(range(n)),tuple(reversed(range(n,2*n)))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)]
 m=bpy.data.meshes.new(name);m.from_pydata(verts,[],f);m.update()
 o=bpy.data.objects.new(name,m);sc.collection.objects.link(o);m.materials.append(mat)
 bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
 bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT')
for i,(x,y,z) in enumerate([(-1.85,0,1.79),(1.64,1.28,-1.55)]):
 for j,side in enumerate([-1,1]):
  px=x+side*1.01
  prism(f'Dock level face {i+1}-{j+1}',px,z,.19,.40,y+.09,1.18,.027,iron)
  for g,d in enumerate([.21,.94]):
   prism(f'Level inlay {i+1}-{j+1}-{g+1}',px,z+.005,.22,.44,y+d,.075,.023,brass)
assert len(bpy.data.objects)==12
bpy.ops.wm.save_as_mainfile(filepath=str(root/'shaft-frontage.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(root/'shaft-frontage.glb'),export_format='GLB',export_yup=True,export_apply=True,export_cameras=False,export_lights=False,export_normals=False,export_texcoords=False)
