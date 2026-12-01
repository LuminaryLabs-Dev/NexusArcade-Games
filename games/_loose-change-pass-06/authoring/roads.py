import bpy,json,os,math
from mathutils import Vector
root=os.getcwd()
manifest=json.load(open('review/road-authoring.json'))
scene=bpy.context.scene
for col in list(bpy.data.collections):
    if 'Pass 06' in col.name:
        bpy.data.collections.remove(col)
def makecol(name,parent):
    col=bpy.data.collections.new(name)
    parent.children.link(col)
    return col
base=makecol('Pass 06 | Shared road field',scene.collection)
base['generator']='till-run/6.1'
base['fingerprint']=manifest['fingerprint']
base['seed']=manifest['seed']
sectors={i:makecol(f'Pass 06 | Sector {i}',base) for i in manifest['sectors']}
colors={'main':(.16,.21,.28),'low':(.28,.12,.17),'switch':(.23,.15,.26),'bank':(.1,.2,.33),'aircut':(.27,.23,.34),'connector':(.19,.25,.31)}
mats={}
def material(style,kind):
    key=(style,kind)
    if key not in mats:
        c=colors[style]
        if kind in ('rail','stripe'): c=(.24,.91,.78) if style=='main' else tuple(min(.9,x*2.2) for x in c)
        if kind=='shoulder': c=tuple(x*.66 for x in c)
        mat=bpy.data.materials.new('Route | '+' / '.join(key))
        mat.diffuse_color=(*c,1)
        mats[key]=mat
    return mats[key]
proof=[]
for n,m in enumerate(manifest['meshes']):
    z0=m['sector']*manifest['sectorLength']
    p=m['positions']
    xyz=list(zip(p[0::3],p[1::3],p[2::3]))
    mesh=bpy.data.meshes.new(f"{m['id']} | {m['kind']} | {n}")
    indices={}
    verts=[]
    faces=[]
    normals=[]
    nn=m['normals']
    for idx,(x,y,z) in enumerate(xyz):
        nx,ny,nz=nn[idx*3:idx*3+3] if nn else (0,1,0)
        k=(x,-z,y,nx,-nz,ny)
        if k not in indices:
            indices[k]=len(verts)
            verts.append(k[:3])
            normals.append(k[3:])
    for idx in range(0,len(xyz),3):
        ids=[]
        for j in range(idx,idx+3):
            x,y,z=xyz[j]
            nx,ny,nz=nn[j*3:j*3+3] if nn else (0,1,0)
            ids.append(indices[(x,-z,y,nx,-nz,ny)])
        a,b,c=map(lambda i:Vector(verts[i]),ids)
        if (b-a).cross(c-a).length>1e-9: faces.append(ids)
    mesh.from_pydata(verts,[],faces)
    mesh.update()
    if nn:
        for poly in mesh.polygons: poly.use_smooth=True
        mesh.normals_split_custom_set_from_vertices(normals)
    mesh.materials.append(material(m['style'],m['kind']))
    obj=bpy.data.objects.new(mesh.name,mesh)
    obj.location.y=z0
    obj['edge_id']=m['id']
    obj['section_kind']=m['kind']
    sectors[m['sector']].objects.link(obj)
    evaluated=obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
    ev=evaluated.to_mesh()
    worst=max(((Vector(v)-ev.vertices[i].co).length for i,v in enumerate(verts)),default=0.0)
    assert len(ev.polygons)==len(faces) and worst<1e-4
    proof.append([m['sector'],m['id'],m['kind'],len(ev.vertices),len(ev.polygons),worst])
    evaluated.to_mesh_clear()
# Leave the asset library intact and isolate the authored road districts in the view.
for ob in bpy.context.selected_objects: ob.select_set(False)
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            sp=area.spaces.active
            from mathutils import Euler
            sp.region_3d.view_distance=110
            sp.region_3d.view_location=Vector((0,60,24))
            sp.region_3d.view_rotation=Euler((math.radians(54),0,math.radians(-14))).to_quaternion()
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(root,'Loose Change Pass 06.blend'))
json.dump({'source':manifest['fingerprint'],'meshes':proof,'faces':sum(m[4] for m in proof)},open('review/blender-proof.json','w'))
