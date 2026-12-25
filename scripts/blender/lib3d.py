"""Biblioteca procedural para los ambientes 3D del Observatorio (Blender 5.x, sin interfaz).

Cada grupo acumula geometría con materiales por nombre (src/data/materials3d.json). La web
arma los materiales; de Blender solo salen geometría, UV y mapas de luz horneados con Cycles.
"""
import bpy, bmesh, json, math, os, random
import numpy as np
from mathutils import Matrix, Vector, Euler

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
MATS = json.load(open(os.path.join(ROOT, 'src/data/materials3d.json'), encoding='utf8'))
V = Vector


def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c]


def smooth_path(p, n=5):
    """Catmull-Rom sobre tuplas (posición + radios)."""
    p = [np.array(q, float) for q in p]
    if len(p) < 3 or n < 2:
        return p
    out = []
    for i in range(len(p) - 1):
        a, b, c, d = p[max(i - 1, 0)], p[i], p[i + 1], p[min(i + 2, len(p) - 1)]
        for k in range(n):
            t = k / n
            out.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out + [p[-1]]


class Group:
    """Un objeto exportable: estático, pared o elemento sujeto a una regla de controles."""

    def __init__(self, name, rule=None, wall=None, room=False):
        self.name, self.rule, self.wall, self.room = name, rule, wall, room
        self.v, self.f, self.m, self.uv, self.sm = [], [], [], [], []
        self.M = Matrix.Identity(4)
        self.stack = []

    # --- transformaciones ---
    def at(self, x=0, y=0, z=0, rz=0, rx=0, ry=0, s=1):
        g = self

        class Ctx:
            def __enter__(self):
                g.stack.append(g.M.copy())
                g.M = g.M @ Matrix.Translation((x, y, z)) @ Euler((math.radians(rx), math.radians(ry), math.radians(rz))).to_matrix().to_4x4() @ Matrix.Scale(s, 4)
                return g

            def __exit__(self, *a):
                g.M = g.stack.pop()
        return Ctx()

    def add(self, verts, faces, mat, uvs=None, smooth=False):
        assert mat in MATS, mat
        o = len(self.v)
        vs = [V(p) for p in verts]
        if uvs is None:
            lo = [min(p[i] for p in vs) for i in range(3)]
            hi = [max(p[i] for p in vs) for i in range(3)]
            ext = [hi[i] - lo[i] for i in range(3)]
            uvs = []
            for f in faces:
                a, b, c = vs[f[0]], vs[f[1]], vs[f[2]]
                n = (b - a).cross(c - a)
                k = max(range(3), key=lambda i: abs(n[i]))
                ax = [i for i in range(3) if i != k]
                ax.sort(key=lambda i: -ext[i])
                uvs.append([(vs[i][ax[0]], vs[i][ax[1]]) for i in f])
        self.v += [tuple(self.M @ p) for p in vs]
        self.f += [tuple(i + o for i in f) for f in faces]
        self.m += [mat] * len(faces)
        self.sm += [smooth] * len(faces)
        self.uv += uvs

    # --- primitivas ---
    def box(self, x, y, z, w, d, h, mat, b=.006, rz=0):
        """Caja con aristas biseladas; (x, y, z) es la esquina mínima."""
        if rz:
            with self.at(x + w / 2, y + d / 2, z, rz=rz):
                return self.box(-w / 2, -d / 2, 0, w, d, h, mat, b)
        b = min(b, w * .3, d * .3, h * .3)
        if b < .002:
            p = [(x, y, z), (x + w, y, z), (x + w, y + d, z), (x, y + d, z), (x, y, z + h), (x + w, y, z + h), (x + w, y + d, z + h), (x, y + d, z + h)]
            return self.add(p, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], mat)
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1)
        bmesh.ops.scale(bm, vec=(w, d, h), verts=bm.verts)
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=b, segments=1, affect='EDGES', profile=.5)
        bmesh.ops.translate(bm, vec=(x + w / 2, y + d / 2, z + h / 2), verts=bm.verts)
        self._bm(bm, mat)

    def _bm(self, bm, mat, smooth=False):
        bm.verts.ensure_lookup_table()
        bm.verts.index_update()
        self.add([v.co.copy() for v in bm.verts], [tuple(v.index for v in f.verts) for f in bm.faces], mat, smooth=smooth)
        bm.free()

    def cyl(self, a, b, r, mat, r2=None, n=20, cap=True, bev=.0):
        """Cilindro o cono de a hasta b."""
        r2 = r if r2 is None else r2
        a, b = V(a), V(b)
        L = (b - a).length
        ring = [(0, r), (L, r2)]
        if bev:
            ring = [(0, r - bev), (bev, r), (L - bev, r2), (L, r2 - bev)]
        self.lathe(a, b - a, ring, mat, n, cap)

    def lathe(self, o, axis, prof, mat, n=24, cap=True):
        """Sólido de revolución: prof = [(altura, radio)]."""
        axis = V(axis).normalized()
        q = V((0, 0, 1)).rotation_difference(axis)
        o = V(o)
        vs, fs, uv = [], [], []
        for h, r in prof:
            for i in range(n):
                t = 2 * math.pi * i / n
                vs.append(o + q @ V((r * math.cos(t), r * math.sin(t), h)))
        R = max(p[1] for p in prof)
        for j in range(len(prof) - 1):
            for i in range(n):
                k = (i + 1) % n
                fs.append((j * n + i, j * n + k, (j + 1) * n + k, (j + 1) * n + i))
                u0, u1 = 2 * math.pi * R * i / n, 2 * math.pi * R * (i + 1) / n
                uv.append([(u0, prof[j][0]), (u1, prof[j][0]), (u1, prof[j + 1][0]), (u0, prof[j + 1][0])])
        self.add(vs, fs, mat, uv, True)
        if cap:
            m = (len(prof) - 1) * n
            for ids, r in ((tuple(range(n - 1, -1, -1)), prof[0][1]), (tuple(m + i for i in range(n)), prof[-1][1])):
                if r > .0005:
                    pts = [vs[i] for i in ids]
                    self.add(pts, [tuple(range(n))], mat, [[(r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n)) for i in range(n)]])

    def tube(self, path, r, mat, n=8, k=5, closed=False):
        """Cable o tubería a lo largo de una trayectoria suavizada."""
        self.loft([(*p, r, r) for p in path], mat, n=n, k=k)

    def loft(self, pts, mat, n=14, k=4, side=(1, 0, 0), cap=True):
        """Secciones elípticas (x, y, z, r_lateral, r_frontal) unidas con suavidad."""
        P = smooth_path(pts, k)
        C = [V(p[:3]) for p in P]
        vs, fs, uv = [], [], []
        s = V(side)
        for i, c in enumerate(C):
            t = (C[min(i + 1, len(C) - 1)] - C[max(i - 1, 0)])
            t = t.normalized() if t.length > 1e-6 else V((0, 0, 1))
            s2 = s - t * s.dot(t)
            if s2.length < .05:
                s2 = V((0, 1, 0)) - t * t.y
            s = s2.normalized()
            f = t.cross(s)
            for j in range(n):
                a = 2 * math.pi * j / n
                vs.append(c + s * (max(P[i][3], .0005) * math.cos(a)) + f * (max(P[i][4], .0005) * math.sin(a)))
        L = 0
        for i in range(len(C) - 1):
            L2 = L + (C[i + 1] - C[i]).length
            for j in range(n):
                q = (j + 1) % n
                fs.append((i * n + j, i * n + q, (i + 1) * n + q, (i + 1) * n + j))
                uv.append([(j / n * .4, L), ((j + 1) / n * .4, L), ((j + 1) / n * .4, L2), (j / n * .4, L2)])
            L = L2
        if cap:
            m = (len(C) - 1) * n
            fs += [tuple(range(n - 1, -1, -1)), tuple(m + i for i in range(n))]
            uv += [[(0, 0)] * n] * 2
        self.add(vs, fs, mat, uv, True)

    def ball(self, c, r, mat, n=16, sc=(1, 1, 1), half=False):
        rows = n // 2
        prof = []
        for i in range(rows + 1):
            a = (-math.pi / 2 if not half else 0) + (math.pi if not half else math.pi / 2) * i / rows
            prof.append((r * math.sin(a), max(r * math.cos(a), .0004)))
        with self.at(*c):
            M = self.M.copy()
            self.M = self.M @ Matrix.Diagonal((*sc, 1))
            self.lathe((0, 0, 0), (0, 0, 1), prof, mat, n, half)
            self.M = M

    def quad(self, c, w, h, mat, n='-y', roll=0):
        """Rectángulo con UV 0-1 (calcomanías). n = hacia dónde mira."""
        ang = {'-y': 0, '+x': 90, '+y': 180, '-x': 270}
        p = [(-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2)]
        rx = -90 if n == '+z' else 0
        with self.at(*c, rz=ang.get(n, 0) + (roll if n == '+z' else 0)):
            with self.at(rx=rx):
                self.add(p, [(0, 1, 2, 3)], mat, [[(0, 0), (1, 0), (1, 1), (0, 1)]])

    def poly(self, pts, z, mat):
        """Polígono plano horizontal (charcos, franjas)."""
        self.add([(x, y, z) for x, y in pts], [tuple(range(len(pts)))], mat)

    def prism(self, pts, y0, y1, mat, axis='y'):
        """Perfil 2D extruido. pts en (x, z) para eje y, (y, z) para eje x, (x, y) para eje z."""
        n = len(pts)
        mk = {'y': lambda p, t: (p[0], t, p[1]), 'x': lambda p, t: (t, p[0], p[1]), 'z': lambda p, t: (p[0], p[1], t)}[axis]
        vs = [mk(p, y0) for p in pts] + [mk(p, y1) for p in pts]
        fs = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [((i + 1) % n, i, n + i, n + (i + 1) % n) for i in range(n)]
        bm = bmesh.new()
        bv = [bm.verts.new(p) for p in vs]
        for f in fs:
            bm.faces.new([bv[i] for i in f])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        self._bm(bm, mat)

    def shadow(self, x, y, w, d, z=.004):
        self.quad((x, y, z), w, d, 'sombra', '+z')

    def build(self):
        if not self.f:
            return None
        me = bpy.data.meshes.new(self.name)
        me.from_pydata(self.v, [], self.f)
        names = sorted(set(self.m))
        for n in names:
            me.materials.append(material(n))
        idx = {n: i for i, n in enumerate(names)}
        me.polygons.foreach_set('material_index', [idx[n] for n in self.m])
        me.polygons.foreach_set('use_smooth', self.sm)
        lay = me.uv_layers.new(name='UVMap')
        lay.data.foreach_set('uv', [c for f in self.uv for p in f for c in p])
        me.validate()
        me.update()
        ob = bpy.data.objects.new(self.name, me)
        bpy.context.scene.collection.objects.link(ob)
        if self.rule:
            ob['rule'] = self.rule
        if self.wall:
            ob['wall'] = self.wall
        ob['atlas'] = 'room' if self.room else 'props'
        return ob


def material(name):
    m = bpy.data.materials.get(name)
    if m:
        return m
    d = MATS[name]
    m = bpy.data.materials.new(name)
    try:
        m.use_nodes = True
    except Exception:
        pass
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    col = [min(.82, c) for c in lin(d['c'])]
    b.inputs['Base Color'].default_value = (*col, 1)
    b.inputs['Roughness'].default_value = 1
    if d.get('e'):
        b.inputs['Emission Color'].default_value = (*col, 1)
        b.inputs['Emission Strength'].default_value = d['e']
    if d.get('o') is not None or d.get('x') == 'sombra':
        b.inputs['Alpha'].default_value = 0 if d.get('x') == 'sombra' else d['o'] * .5
    return m


class Scene3D:
    def __init__(self, sid, W, D, H):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        self.id, self.W, self.D, self.H = sid, W, D, H
        self.groups, self.signs, self.anchors = [], [], []
        self.st = self.g('ESTATICO')
        self.floor = self.g('PISO', room=True)
        self.walls = {k: self.g('PARED_' + k, wall=k, room=True) for k in 'NSEW'}
        self.wp = {k: self.g('MURO_' + k, wall=k) for k in 'NSEW'}

    def g(self, name, rule=None, wall=None, room=False):
        g = Group(name, rule, wall, room)
        self.groups.append(g)
        return g

    def dyn(self, rule, wall=None):
        return self.g(f'DIN_{len(self.groups):02d}', rule, wall)

    def sign(self, sid, c, size, n='-y', rule=None, wall=None, roll=0, h=None):
        """Panel de señal: la web dibuja la señal real del catálogo sobre este plano."""
        g = Group(f'SENAL_{len(self.signs):02d}', rule, wall)
        g.quad(c, size, h or size * 1.25, 'senal', n, roll)
        self.signs.append((g, sid))

    def hz(self, hid, c, cam=None):
        self.anchors.append((hid, c, cam))

    def room(self, floor_mat, wall_mat, holes=None, dado=None, t=.14, grid=None):
        W, D, H = self.W, self.D, self.H
        f = self.floor
        f.box(-t, -t, -.18, W + 2 * t, D + 2 * t, .175, 'losa', .01)
        f.add([(0, 0, 0), (W, 0, 0), (W, D, 0), (0, D, 0)], [(0, 1, 2, 3)], floor_mat)
        holes = holes or {}
        for k, g in self.walls.items():
            L = W if k in 'NS' else D
            cuts = holes.get(k, [])
            xs = sorted({0, L, *[c for h in cuts for c in h[:2]]})
            for a, b in zip(xs, xs[1:]):
                op = [h for h in cuts if h[0] <= a and h[1] >= b]
                zs = [(0, H)] if not op else [(0, op[0][2]), (op[0][3], H)]
                for z0, z1 in zs:
                    if z1 - z0 < .01:
                        continue
                    segs = [(z0, z1, wall_mat)]
                    if dado and z0 < dado[0] < z1:
                        segs = [(z0, dado[0], dado[1]), (dado[0], z1, wall_mat)]
                    elif dado and z1 <= dado[0]:
                        segs = [(z0, z1, dado[1])]
                    for q0, q1, m in segs:
                        self._wbox(g, k, a, b, q0, q1, m, t)
            for a, b in zip(xs, xs[1:]):
                if not [h for h in cuts if h[0] <= a and h[1] >= b and h[2] < .05]:
                    self._wbox(self.wp[k], k, a, b, 0, .09, 'zocalo', -.012)

    def _wbox(self, g, k, a, b, z0, z1, m, t):
        W, D = self.W, self.D
        o, e = (0, t) if t > 0 else (t, -t)
        x, y, w, d = {'N': (a, D + o, b - a, e), 'S': (a, -t if t > 0 else 0, b - a, e), 'W': (-t if t > 0 else 0, a, e, b - a), 'E': (W + o, a, e, b - a)}[k]
        g.box(x, y, z0, w, d, z1 - z0, m, 0)

    # --- iluminación ---
    def area(self, c, w, h, power, rot=(0, 0, 0), color=(1, .96, .9)):
        l = bpy.data.lights.new('luz', 'AREA')
        l.shape, l.size, l.size_y, l.energy, l.color = 'RECTANGLE', w, h, power, color
        o = bpy.data.objects.new('luz', l)
        o.location, o.rotation_euler = c, [math.radians(a) for a in rot]
        bpy.context.scene.collection.objects.link(o)

    def sun(self, rot, power, angle=3, color=(1, .93, .82)):
        l = bpy.data.lights.new('sol', 'SUN')
        l.energy, l.angle, l.color = power, math.radians(angle), color
        o = bpy.data.objects.new('sol', l)
        o.rotation_euler = [math.radians(a) for a in rot]
        bpy.context.scene.collection.objects.link(o)

    # --- horneado y exportación ---
    def finish(self, out, res=2048, spp=160, world=.16):
        sc = bpy.context.scene
        w = bpy.data.worlds.new('w')
        sc.world = w
        try:
            w.use_nodes = True
        except Exception:
            pass
        bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND')
        bg.inputs[0].default_value = (.86, .92, 1, 1)
        bg.inputs[1].default_value = world
        obs = [o for o in (g.build() for g in self.groups) if o]
        tris = sum(len(p.vertices) - 2 for o in obs for p in o.data.polygons)
        print('OBJ', len(obs), 'TRIS', tris, flush=True)
        sc.render.engine = 'CYCLES'
        p = bpy.context.preferences.addons['cycles'].preferences
        p.compute_device_type = 'OPTIX'
        p.get_devices()
        for d in p.devices:
            d.use = d.type == 'OPTIX'
        sc.cycles.device = 'GPU'
        sc.cycles.samples = spp
        sc.cycles.use_adaptive_sampling = False
        sc.cycles.max_bounces = 5
        sc.cycles.diffuse_bounces = 4
        sc.cycles.sample_clamp_indirect = 3
        # UV del mapa de luz: un atlas para piso y paredes, otro para el mobiliario
        meta = {}
        for atlas in ('room', 'props'):
            sel = [o for o in obs if o['atlas'] == atlas]
            bpy.ops.object.select_all(action='DESELECT')
            for o in sel:
                o.data.uv_layers.new(name='LM')
                o.data.uv_layers.active = o.data.uv_layers['LM']
                o.select_set(True)
            bpy.context.view_layer.objects.active = sel[0]
            bpy.ops.object.mode_set(mode='EDIT')
            bpy.ops.mesh.select_all(action='SELECT')
            bpy.ops.uv.smart_project(angle_limit=math.radians(72), island_margin=.0012 if atlas == 'props' else .002, area_weight=0, correct_aspect=True, scale_to_bounds=False)
            bpy.ops.object.mode_set(mode='OBJECT')
            img = bpy.data.images.new('LM_' + atlas, res, res, alpha=False, float_buffer=True)
            for o in sel:
                for m in o.data.materials:
                    nt = m.node_tree
                    n = nt.nodes.get('LMN') or nt.nodes.new('ShaderNodeTexImage')
                    n.name = 'LMN'

            def bake(objs, visible):
                if not objs:
                    return
                for o in obs:
                    o.hide_render = o not in visible
                for o in objs:
                    for m in o.data.materials:
                        n = m.node_tree.nodes['LMN']
                        n.image = img
                        m.node_tree.nodes.active = n
                bpy.ops.object.select_all(action='DESELECT')
                for o in objs:
                    o.select_set(True)
                bpy.context.view_layer.objects.active = objs[0]
                bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=3, use_clear=False)

            stat = [o for o in obs if 'rule' not in o]
            bake([o for o in sel if 'rule' not in o], stat)
            left = [o for o in sel if 'rule' in o]
            for on in (False, True):
                grp = [o for o in left if ok(o['rule'], on)]
                bake(grp, stat + [o for o in obs if 'rule' in o and ok(o['rule'], on)])
                left = [o for o in left if o not in grp]
            bake(left, stat + left)
            a = np.empty(res * res * 4, np.float32)
            img.pixels.foreach_get(a)
            np.save(f'{out}/{self.id}_{atlas}.npy', a.reshape(res, res, 4)[::-1, :, :3].astype(np.float16))
            print('HORNEADO', atlas, flush=True)
        for g, sid in self.signs:
            o = g.build()
            o['sign'] = sid
            obs.append(o)
        for hid, c, cam in self.anchors:
            e = bpy.data.objects.new('HZ_' + hid, None)
            e.location = c
            e['hz'] = hid
            if cam:
                e['cam'] = list(map(float, cam))
            sc.collection.objects.link(e)
            obs.append(e)
        bpy.ops.object.select_all(action='DESELECT')
        for o in obs:
            o.hide_render = False
            o.select_set(True)
        bpy.ops.export_scene.gltf(filepath=f'{out}/{self.id}.glb', export_format='GLB', use_selection=True, export_extras=True, export_yup=True, export_image_format='NONE', export_animations=False, export_lights=False, export_cameras=False)
        print('LISTO', self.id, flush=True)


def ok(rule, on):
    """Regla: alternativas con «|», condiciones con espacios (+control aplicado, -control no aplicado)."""
    return any(all((t[0] == '+') == on for t in alt.split()) for alt in rule.split('|'))
