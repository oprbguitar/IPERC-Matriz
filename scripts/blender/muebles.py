"""Mobiliario, equipos y personas. Todo se construye en el origen; ubíquelo con g.at(x, y, z, rz)."""
import math, random
from lib3d import V

R = random.Random(11)


# ------------------------------------------------------------------ personas
def persona(g, pose='pie', piel='piel', arriba='camisa', abajo='jean', casco=None, chaleco=False, guantes=None, lentes=False, orejeras=False, careta=None, mascarilla=False, pelo=True, mujer=False, calzado='negro', mandil=None):
    """Figura humana proporcionada (1.70 m). Mira hacia +y."""
    J = dict(P=(0, 0, .93), C=(0, .01, 1.27), N=(0, .0, 1.47), H=(0, .025, 1.60),
             hl=(-.085, 0, .90), hr=(.085, 0, .90), kl=(-.095, .02, .49), kr=(.095, .02, .49), al=(-.10, 0, .09), ar=(.10, 0, .09),
             sl=(-.185, 0, 1.405), sr=(.185, 0, 1.405), el=(-.245, -.03, 1.13), er=(.245, -.03, 1.13), wl=(-.245, .06, .89), wr=(.245, .06, .89))
    if pose == 'camina':
        J.update(kl=(-.09, .17, .52), al=(-.09, .26, .11), kr=(.09, -.03, .48), ar=(.09, -.30, .15), el=(-.24, -.14, 1.15), wl=(-.23, -.12, .92), er=(.24, .08, 1.14), wr=(.21, .27, .99))
    elif pose == 'sentado':
        J.update(P=(0, 0, .56), C=(0, .0, .90), N=(0, .02, 1.10), H=(0, .05, 1.23), hl=(-.095, .03, .53), hr=(.095, .03, .53), kl=(-.11, .45, .52), kr=(.11, .45, .52), al=(-.11, .43, .09), ar=(.11, .43, .09),
                 sl=(-.185, .0, 1.035), sr=(.185, .0, 1.035), el=(-.24, .08, .80), er=(.24, .08, .80), wl=(-.14, .33, .80), wr=(.14, .33, .80))
    elif pose == 'encorvado':
        J.update(P=(0, 0, .50), C=(0, .13, .80), N=(0, .28, .96), H=(0, .39, 1.05), hl=(-.095, .03, .47), hr=(.095, .03, .47), kl=(-.13, .43, .50), kr=(.13, .43, .50), al=(-.12, .30, .09), ar=(.12, .36, .09),
                 sl=(-.18, .22, .92), sr=(.18, .22, .92), el=(-.27, .30, .72), er=(.27, .30, .72), wl=(-.14, .52, .79), wr=(.14, .52, .79))
    elif pose == 'levanta':
        J.update(P=(0, -.20, .82), C=(0, .13, 1.02), N=(0, .34, 1.10), H=(0, .46, 1.14), hl=(-.10, -.19, .79), hr=(.10, -.19, .79), kl=(-.13, .06, .46), kr=(.13, .06, .46), al=(-.13, -.04, .09), ar=(.13, -.04, .09),
                 sl=(-.18, .27, 1.05), sr=(.18, .27, 1.05), el=(-.22, .40, .80), er=(.22, .40, .80), wl=(-.19, .50, .58), wr=(.19, .50, .58))
    elif pose in ('opera', 'empuja'):
        J.update(C=(0, .03, 1.27), N=(0, .05, 1.47), H=(0, .10, 1.59), sl=(-.18, .04, 1.405), sr=(.18, .04, 1.405), el=(-.25, .13, 1.16), er=(.25, .13, 1.16), wl=(-.15, .37, 1.10), wr=(.15, .37, 1.10))
        if pose == 'empuja':
            J.update(kl=(-.09, .15, .52), al=(-.09, .16, .10), ar=(.09, -.28, .12), kr=(.09, -.03, .49))
    elif pose == 'agachado':
        J.update(P=(0, -.12, .46), C=(0, .06, .78), N=(0, .17, .95), H=(0, .26, 1.05), hl=(-.10, -.10, .45), hr=(.10, -.10, .45), kl=(-.13, .27, .48), kr=(.12, .16, .12), al=(-.13, .16, .09), ar=(.12, -.26, .10),
                 sl=(-.18, .13, .90), sr=(.18, .13, .90), el=(-.24, .28, .70), er=(.24, .28, .70), wl=(-.13, .50, .66), wr=(.13, .50, .66))
    P, C, N, H = (V(J[k]) for k in 'PCNH')
    k = .93 if mujer else 1
    w = P.lerp(C, .5)
    # torso, cuello y cabeza
    prof = [(P - (C - P) * .28, .15, .11), (P, .165, .118), (w, .135 * k, .10), (C, .172 * k, .122), (C.lerp(N, .5), .176 * k, .108), (C.lerp(N, .74), .135, .085), (C.lerp(N, .88), .066, .062)]
    g.loft([(*p, a, b) for p, a, b in prof], arriba, n=18, k=4)
    if chaleco:
        vp = [(P.lerp(C, .02), .180, .134), (w, .158 * k, .122), (C, .188 * k, .138), (C.lerp(N, .5), .186 * k, .122), (C.lerp(N, .70), .145, .098)]
        g.loft([(*p, a, b) for p, a, b in vp], 'chaleco', n=18, k=4, cap=False)
        for t in (.28, .72):
            q = P.lerp(C, t)
            g.loft([(*(q - (C - P) * .035), .180 * k, .135), (*q, .182 * k, .136), (*(q + (C - P) * .035), .184 * k, .137)], 'reflectivo', n=18, k=2, cap=False)
    if mandil:
        g.loft([(*P.lerp(C, t), a, b) for t, a, b in ((-.75, .17, .15), (0, .178, .135), (.5, .15, .115), (1, .15, .128))], mandil, n=16, k=3, cap=False)
    g.loft([(*C.lerp(N, .72), .062, .062), (*N, .054, .056), (*N.lerp(H, .5), .052, .055)], piel, n=14, k=3)
    up = (H - N).normalized()
    ang = math.degrees(math.atan2(up.y, up.z)) * (.55 if pose in ('levanta', 'encorvado', 'agachado') else .3)
    with g.at(*H, rx=-ang):
        ring = [(-.118, .022, .024, .045), (-.105, .042, .046, .036), (-.075, .058, .070, .018), (-.040, .068, .084, .008), (0, .074, .092, .0), (.045, .077, .096, -.004), (.085, .070, .088, -.008), (.112, .046, .058, -.010), (.124, .012, .016, -.010)]
        g.loft([(0, y, z, a, b) for z, a, b, y in ring], piel, n=20, k=3)
        g.loft([(0, .092, .018, .009, .006), (0, .108, -.012, .013, .012), (0, .100, -.026, .012, .009)], piel, n=8, k=3)
        for s in (-1, 1):
            g.ball((s * .076, -.004, -.004), .024, piel, 10, (.42, .8, 1.25))
            g.ball((s * .030, .082, .010), .0105, 'blanco', 10)
            g.ball((s * .030, .0905, .010), .0050, 'negro', 8)
            g.loft([(s * .046, .084, .029, .003, .003), (s * .030, .092, .033, .0036, .003), (s * .014, .092, .030, .003, .003)], 'cabello', n=6, k=2)
        g.loft([(-.022, .086, -.056, .002, .002), (0, .092, -.055, .0045, .004), (.022, .086, -.056, .002, .002)], 'cuero', n=6, k=3)
        if pelo:
            hr = [(-.02, .079, .070, -.035), (.03, .083, .088, -.020), (.07, .080, .096, -.014), (.105, .060, .076, -.012), (.132, .018, .026, -.010)]
            g.loft([(0, y, z, a, b) for z, a, b, y in hr], 'cabello', n=20, k=3)
            if mujer:
                g.ball((0, -.108, .03), .045, 'cabello', 12)
        if casco:
            g.lathe((0, -.004, .052), (0, 0, 1), [(0, .112), (.012, .113), (.05, .106), (.085, .082), (.106, .045), (.113, .001)], casco, 24, False)
            g.lathe((0, .012, .047), (0, 0, 1), [(0, .126), (.007, .130), (.012, .112)], casco, 24, False)
            g.box(-.012, -.09, .148, .024, .17, .016, casco, .006)
        if lentes:
            for s in (-1, 1):
                g.box(s * .034 - .026, .095, -.006, .052, .006, .034, 'negro_brillo', .003)
                g.box(s * .078 - .002, .0, .012, .004, .1, .006, 'negro', .001)
        if orejeras:
            for s in (-1, 1):
                g.cyl((s * .070, 0, .0), (s * .108, 0, .0), .036, 'amarillo', n=16, bev=.008)
            g.tube([(-.09, 0, .02), (-.088, 0, .10), (0, 0, .160 if casco else .142), (.088, 0, .10), (.09, 0, .02)], .006, 'negro', 6)
        if mascarilla:
            g.loft([(0, .068, .0, .034, .022), (0, .094, -.040, .044, .030), (0, .064, -.092, .034, .022)], 'blanco', n=14, k=3)
        if careta == 'soldar':
            g.box(-.088, .088, -.125, .176, .026, .235, 'negro', .02)
            g.box(-.052, .112, -.005, .104, .006, .048, 'negro_brillo', .002)
            g.box(-.092, -.02, .02, .184, .12, .03, 'negro', .008)
        elif careta == 'facial':
            g.box(-.085, .118, -.13, .17, .004, .20, 'vidrio', .001)
            g.lathe((0, .0, .062), (0, 0, 1), [(0, .108), (.03, .108)], 'gris_oscuro', 20, False)
    # brazos
    for s, a, b, c in ((-1, 'sl', 'el', 'wl'), (1, 'sr', 'er', 'wr')):
        a, b, c = V(J[a]), V(J[b]), V(J[c])
        d = (c - b).normalized()
        g.loft([(*(a + V((-s * .055, 0, .022))), .036, .040), (*(a + V((-s * .012, 0, .008))), .054, .056), (*(a.lerp(b, .14) + V((s * .006, 0, 0))), .054, .056), (*a.lerp(b, .5), .047, .049), (*b, .040, .042), (*b.lerp(c, .5), .036, .038), (*(c - d * .015), .031, .031)], arriba, n=12, k=3)
        m = guantes or piel
        g.loft([(*(c - d * .03), .024, .021), (*(c + d * .02), .036, .020), (*(c + d * .075), .041, .017)], m, n=10, k=3)
        sd = V((d.y, -d.x, 0))
        sd = sd.normalized() if sd.length > .1 else V((0, 1, 0))
        drop = V((0, 0, -1)) if abs(d.z) < .8 else V((0, 0, 0))
        for i in range(4):
            q = c + d * .072 + sd * ((i - 1.5) * .0195)
            L = (.055, .066, .062, .048)[i]
            g.loft([(*q, .0095, .0095), (*(q + d * L * .55 + drop * .008), .009, .009), (*(q + d * L * .9 + drop * .028), .006, .006)], m, n=7, k=2)
        q = c + d * .03 - sd * .034 * s
        g.loft([(*q, .012, .012), (*(q + d * .035 - sd * .016 * s), .0105, .0105), (*(q + d * .062 - sd * .014 * s), .007, .007)], m, n=7, k=2)
    # piernas y calzado
    for h, kn, an in (('hl', 'kl', 'al'), ('hr', 'kr', 'ar')):
        h, kn, an = V(J[h]), V(J[kn]), V(J[an])
        g.loft([(*(h + (h - kn) * .08), .083, .088), (*h.lerp(kn, .3), .082, .086), (*h.lerp(kn, .75), .064, .068), (*kn, .058, .062), (*kn.lerp(an, .45), .054, .060), (*(kn.lerp(an, .95)), .052, .056)], abajo, n=14, k=3)
        with g.at(an.x, an.y, max(an.z - .09, 0)):
            g.loft([(0, -.085, .055, .034, .040), (0, -.03, .062, .042, .052), (0, .06, .050, .046, .040), (0, .13, .040, .045, .030), (0, .175, .034, .030, .020)], calzado, n=12, k=3)
            g.lathe((0, -.02, .05), (0, 0, 1), [(0, .050), (.07, .048)], calzado, 12, False)
            g.box(-.044, -.115, 0, .088, .29, .022, 'goma', .008)


# ------------------------------------------------------------------ oficina
def escritorio(g, w=1.5, d=.75, tapa='madera_clara', cajonera=True):
    g.box(0, 0, .71, w, d, .028, tapa, .004)
    for x in (.05, w - .09):
        g.box(x, .06, .03, .04, .04, .68, 'gris_claro', .004); g.box(x, d - .10, .03, .04, .04, .68, 'gris_claro', .004)
        g.box(x, .04, .0, .04, d - .08, .035, 'gris_claro', .004); g.box(x, .06, .665, .04, d - .12, .04, 'gris_claro', .004)
    g.box(.09, d - .08, .30, w - .18, .018, .40, 'melamina', .003)
    if cajonera:
        with g.at(w - .52, .12, 0):
            g.box(0, 0, .03, .40, .5, .58, 'melamina', .006)
            for i in range(3):
                g.box(.008, -.016, .05 + i * .185, .384, .018, .178, 'melamina', .004); g.box(.14, -.03, .165 + i * .185, .12, .012, .012, 'aluminio', .003)


def monitor(g, alto=.46, mat='d_pantalla', brazo=False, w=.54):
    h = w * .5625
    if brazo:
        g.cyl((0, .10, 0), (0, .10, .34), .017, 'aluminio', n=14); g.cyl((0, .10, 0), (0, .10, .02), .05, 'aluminio', n=20)
        g.tube([(0, .10, .33), (.0, .06, .36), (0, .025, alto)], .014, 'aluminio', 8)
    else:
        g.box(-.12, .0, 0, .24, .19, .012, 'negro', .005); g.box(-.03, .085, .01, .06, .02, alto - .06, 'negro', .005)
    g.box(-w / 2, 0, alto - h / 2, w, .032, h, 'negro', .007); g.box(-w * .3, .03, alto - h * .3, w * .6, .02, h * .6, 'negro', .008)
    g.quad((0, -.0015, alto + .004), w - .022, h - .026, mat)


def teclado(g):
    g.box(-.22, -.07, 0, .44, .14, .016, 'negro', .005); g.quad((0, 0, .0172), .425, .13, 'd_teclado', '+z')
    g.loft([(.30, -.045, .010, .018, .010), (.30, .0, .018, .031, .018), (.30, .05, .010, .020, .010)], 'negro', n=12, k=4)
    g.box(.24, -.09, -.001, .14, .18, .003, 'gris_oscuro', .001)


def silla_ergonomica(g, tela='tela_gris'):
    for i in range(5):
        a = math.radians(i * 72 + 18); c, s = math.cos(a), math.sin(a)
        g.loft([(0, 0, .10, .022, .018), (c * .16, s * .16, .088, .020, .014), (c * .29, s * .29, .070, .016, .011)], 'negro', n=8, k=2)
        for q in (-.012, .012):
            g.cyl((c * .29 - s * q - s * .009 * (1 if q > 0 else -1), s * .29 + c * q + c * .009 * (1 if q > 0 else -1), .028), (c * .29 - s * q, s * .29 + c * q, .028), .028, 'goma', n=14)
    g.cyl((0, 0, .08), (0, 0, .28), .027, 'negro', n=14); g.cyl((0, 0, .27), (0, 0, .42), .016, 'cromo', n=14)
    g.box(-.13, -.12, .405, .26, .26, .03, 'negro', .01)
    g.box(-.245, -.235, .43, .49, .48, .075, tela, .03)
    g.loft([(0, -.10, .42, .03, .012), (0, -.27, .44, .03, .012), (0, -.285, .62, .026, .012)], 'negro', n=8, k=4)
    g.loft([(0, -.245, .53, .19, .022), (0, -.262, .66, .222, .028), (0, -.258, .84, .218, .026), (0, -.272, 1.02, .175, .020), (0, -.278, 1.05, .15, .012)], tela, n=20, k=4)
    g.loft([(0, -.27, 1.10, .11, .018), (0, -.272, 1.17, .125, .028), (0, -.275, 1.23, .10, .016)], tela, n=16, k=3); g.box(-.018, -.292, 1.0, .036, .012, .14, 'negro', .003)
    for s in (-1, 1):
        g.tube([(s * .2, -.02, .42), (s * .285, -.02, .45), (s * .285, -.02, .64)], .014, 'negro', 8, 4); g.box(s * .285 - .04, -.14, .64, .08, .25, .026, 'goma', .011)


def silla_fija(g, mat='celeste'):
    for x in (-.19, .19):
        g.tube([(x, .19, 0), (x, .18, .36), (x, .17, .39), (x, -.16, .39), (x * .95, -.21, .75)], .011, 'hierro', 8, 3); g.tube([(x, -.23, 0), (x, -.15, .38)], .011, 'hierro', 8, 1)
    g.box(-.21, -.20, .39, .42, .42, .022, mat, .009); g.loft([(0, -.205, .53, .19, .010), (0, -.215, .65, .20, .012), (0, -.225, .77, .185, .009)], mat, n=16, k=3)


def archivador(g, abiertos=(), h=1.32, n=4):
    g.box(0, 0, 0, .47, .62, h, 'gris_claro', .008)
    p = (h - .06) / n
    for i in range(n):
        o = .42 if i in abiertos else 0
        z = .035 + i * p
        with g.at(0, -o, 0):
            g.box(.012, -.02, z, .446, .022, p - .012, 'gris_claro', .005); g.box(.16, -.042, z + p * .62, .15, .022, .02, 'cromo', .006); g.quad((.235, -.0215, z + p * .42), .10, .05, 'papel')
            if o:
                g.box(.03, .0, z + .01, .41, .012, p * .6, 'gris', 0); g.box(.03, 0, z + .01, .012, .42, p * .6, 'gris', 0); g.box(.43, 0, z + .01, .012, .42, p * .6, 'gris', 0); g.box(.03, 0, z, .41, .42, .01, 'gris', 0)
                for k in range(9):
                    g.box(.05, .03 + k * .042, z + .015, .37, .022, p * (.66 + .07 * R.random()), ('papel', 'cuero', 'madera_clara', 'celeste')[k % 4], .002)


def caja(g, w=.4, d=.3, h=.3, mat=None, etiqueta=True, b=.005):
    mat = mat or R.choice(['carton', 'carton_b'])
    g.box(0, 0, 0, w, d, h, mat, b); g.box(-.0008, d / 2 - .025, h * .72, w + .0016, .05, h * .28 + .0012, 'cinta', 0)
    if etiqueta:
        s = min(w * .42, h * .6); g.quad((w * .5, -.0016, h * .45), s, s * .75, 'd_etiqueta'); g.quad((w + .0016, d * .5, h * .45), min(d * .5, s), min(d * .5, s) * .75, 'd_etiqueta', '+x')


def extintor(g, soporte=True):
    """Extintor PQS colgado: z=0 en la base del cilindro; el muro queda en +y."""
    g.lathe((0, 0, 0), (0, 0, 1), [(0, .06), (.012, .074), (.03, .078), (.38, .078), (.42, .070), (.455, .045), (.47, .024), (.49, .022)], 'rojo', 28)
    g.lathe((0, 0, .488), (0, 0, 1), [(0, .021), (.045, .021)], 'cromo', 14); g.box(-.012, -.075, .53, .024, .12, .012, 'negro', .004); g.box(-.012, -.095, .56, .024, .13, .010, 'negro', .004, 0)
    g.cyl((.02, 0, .512), (.045, 0, .512), .018, 'cromo', n=14); g.tube([(-.02, 0, .515), (-.075, -.01, .50), (-.098, -.02, .36), (-.094, -.03, .16)], .0095, 'goma', 8, 5); g.cyl((-.094, -.03, .17), (-.094, -.036, .06), .012, 'goma', r2=.02, n=12)
    g.quad((0, -.0795, .22), .085, .13, 'd_procedimiento')
    if soporte:
        g.box(-.03, .06, .30, .06, .06, .05, 'gris_oscuro', .004)


def planta(g, h=1.1, n=26):
    g.lathe((0, 0, 0), (0, 0, 1), [(0, .12), (.02, .13), (.30, .17), (.33, .175), (.33, .155), (.29, .15)], 'maceta', 26); g.cyl((0, 0, .27), (0, 0, .295), .152, 'tierra', n=20)
    for i in range(n):
        a = i * 2.399; t = i / n; L = h * (.55 + .45 * (1 - t)) * R.uniform(.8, 1); out = .16 + .30 * t
        c, s = math.cos(a), math.sin(a)
        tip = V((c * out, s * out, .3 + L - out * .55)); mid = V((c * out * .4, s * out * .4, .3 + L * .75))
        g.tube([(c * .02, s * .02, .28), tuple(mid * .6 + V((0, 0, .1))), tuple(mid)], .004, 'hoja', 5, 2)
        g.loft([(*mid, .004, .001), (*mid.lerp(tip, .35), .046, .003), (*mid.lerp(tip, .7), .036, .003), (*tip, .002, .001)], 'hoja' if i % 3 else 'hoja_b', n=6, k=2, side=(-s, c, 0))


def impresora(g):
    g.box(0, 0, .04, .62, .6, .56, 'gris_claro', .02); g.box(.0, 0, .62, .62, .6, .32, 'blanco', .025); g.box(.02, .06, .95, .58, .52, .09, 'gris_oscuro', .02); g.box(.06, -.02, .70, .42, .1, .12, 'negro', .005); g.box(.08, -.12, .72, .38, .25, .008, 'papel', 0)
    for i in range(3): g.box(.02, -.012, .08 + i * .17, .58, .016, .155, 'gris_claro', .005); g.box(.22, -.022, .19 + i * .17, .18, .012, .016, 'gris_oscuro', .003)
    with g.at(.48, -.05, .92, rx=-35): g.box(0, 0, 0, .14, .02, .10, 'negro', .005); g.quad((.07, -.0015, .05), .12, .08, 'd_pantalla2')


def tacho(g, mat, r=.15, h=.55):
    g.lathe((0, 0, 0), (0, 0, 1), [(0, r * .82), (.02, r * .84), (h, r), (h + .015, r * 1.03)], mat, 24); g.lathe((0, 0, h + .012), (0, 0, 1), [(0, r * 1.05), (.03, r * 1.03), (.09, r * .6), (.10, .001)], mat, 24, False); g.box(-.05, -r - .002, h * .55, .1, .01, .1, 'blanco', .003)


def dispensador(g):
    g.box(-.155, -.155, 0, .31, .31, .96, 'blanco', .025); g.box(-.10, -.163, .56, .2, .02, .26, 'gris_oscuro', .008); g.box(-.08, -.18, .55, .16, .05, .012, 'gris', .004)
    for x, m in ((-.04, 'azul'), (.04, 'rojo')): g.cyl((x, -.165, .77), (x, -.195, .77), .013, m, n=12)
    g.lathe((0, 0, .95), (0, 0, 1), [(0, .05), (.04, .055), (.08, .125), (.13, .135), (.22, .132), (.23, .137), (.34, .135), (.37, .11), (.38, .001)], 'agua', 26, False)


def ventana(g, w, h, hojas=2, persiana=None):
    """Marco en el plano y=0 (el exterior queda en +y)."""
    m = 'aluminio'
    g.quad((w / 2, .12, h / 2), w, h, 'cielo')
    for x in (0, w - .05): g.box(x, 0, 0, .05, .08, h, m, .006)
    for z in (0, h - .05): g.box(.05, 0, z, w - .1, .08, .05, m, .006)
    for i in range(1, hojas): g.box(w * i / hojas - .025, .01, .05, .05, .06, h - .1, m, .006)
    g.box(.05, .035, .05, w - .1, .006, h - .1, 'vidrio', 0); g.box(-.05, -.12, -.035, w + .1, .20, .035, 'blanco', .008)


def persiana(g, w, h, baja=.62):
    g.box(0, -.07, h - .02, w, .07, .07, 'gris_claro', .01); n = int(h * baja / .045)
    for i in range(n):
        with g.at(0, -.035, h - .05 - i * .045, rx=28): g.box(.01, -.018, 0, w - .02, .036, .0025, 'blanco', 0)
    g.box(.01, -.05, h - .06 - n * .045, w - .02, .03, .02, 'blanco', .005)


def puerta(g, w=1.0, h=2.1, mat='madera_clara', doble=False, barra=False, vidrio=False):
    """Puerta en el plano y=0 (mira a -y)."""
    for x in (-.06, w): g.box(x, -.02, 0, .06, .12, h + .06, 'gris_claro', .006)
    g.box(-.06, -.02, h, w + .12, .12, .06, 'gris_claro', .006)
    k = 2 if doble else 1
    for i in range(k):
        q = w / k; x = i * q
        g.box(x + .004, 0, .01, q - .008, .045, h - .015, mat, .005)
        if vidrio: g.box(x + q * .3, -.004, 1.25, q * .4, .053, .55, 'gris_oscuro', .004); g.quad((x + q * .5, -.0055, 1.525), q * .36, .5, 'vidrio')
        lado = x + (q - .09 if i == 0 else .09)
        if barra:
            g.box(x + .06, -.055, 1.0, q - .12, .04, .05, 'acero', .01)
            for u in (x + .06, x + q - .14): g.box(u, -.06, .975, .08, .06, .10, 'gris_oscuro', .01)
        else:
            g.cyl((lado, 0, 1.02), (lado, -.05, 1.02), .012, 'cromo', n=10); g.box(lado - .06, -.058, 1.01, .12, .014, .02, 'cromo', .005); g.box(lado - .025, -.006, .92, .05, .008, .20, 'cromo', .003)


def luminaria(g, L=1.4, led=True, colgante=.5):
    for x in (.15, L - .15): g.cyl((x, .06, .04), (x, .06, .04 + colgante), .0025, 'gris', n=5)
    if led: g.box(0, 0, 0, L, .12, .045, 'blanco', .008); g.quad((L / 2, .06, -.0015), L - .02, .1, 'luz', '+z', 0); g.box(.01, .01, -.006, L - .02, .1, .006, 'luz', 0)
    else:
        g.box(0, 0, 0, L, .16, .05, 'gris_claro', .008)
        for y in (.045, .115): g.cyl((.03, y, -.018), (L - .03, y, -.018), .014, 'luz_tenue', n=10)


def tomacorriente(g):
    g.box(-.06, -.010, -.036, .12, .012, .072, 'blanco', .004)
    for x in (-.028, .028): g.box(x - .015, -.0125, -.015, .03, .004, .03, 'gris_claro', .002); [g.box(x + q - .002, -.0135, -.007, .004, .004, .014, 'negro', 0) for q in (-.007, .007)]


def tablero_electrico(g, w=.5, h=.7, abierto=False, mat='gris_claro'):
    g.box(0, -.16, 0, w, .16, h, mat, .008)
    if abierto:
        g.box(.02, -.166, .02, w - .04, .008, h - .04, 'gris_oscuro', 0); g.quad((w / 2, -.1685, h / 2), w - .08, h - .08, 'd_tablero')
        with g.at(0, -.16, 0, rz=-112): g.box(0, -.02, 0, w, .018, h, mat, .005)
        for i, m in enumerate(('rojo', 'negro', 'verde', 'azul')): g.tube([(.06 + i * .03, -.17, .06), (.08 + i * .05, -.23 - i * .015, -.04 - i * .02), (.16 + i * .06, -.20, .02 + i * .01), (.2 + i * .05, -.17, .10)], .005, m, 6, 5)
    else:
        g.box(.012, -.176, .012, w - .024, .018, h - .024, mat, .006); g.cyl((w - .05, -.176, h / 2), (w - .05, -.196, h / 2), .016, 'negro', n=14)


def pie_senal(g, h=.62):
    """Señal plegable de piso (caballete); la lámina se añade aparte."""
    for s in (-1, 1):
        with g.at(0, s * h * math.sin(math.radians(16)), 0, rx=s * 16):
            g.box(-.15, -.007, 0, .30, .014, h, 'amarillo', .006)


# ------------------------------------------------------------------ almacén e industria
def parihuela(g, w=1.2, d=1.0):
    for y in (0, d / 2 - .05, d - .10): g.box(0, y, 0, w, .10, .02, 'madera_tosca', 0); [g.box(x, y, .02, .10, .10, .08, 'madera_tosca', 0) for x in (0, w / 2 - .05, w - .1)]
    for y in (0, d / 2 - .05, d - .10): g.box(0, y, .10, w, .1, .02, 'madera_tosca', 0)
    for i in range(7): g.box(i * (w - .1) / 6, 0, .12, .1, d, .02, 'madera_tosca', 0)


def carga(g, w=1.2, d=1.0, nz=3, h=.3, desorden=0, film=False, esquineros=False, b=.005):
    """Parihuela cargada con cajas trabadas."""
    parihuela(g, w, d)
    for k in range(nz):
        nx, ny = (3, 2) if k % 2 == 0 else (2, 3)
        sx, sy = w / nx, d / ny
        ox, oy = (R.uniform(-1, 1) * desorden * (k + 1) / nz, R.uniform(-1, 1) * desorden * (k + 1) / nz) if k else (0, 0)
        for i in range(nx):
            for j in range(ny):
                with g.at(ox + i * sx + sx / 2, oy + j * sy + sy / 2, .14 + k * h, rz=R.uniform(-1, 1) * desorden * 55):
                    with g.at(-sx / 2 + .004, -sy / 2 + .004): caja(g, sx - .008, sy - .008, h - .004, etiqueta=j == 0 or i == nx - 1, b=b)
    H = .14 + nz * h
    if esquineros:
        for x in (-.012, w - .05):
            for y in (-.012, d - .05): g.box(x, y, .14, .062, .062, H - .14, 'madera_clara', .003)
    if film:
        e = .016; z0, z1 = .12, H + .01
        g.add([(-e, -e, z0), (w + e, -e, z0), (w + e, d + e, z0), (-e, d + e, z0), (-e, -e, z1), (w + e, -e, z1), (w + e, d + e, z1), (-e, d + e, z1)], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)], 'film')
        for z in (z0 + .12, (z0 + z1) / 2, z1 - .12): g.add([(-e - .002, -e - .002, z), (w + e + .002, -e - .002, z + .05), (w + e + .002, -e - .002, z + .11), (-e - .002, -e - .002, z + .06)], [(0, 1, 2, 3)], 'film')


def bastidor(g, d=1.0, h=5.0, mat='azul_rack'):
    """Marco lateral de rack selectivo: postes en omega, arriostres y placa base."""
    for y in (0, d - .08):
        g.box(0, y, 0, .09, .022, h, mat, .004); g.box(0, y + .058, 0, .09, .022, h, mat, .004); g.box(0, y, 0, .018, .08, h, mat, .004)
        g.box(-.03, y - .03, 0, .15, .14, .012, mat, .003)
        for k in range(int(h / .25)): g.box(.036, y - .0012, .16 + k * .25, .018, .0022, .035, 'negro', 0)
    z = .25; s = 0
    while z + .6 < h:
        a, b = (z, z + .55) if s else (z + .55, z)
        g.cyl((.045, .06, a), (.045, d - .06, b), .014, mat, n=6); g.cyl((.045, .06, z), (.045, d - .06, z), .014, mat, n=6); z += .58; s = 1 - s


def viga(g, L, mat='naranja'):
    g.box(0, 0, 0, L, .045, .11, mat, .006); g.box(0, -.004, .035, L, .004, .035, mat, 0)
    for x in (-.005, L - .045): g.box(x, -.012, -.05, .05, .016, .20, mat, .003)


def ancla(g, d=1.0):
    for y in (0, d - .08):
        for x, q in ((-.018, -.018), (.105, .095)): g.cyl((x, y + q, .012), (x, y + q, .032), .012, 'cromo', n=6); g.cyl((x, y + q, .03), (x, y + q, .055), .006, 'cromo', n=8)


def protector(g, h=.45):
    g.prism([(-.09, 0), (.18, 0), (.18, .012), (-.09, .012)], -.10, .16, 'amarillo'); g.box(-.09, -.09, .012, .26, .012, h, 'rayas', .004); g.box(-.09, -.09, .012, .012, .22, h, 'rayas', .004); g.box(.158, -.09, .012, .012, .22, h, 'rayas', .004)


def montacargas(g, conductor=True):
    """Montacargas contrabalanceado; las uñas miran a +y."""
    A, N = 'amarillo', 'gris_oscuro'
    for x in (-.46, .46):
        for y, r, w in ((.42, .28, .20), (-.86, .22, .16)):
            g.lathe((x - w / 2, y, r), (1, 0, 0), [(0, r * .55), (.004, r * .90), (.03, r), (w - .03, r), (w - .004, r * .90), (w, r * .55)], 'goma', 30); s = 1 if x > 0 else -1
            g.lathe((x + s * (w / 2 - .02), y, r), (s, 0, 0), [(0, r * .56), (.022, r * .52), (.012, r * .30), (.03, r * .16), (.034, .001)], 'blanco', 20, False)
    g.box(-.38, -1.05, .20, .76, 1.75, .22, N, .02)
    g.loft([(0, -1.30, .58, .46, .30), (0, -1.24, .62, .52, .40), (0, -1.0, .64, .53, .43), (0, -.72, .64, .50, .40)], A, n=24, k=3)
    g.box(-.50, -.80, .40, 1.0, .95, .36, A, .05); g.box(-.42, -.62, .74, .84, .62, .10, N, .03); g.box(-.52, .12, .40, 1.04, .5, .14, A, .04); g.box(-.47, .50, .40, .94, .14, .58, A, .04)
    g.box(-.24, -.42, .84, .48, .46, .10, 'negro', .035); g.loft([(0, -.42, .92, .23, .05), (0, -.48, 1.15, .24, .06), (0, -.52, 1.36, .20, .04)], 'negro', n=16, k=3)
    g.cyl((0, .42, .95), (0, .26, 1.16), .02, N, n=10)
    with g.at(0, .25, 1.17, rx=58):
        for i in range(16):
            a, b = math.radians(i * 22.5), math.radians(i * 22.5 + 22.5); g.cyl((.16 * math.cos(a), .16 * math.sin(a), 0), (.16 * math.cos(b), .16 * math.sin(b), 0), .012, 'negro', n=6, cap=False)
        for a in (90, 210, 330): g.cyl((0, 0, -.02), (.16 * math.cos(math.radians(a)), .16 * math.sin(math.radians(a)), 0), .009, 'negro', n=6)
    for x in (-.45, .45): g.loft([(x, .55, .90, .026, .034), (x, .40, 1.75, .026, .034), (x, .33, 2.12, .026, .034)], N, n=8, k=2); g.loft([(x, -.86, .95, .026, .034), (x, -.70, 1.8, .026, .034), (x, -.62, 2.12, .026, .034)], N, n=8, k=2); g.box(x - .03, -.68, 2.09, .06, 1.05, .05, N, .01)
    for i in range(7): g.box(-.45, -.62 + i * .155, 2.10, .90, .028, .04, N, .005)
    for x in (-.30, .30):
        g.box(x - .05, .72, .08, .10, .05, 2.05, N, .006); g.box(x - .05, .82, .08, .10, .04, 2.05, N, .006); g.box(x - .015, .76, .08, .03, .08, 2.05, 'acero_oscuro', 0); g.cyl((x * .62, .75, .15), (x * .62, .75, 1.5), .028, 'cromo', n=12); g.cyl((x * .62, .75, .15), (x * .62, .75, .95), .04, 'negro', n=12)
    for z in (.10, 1.08, 2.05): g.box(-.35, .72, z, .70, .06, .07, N, .006)
    g.box(-.48, .88, .22, .96, .035, .09, 'negro', .005); g.box(-.48, .88, .58, .96, .035, .09, 'negro', .005)
    for i in range(7): g.box(-.46 + i * .147, .885, .30, .03, .025, .95, 'negro', .004)
    g.box(-.46, .885, 1.22, .92, .025, .04, 'negro', .004)
    for x in (-.26, .26): g.box(x - .05, .915, .14, .10, .04, .52, 'acero_oscuro', .006); g.prism([(.92, .10), (2.0, .10), (2.0, .115), (.96, .145), (.92, .145)], x - .05, x + .05, 'acero_oscuro', 'x')
    for x in (-.36, .36): g.cyl((x, .60, 1.98), (x, .66, 1.98), .06, 'blanco', n=16); g.box(x - .05, -1.30, .95, .10, .03, .05, 'rojo', .008)
    g.lathe((0, -.45, 2.14), (0, 0, 1), [(0, .06), (.02, .06), (.03, .05), (.11, .046), (.13, .001)], 'naranja', 18, False); g.quad((.503, -.32, .60), .30, .16, 'd_carga', '+x')
    if conductor:
        with g.at(0, -.28, .40): persona(g, 'sentado', arriba='overol', abajo='overol', casco='amarillo', chaleco=True)


def transpaleta(g):
    for x in (-.19, .19): g.box(x - .08, .10, .06, .16, 1.10, .05, 'rojo', .01); g.cyl((x - .03, 1.05, .04), (x + .03, 1.05, .04), .04, 'goma', n=14)
    g.box(-.27, -.04, .07, .54, .16, .34, 'rojo', .02); g.cyl((0, -.10, .10), (0, -.10, .55), .05, 'negro', n=16)
    for x in (-.06, .06): g.cyl((x - .025, -.10, .09), (x + .025, -.10, .09), .09, 'goma', n=20)
    g.cyl((0, -.13, .45), (0, -.42, 1.12), .02, 'rojo', n=10); g.tube([(0, -.42, 1.12), (-.11, -.45, 1.17), (-.10, -.50, 1.28), (0, -.51, 1.31), (.10, -.50, 1.28), (.11, -.45, 1.17), (0, -.42, 1.12)], .015, 'negro', 8, 4)


def tambor(g, mat='azul_tambor'):
    pr = [(0, .275), (.01, .29), (.02, .285)]
    for z in (.28, .57): pr += [(z - .03, .285), (z - .012, .296), (z + .012, .296), (z + .03, .285)]
    g.lathe((0, 0, 0), (0, 0, 1), pr + [(.85, .285), (.862, .292), (.875, .29), (.875, .272), (.862, .27)], mat, 36); g.cyl((.17, 0, .862), (.17, 0, .885), .03, 'cromo', n=14); g.cyl((-.17, 0, .862), (-.17, 0, .88), .018, 'cromo', n=12)
    g.quad((0, -.2985, .43), .26, .20, 'd_etiqueta')


def columna_h(g, h, mat='gris'):
    g.box(-.10, -.10, .02, .20, .012, h, mat, .003); g.box(-.10, .088, .02, .20, .012, h, mat, .003); g.box(-.005, -.09, .02, .010, .18, h, mat, 0); g.box(-.17, -.17, 0, .34, .34, .02, mat, .004)
    for x in (-.13, .13):
        for y in (-.13, .13): g.cyl((x, y, .02), (x, y, .05), .014, 'cromo', n=6)


def campana(g, colg=.8, on=True):
    g.lathe((0, 0, 0), (0, 0, 1), [(0, .24), (.02, .235), (.10, .15), (.16, .09), (.20, .085), (.32, .085), (.33, .03)], 'gris_oscuro', 28); g.cyl((0, 0, -.004), (0, 0, .001), .225, 'luz', n=26); g.cyl((0, 0, .32), (0, 0, .32 + colg), .008, 'negro', n=6)


def baranda(g, L, h=1.05, mat='amarillo'):
    n = max(1, round(L / 1.4))
    for i in range(n + 1): x = i * L / n; g.cyl((x, 0, 0), (x, 0, h), .028, mat, n=12); g.cyl((x, 0, 0), (x, 0, .012), .08, mat, n=16)
    for z in (h, h * .55): g.cyl((-.03, 0, z), (L + .03, 0, z), .024, mat, n=12)
    g.box(0, -.008, .02, L, .016, .12, mat, .003)


def bolardo(g, h=.95):
    g.cyl((0, 0, 0), (0, 0, h - .06), .065, 'amarillo', n=20); g.ball((0, 0, h - .06), .065, 'amarillo', 20, half=True); g.cyl((0, 0, 0), (0, 0, .014), .13, 'acero_oscuro', n=20)
    for z in (.42, .66): g.cyl((0, 0, z), (0, 0, z + .09), .0665, 'negro', n=20, cap=False)


def cortina(g, w, h, abierta=0):
    """Puerta seccional en el plano y=0."""
    n = int((h * (1 - abierta)) / .5)
    for i in range(n):
        z = h - (i + 1) * .5
        g.box(0, .0, z + .004, w, .045, .492, 'gris_claro', .008); [g.box(.03, -.005, z + .08 + k * .1, w - .06, .006, .035, 'gris_claro', .002) for k in range(4)]
    for x in (-.10, w): g.box(x, -.04, 0, .10, .09, h, 'amarillo', .006)
    g.box(-.1, -.05, h, w + .2, .12, .18, 'gris', .01)


def gabinete_manguera(g):
    g.box(0, -.22, 0, .75, .22, .85, 'rojo', .01); g.box(.05, -.228, .05, .65, .008, .75, 'vidrio', 0); g.box(.05, -.224, .05, .65, .004, .75, 'gris_claro', 0)
    for r in (.10, .15, .20, .25):
        p = [(.375 + r * math.cos(a), -.232, .44 + r * math.sin(a)) for a in [i * math.pi / 8 for i in range(17)]]; g.tube(p, .018, 'tela_crema', 7, 2)
    for a, b in (((0, 0), (.75, .05)), ((0, .80), (.75, .85)), ((0, 0), (.05, .85)), ((.70, 0), (.75, .85))): g.box(a[0], -.238, a[1], b[0] - a[0], .02, b[1] - a[1], 'rojo', .004)


def banco(g, w=2.0, d=.8, h=.9, tapa='madera_tosca', mat='azul'):
    g.box(0, 0, h - .05, w, d, .05, tapa, .006)
    for x in (.04, w - .10): [g.box(x, y, 0, .06, .06, h - .05, mat, .005) for y in (.04, d - .10)]; g.box(x, .10, .14, .06, d - .2, .05, mat, .004)
    g.box(.06, .08, .18, w - .12, d - .16, .025, 'gris', .003); g.box(.06, d - .10, h - .16, w - .12, .05, .10, mat, .004)


def prensa(g):
    g.box(-.09, -.09, 0, .18, .2, .04, 'azul', .01); g.box(-.05, -.05, .04, .10, .14, .08, 'azul', .02); g.box(-.075, .02, .11, .15, .07, .09, 'azul', .012); g.box(-.075, -.11, .11, .15, .06, .09, 'azul', .012); g.cyl((0, -.10, .13), (0, -.28, .13), .014, 'cromo', n=12); g.cyl((-.10, -.27, .13), (.10, -.27, .13), .008, 'cromo', n=8)


def torno(g, guarda=False):
    """Torno paralelo; el operario se ubica en -y."""
    M = 'verde_maquina'
    g.box(0, 0, 0, .75, .72, .72, M, .025); g.box(1.75, .04, 0, .60, .64, .72, M, .025); g.box(.72, .12, .06, 1.06, .50, .12, 'gris_oscuro', .01)
    g.box(0, .10, .72, 2.40, .46, .10, M, .012)
    for y in (.16, .44): g.prism([(y, .82), (y + .06, .82), (y + .045, .87), (y + .015, .87)], .70, 2.38, 'acero', 'x')
    g.box(.0, .04, .82, .66, .60, .52, M, .035); g.box(.05, .02, .90, .5, .03, .34, 'gris_claro', .008)
    for i, x in enumerate((.12, .26, .40)): g.cyl((x, .02, 1.17), (x, -.02, 1.17), .032, 'negro', n=18, bev=.006); g.box(x - .008, -.05, 1.15, .016, .04, .10, 'cromo', .004)
    for i, m in enumerate(('verde', 'negro', 'rojo')): g.cyl((.13 + i * .09, .02, .98), (.13 + i * .09, .0, .98), .020, m, n=14, bev=.004)
    g.lathe((.66, .34, 1.10), (1, 0, 0), [(0, .09), (.03, .09), (.031, .155), (.045, .16), (.12, .16), (.13, .155)], 'acero', 34)
    for i in range(3):
        a = math.radians(90 + i * 120); c, s = math.cos(a), math.sin(a)
        with g.at(.79, .34, 1.10, rx=i * 120): g.box(0, -.022, .045, .05, .044, .10, 'acero_oscuro', .005); g.box(.05, -.022, .045, .03, .044, .05, 'acero_oscuro', .005)
    g.cyl((.80, .34, 1.10), (1.62, .34, 1.10), .038, 'acero', n=26); g.cyl((1.05, .34, 1.10), (1.62, .34, 1.10), .044, 'acero', n=26)
    g.box(1.10, .10, .87, .34, .46, .07, 'gris_oscuro', .01); g.box(1.12, .02, .52, .30, .10, .34, M, .015); g.cyl((1.19, .02, .68), (1.19, -.06, .68), .075, 'cromo', n=26, bev=.01); g.cyl((1.24, -.06, .70), (1.24, -.11, .70), .010, 'negro', n=10)
    g.box(1.18, .12, .94, .18, .26, .07, 'acero_oscuro', .008); g.box(1.22, .17, 1.01, .09, .09, .10, 'acero_oscuro', .008); g.box(1.255, .22, 1.075, .022, .10, .022, 'acero', .002)
    g.box(1.85, .16, .87, .34, .36, .16, M, .02); g.loft([(1.88, .34, 1.10, .085, .085), (2.0, .34, 1.10, .095, .095), (2.16, .34, 1.10, .085, .085)], M, n=20, k=3, side=(0, 1, 0)); g.cyl((1.88, .34, 1.10), (1.62, .34, 1.10), .028, 'cromo', r2=.004, n=18); g.cyl((2.16, .34, 1.10), (2.23, .34, 1.10), .09, 'cromo', n=26, bev=.012)
    g.box(.70, .60, .80, 1.72, .02, .72, M, .006); g.tube([(1.3, .58, .90), (1.3, .54, 1.25), (1.28, .44, 1.32), (1.27, .38, 1.22)], .010, 'naranja', 8, 4)
    for i in range(26):
        a = i * .9; x = 1.0 + R.random() * .5; y = .18 + R.random() * .34; q = [(x + .03 * math.cos(t * 1.7 + a) + t * .01, y + .03 * math.sin(t * 1.7 + a), .20 + .010 * (t % 2)) for t in range(5)]; g.tube(q, .0022, 'acero', 4, 3)
    with g.at(.36, .30, 1.34): g.box(-.12, -.03, 0, .24, .06, .17, 'gris_oscuro', .01); g.quad((0, -.0315, .085), .20, .125, 'd_cnc')
    if guarda:
        g.cyl((.60, .58, 1.34), (.92, .58, 1.34), .014, 'amarillo', n=10)
        arc = [math.radians(60 + i * 20) for i in range(8)]
        for a, b in zip(arc, arc[1:]):
            q = [(x, .34 + .25 * math.cos(t), 1.10 + .25 * math.sin(t)) for x, t in ((.68, a), (.96, a), (.96, b), (.68, b))]; g.add(q, [(0, 1, 2, 3), (3, 2, 1, 0)], 'vidrio')
        for x in (.68, .96): g.tube([(x, .34 + .25 * math.cos(t), 1.10 + .25 * math.sin(t)) for t in arc], .009, 'amarillo', 7, 2)
        g.lathe((.52, .02, 1.02), (0, -1, 0), [(0, .042), (.02, .042)], 'amarillo', 20); g.lathe((.52, 0, 1.02), (0, -1, 0), [(0, .016), (.02, .016), (.022, .030), (.034, .030), (.04, .022)], 'rojo', 20)


def esmeril(g, guarda=False):
    g.cyl((0, 0, 0), (0, 0, .02), .19, 'hierro', n=26); g.cyl((0, 0, .02), (0, 0, .92), .055, 'gris_oscuro', n=18); g.box(-.13, -.11, .92, .26, .22, .03, 'hierro', .006)
    g.cyl((-.15, 0, 1.06), (.15, 0, 1.06), .095, 'azul', n=28, bev=.02); g.cyl((-.30, 0, 1.06), (.30, 0, 1.06), .014, 'cromo', n=12)
    for s in (-1, 1):
        g.lathe((s * .235 - .016, 0, 1.06), (1, 0, 0), [(0, .03), (.001, .10), (.031, .10), (.032, .03)], 'gris', 32); g.box(s * .235 - .035, -.17, 1.01, .07, .06, .012, 'acero', .003)
        arc = [math.radians(20 + i * 22) for i in range(11)] if guarda else [math.radians(80 + i * 18) for i in range(6)]
        for a, b in zip(arc, arc[1:]):
            r = .115; q = [(s * .235 + x, r * -math.cos(t) * -1, 1.06 + r * math.sin(t)) for x, t in ((-.03, a), (.03, a), (.03, b), (-.03, b))]; g.add(q, [(0, 1, 2, 3), (3, 2, 1, 0)], 'gris_oscuro')
        if guarda:
            with g.at(s * .235, -.15, 1.17, rx=-22): g.box(-.065, 0, 0, .13, .006, .12, 'vidrio', .001); g.box(-.07, -.003, -.008, .14, .012, .010, 'amarillo', .002); g.box(-.07, -.003, .118, .14, .012, .010, 'amarillo', .002)


def chispas(g, n=34, d=(0, -1, .1), L=.55):
    for i in range(n):
        v = V((d[0] + R.uniform(-.35, .35), d[1] + R.uniform(-.25, .25), d[2] + R.uniform(-.35, .35))).normalized(); a = R.uniform(.03, .3) * L / .55; b = a + R.uniform(.04, .16); p = v * a; q = v * b + V((0, 0, -b * b * .7)); g.cyl(tuple(p), tuple(q), .0017, 'chispa', r2=.0007, n=4, cap=False)


def botella(g, mat='verde', h=1.35, tapa=True):
    g.lathe((0, 0, 0), (0, 0, 1), [(0, .10), (.012, .112), (.03, .115), (h - .20, .115), (h - .10, .095), (h - .03, .045), (h, .032)], mat, 28)
    if tapa: g.lathe((0, 0, h - .02), (0, 0, 1), [(0, .045), (.10, .045), (.15, .035), (.16, .001)], 'gris', 18, False)
    else: g.cyl((0, 0, h), (0, 0, h + .07), .018, 'cobre', n=12); g.cyl((0, 0, h + .05), (.06, 0, h + .05), .013, 'cobre', n=10); g.cyl((0, 0, h + .07), (0, 0, h + .085), .034, 'negro', n=16); [(g.cyl((.10 + k * .06, 0, h + .10), (.10 + k * .06, -.022, h + .10), .028, 'cobre', n=18), g.quad((.10 + k * .06, -.0232, h + .10), .044, .044, 'd_manometro')) for k in range(2)]


def soldadora(g):
    g.box(-.20, -.34, .10, .40, .66, .46, 'rojo', .03); g.box(-.18, -.352, .16, .36, .02, .34, 'negro', .006); g.quad((0, -.3635, .42), .18, .10, 'd_cnc')
    for x in (-.09, .09): g.cyl((x, -.36, .24), (x, -.39, .24), .026, 'cobre', n=16)
    for x in (-.22, .22): [g.cyl((x - .02, y, .06), (x + .02, y, .06), .06, 'goma', n=18) for y in (-.24, .24)]
    g.tube([(-.12, -.2, .56), (-.12, -.2, .64), (.12, -.2, .64), (.12, -.2, .56)], .012, 'negro', 8, 3)


def compresor(g):
    g.loft([(-.62, 0, .52, .02, .02), (-.60, 0, .52, .16, .16), (-.52, 0, .52, .235, .235), (.52, 0, .52, .235, .235), (.60, 0, .52, .16, .16), (.62, 0, .52, .02, .02)], 'azul', n=30, k=3, side=(0, 1, 0))
    for x in (-.42, .42): [g.box(x - .04, y - .02, 0, .08, .04, .36, 'azul', .006) for y in (-.16, .16)]
    g.box(-.42, -.16, .75, .84, .32, .03, 'azul', .005); g.cyl((.08, 0, .90), (.42, 0, .90), .11, 'gris', n=24, bev=.015); g.box(-.36, -.11, .78, .24, .22, .18, 'hierro', .02)
    for s in (-1, 1):
        with g.at(-.24, s * .05, .95, rx=-s * 28): [g.cyl((0, 0, .02 + k * .024), (0, 0, .032 + k * .024), .085, 'hierro', n=20) for k in range(7)]; g.cyl((0, 0, 0), (0, 0, .20), .055, 'hierro', n=16)
    g.cyl((-.24, -.24, .90), (-.24, -.27, .90), .19, 'negro', n=28); g.cyl((.25, -.24, .90), (.25, -.27, .90), .08, 'negro', n=22); [g.box(-.24, -.262, z, .5, .014, .008, 'goma', 0) for z in (.78, 1.0)]
    g.cyl((0, -.20, .72), (0, -.26, .74), .035, 'cromo', n=16); g.quad((0, -.2625, .74), .062, .062, 'd_manometro'); g.tube([(.55, 0, .7), (.66, 0, .75), (.70, .1, .3), (.72, .4, .03), (.9, .7, .02)], .012, 'naranja', 8, 5)


def polipasto(g, L, h, carga_z=1.6):
    """Viga monorriel con polipasto eléctrico."""
    g.box(0, -.08, h, L, .16, .014, 'amarillo', .002); g.box(0, -.08, h + .24, L, .16, .014, 'amarillo', .002); g.box(0, -.006, h, L, .012, .25, 'amarillo', 0)
    x = L * .5
    g.box(x - .16, -.13, h - .06, .32, .26, .07, 'gris_oscuro', .01); g.cyl((x - .28, 0, h - .22), (x + .28, 0, h - .22), .13, 'amarillo', n=26, bev=.02); g.cyl((x + .28, 0, h - .22), (x + .38, 0, h - .22), .10, 'gris', n=22, bev=.015)
    for o in (-.03, .03): g.cyl((x + o, 0, h - .3), (x + o, 0, carga_z + .30), .006, 'acero', n=6)
    g.box(x - .07, -.05, carga_z + .16, .14, .10, .16, 'amarillo', .02); g.tube([(x, 0, carga_z + .16), (x, 0, carga_z + .07), (x + .05, 0, carga_z + .03), (x + .02, 0, carga_z - .02), (x - .04, 0, carga_z + .02)], .014, 'hierro', 8, 4)
    g.tube([(x + .33, 0, h - .3), (x + .36, -.1, 2.2), (x + .36, -.15, 1.35)], .006, 'negro', 6, 4); g.box(x + .33, -.19, 1.15, .06, .06, .22, 'amarillo', .01)


def cable(g, pts, mat='negro', r=.006):
    g.tube(pts, r, mat, 7, 6)


def biombo(g, w=1.8, h=1.8, mat='tela_roja'):
    for x in (0, w): g.cyl((x, 0, 0), (x, 0, h), .018, 'gris_oscuro', n=10); g.box(x - .02, -.25, 0, .04, .5, .03, 'gris_oscuro', .005)
    g.cyl((0, 0, h - .02), (w, 0, h - .02), .014, 'gris_oscuro', n=10); n = 44; q = [(x / n * w, .03 * math.sin(x * 1.1)) for x in range(n + 1)]
    v = [(x, y, z) for z in (.12, h - .04) for x, y in q]; f = [(i, i + 1, n + 2 + i, n + 1 + i) for i in range(n)]; g.add(v, f + [tuple(reversed(t)) for t in f], mat, None, True)


# ------------------------------------------------------------------ confecciones
def maquina_coser(g, guarda=False, luz=False):
    """Máquina recta industrial con mesa; la costurera se sienta en -y."""
    g.box(0, 0, .74, 1.2, .55, .035, 'melamina', .008)
    for x in (.08, 1.08): g.box(x, .04, 0, .05, .46, .04, 'gris_oscuro', .006); g.box(x, .24, .04, .05, .06, .70, 'gris_oscuro', .006)
    g.box(.10, .25, .10, 1.0, .04, .04, 'gris_oscuro', .005); g.box(.36, .06, .08, .42, .26, .02, 'gris_oscuro', .006); g.cyl((.78, .32, .56), (1.02, .32, .56), .09, 'gris', n=22, bev=.012); g.cyl((.74, .32, .56), (.78, .32, .56), .05, 'negro', n=18)
    B = 'blanco'
    g.box(.36, .16, .772, .56, .20, .035, B, .012); g.loft([(.84, .26, .80, .055, .075), (.84, .26, .92, .05, .07), (.83, .26, 1.02, .055, .075)], B, n=16, k=3); g.loft([(.88, .26, 1.03, .070, .062), (.70, .26, 1.035, .056, .058), (.50, .26, 1.035, .052, .056), (.40, .26, 1.03, .050, .062)], B, n=16, k=3, side=(0, 1, 0))
    g.loft([(.415, .26, 1.06, .050, .046), (.415, .26, .96, .046, .042), (.415, .26, .90, .040, .036)], B, n=14, k=3); g.cyl((.90, .26, 1.03), (.945, .26, 1.03), .065, 'negro', n=26, bev=.01); g.cyl((.41, .26, .90), (.41, .26, .82), .005, 'cromo', n=8); g.cyl((.425, .26, .90), (.425, .26, .815), .004, 'cromo', n=8); g.box(.395, .235, .808, .035, .045, .006, 'cromo', .002)
    g.cyl((1.02, .47, .775), (1.02, .47, 1.50), .008, 'cromo', n=8); g.cyl((.86, .47, 1.48), (1.14, .47, 1.48), .006, 'cromo', n=8)
    for x, m in ((.92, 'tela_azul'), (1.10, 'tela_roja')): g.cyl((x, .47, .79), (x, .47, .80), .06, 'negro', n=18); g.cyl((x, .47, .80), (x, .47, .97), .045, m, r2=.022, n=18); g.tube([(x, .47, .97), (x, .47, 1.48), (.75, .30, 1.12), (.45, .25, 1.05)], .0012, 'blanco', 4, 3)
    if guarda: g.tube([(.38, .20, .92), (.375, .185, .84), (.41, .175, .822), (.445, .185, .84), (.44, .20, .92)], .003, 'cromo', 6, 4); g.box(.365, .165, .87, .09, .003, .09, 'vidrio', 0)
    if luz: g.tube([(.62, .33, 1.08), (.60, .30, 1.30), (.48, .22, 1.28)], .007, 'negro', 7, 4); g.lathe((.47, .215, 1.29), (-.2, -.2, -1), [(0, .02), (.05, .045), (.052, .001)], 'amarillo', 16); g.ball((.462, .208, 1.245), .026, 'luz', 12)


def tela_pliegue(g, w=.5, d=.4, mat='tela_azul', n=5):
    for i in range(n): g.box(R.uniform(-.01, .01), R.uniform(-.01, .01), i * .022, w, d, .021, mat if i % 2 == 0 else mat, .008)


def rollo(g, L=1.5, r=.13, mat='tela_azul'):
    g.lathe((0, 0, 0), (1, 0, 0), [(0, .025), (.001, r * .97), (.012, r), (L - .012, r), (L - .001, r * .97), (L, .025)], mat, 28); g.cyl((-.03, 0, 0), (L + .03, 0, 0), .024, 'carton', n=14)
    for x in (-.0015, L + .0015):
        for q in range(3): g.lathe((x, 0, 0), (1, 0, 0), [(0, r * (.35 + q * .22)), (.001, r * (.38 + q * .22))], 'blanco', 24, False)


def mesa_corte(g, L=3.6, d=1.5):
    g.box(0, 0, .86, L, d, .04, 'madera_clara', .006)
    for x in (.1, L / 2 - .03, L - .16): [g.box(x, y, 0, .06, .06, .86, 'gris_claro', .005) for y in (.1, d - .16)]; g.box(x, .1, .2, .06, d - .2, .05, 'gris_claro', .004)
    g.box(.1, .12, .24, L - .2, d - .24, .02, 'melamina', .003)


def cortadora(g, guarda=False):
    g.box(-.09, -.14, 0, .18, .26, .012, 'cromo', .004); g.box(-.022, .02, .012, .044, .06, .26, 'cromo', .008); g.box(-.0015, -.02, .012, .003, .035, .25, 'acero', 0); g.cyl((0, .03, .27), (0, .03, .44), .075, 'gris_oscuro', n=24, bev=.015); g.cyl((0, .03, .44), (0, .03, .47), .05, 'rojo', n=20, bev=.01)
    g.tube([(0, .10, .26), (0, .19, .27), (0, .20, .20), (0, .10, .14)], .014, 'negro', 8, 4)
    if guarda: g.box(-.028, -.062, .06, .056, .006, .20, 'amarillo', .002); g.box(-.028, -.062, .06, .004, .045, .20, 'amarillo', .001); g.box(.024, -.062, .06, .004, .045, .20, 'amarillo', .001)


def plancha_vapor(g, protegida=False):
    g.box(0, 0, .80, 1.4, .7, .06, 'tela_crema', .02); g.box(.04, .04, .74, 1.32, .62, .06, 'gris', .008)
    for x in (.12, 1.22): [g.box(x, y, 0, .06, .06, .74, 'gris', .005) for y in (.10, .54)]
    g.box(.1, .12, .2, 1.2, .46, .02, 'gris', .003)
    with g.at(0, .33, 0): g.prism([(.30, -.09), (.50, -.07), (.60, 0), (.50, .07), (.30, .09)], .862, .885, 'cromo', 'z'); g.prism([(.31, -.075), (.48, -.055), (.56, 0), (.48, .055), (.31, .075)], .885, .935, 'negro', 'z'); g.tube([(.34, 0, .93), (.34, 0, 1.0), (.46, 0, 1.01), (.50, 0, .94)], .015, 'cuero', 8, 4)
    g.tube([(.31, .33, .93), (.18, .36, 1.05), (.10, .55, 1.0), (.16, .72, .60), (.3, .85, .42)], .010, 'tela_gris' if protegida else 'goma', 8, 5)
    if protegida: g.box(.78, .20, .862, .30, .26, .012, 'goma', .004); g.tube([(.80, .22, .874), (.80, .22, .95), (1.06, .22, .95), (1.06, .22, .874)], .006, 'cromo', 6, 3)


def caldera(g, aislada=False):
    g.lathe((0, 0, .12), (0, 0, 1), [(0, .20), (.02, .25), (.95, .25), (1.02, .20), (1.05, .001)], 'gris_claro' if aislada else 'cobre', 30, False)
    for a in (45, 135, 225, 315): c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); g.cyl((c * .19, s * .19, 0), (c * .19, s * .19, .16), .02, 'hierro', n=8)
    if aislada: [g.lathe((0, 0, z), (0, 0, 1), [(0, .254), (.02, .254)], 'acero', 30, False) for z in (.3, .6, .9)]
    g.cyl((0, 0, 1.15), (0, 0, 1.35), .02, 'cobre', n=12); g.cyl((0, -.02, 1.32), (0, -.06, 1.32), .05, 'cromo', n=18); g.quad((0, -.0615, 1.32), .088, .088, 'd_manometro'); g.cyl((.10, 0, 1.13), (.10, 0, 1.28), .018, 'cobre', n=10); g.box(.07, -.01, 1.27, .10, .02, .015, 'rojo', .003); g.box(-.13, -.30, .35, .26, .08, .30, 'azul', .01); g.quad((0, -.3015, .52), .16, .10, 'd_cnc')


def perchero(g, L=1.5, n=13):
    for x in (0, L): g.cyl((x, 0, .06), (x, 0, 1.6), .016, 'cromo', n=10); g.box(x - .02, -.28, .05, .04, .56, .03, 'gris_oscuro', .005); [g.cyl((x - .012, y, .028), (x + .012, y, .028), .028, 'goma', n=12) for y in (-.25, .25)]
    g.cyl((0, 0, 1.6), (L, 0, 1.6), .016, 'cromo', n=10)
    for i in range(n):
        x = .08 + i * (L - .16) / (n - 1); m = ('tela_azul', 'tela_roja', 'tela_crema', 'tela_verde', 'tela_mostaza')[i % 5]
        g.tube([(x, 0, 1.62), (x, .02, 1.58), (x, 0, 1.54)], .003, 'cromo', 5, 2); g.loft([(x, 0, 1.54, .015, .04), (x, 0, 1.49, .022, .20), (x, 0, 1.30, .026, .20), (x, 0, 1.05, .024, .19), (x, 0, .82, .020, .20)], m, n=12, k=2)


def ducto(g, pts, r=.12, mat='chapa'):
    g.tube(pts, r, mat, 20, 5)


def estante_telas(g, L=2.0, h=2.0, d=.6, niveles=4):
    for x in (0, L - .05): [g.box(x, y, 0, .05, .05, h, 'gris', .004) for y in (0, d - .05)]
    ms = ['tela_azul', 'tela_roja', 'tela_crema', 'tela_verde', 'tela_mostaza', 'tela_gris']
    for k in range(niveles):
        z = .12 + k * (h - .2) / (niveles - .35); g.box(0, 0, z, L, d, .03, 'melamina', .004)
        for i in range(4):
            with g.at(.08, .09 + i * .14, z + .095): rollo(g, L - .18, .062, ms[(i + k * 2) % 6])
