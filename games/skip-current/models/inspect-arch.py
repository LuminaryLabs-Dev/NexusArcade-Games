import bpy,json
from pathlib import Path
P=Path(__file__).resolve().parent
def qty():
 a=[o for o in bpy.context.scene.objects if o.type=='MESH'];assert len(a)==7 and all(o.data.materials for o in a)
 return len(a)
bpy.ops.wm.open_mainfile(filepath=str(P/'skip-current-relay-arch.blend'));v=qty()
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(P/'skip-current-relay-arch.glb'));w=qty()
(P.parent/'review'/'native-arch.json').write_text(json.dumps(dict(blender=bpy.app.version_string,nativeMeshes=v,exportMeshes=w)))
