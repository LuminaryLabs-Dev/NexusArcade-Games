import bpy
from pathlib import Path
P=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
M=bpy.data.materials.new("Wet enamel");M.diffuse_color=(.20,.62,.49,1);M.use_nodes=True;M.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].default_value=M.diffuse_color
B=bpy.data.materials.new("Ceramic beacon");B.diffuse_color=(.82,.59,.24,1);B.use_nodes=True;B.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].default_value=B.diffuse_color
def part(name,x,y,z,w,h,d,m):
 bpy.ops.mesh.primitive_cube_add(size=1,location=(x,-z,y));o=bpy.context.object;o.name=name;o.dimensions=(w,d,h)
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 m0=o.modifiers.new("Hammered edge","BEVEL");m0.width=.024;m0.segments=3
 o.data.materials.append(m)
for x in (-1.22,1.22):
 part("Storm mast",x,.58,-5.55,.18,1.16,.18,M)
 part("Insulator shoulder",x,1.15,-5.55,.26,.17,.27,B)
 part("Bolt base",x,.061,-5.55,.37,.122,.35,M)
part("Signal bridge",0,1.268,-5.55,2.6,.18,.19,M)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(P/"skip-current-relay-arch.blend"),compress=True)
bpy.ops.export_scene.gltf(filepath=str(P/"skip-current-relay-arch.glb"),export_format="GLB",export_yup=True,export_apply=True,export_cameras=False,export_lights=False)
