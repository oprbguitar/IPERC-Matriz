"""Ambientes 3D del simulador. Uso:
blender -b --python scripts/blender/escenas.py -- <escena> <carpeta_salida> [res] [spp]
Regla de un grupo dinámico: «+c» visible con el control c aplicado, «-c» sin aplicar, «|» alternativas.
"""
import os, sys, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib3d import Scene3D, V
from muebles import *

ROT = {'N': 0, 'E': -90, 'W': 90, 'S': 180}
CARA = {'N': '-y', 'E': '-x', 'W': '+x', 'S': '+y'}


def muro(S, g, k, u, z=0, d=0):
    """Contexto pegado a un muro; u se mide de oeste a este (N/S) o de sur a norte (E/W)."""
    return g.at(*{'N': (u, S.D - d, z), 'S': (u, d, z), 'E': (S.W - d, u, z), 'W': (d, u, z)}[k], rz=ROT[k])


def senal(S, sid, k, u, z, size=.3, rule=None):
    d = .015
    c = {'N': (u, S.D - d, z), 'S': (u, d, z), 'E': (S.W - d, u, z), 'W': (d, u, z)}[k]
    S.sign(sid, c, size, CARA[k], rule, k)


def cartel(S, g, k, u, z, w, h, mat, marco='aluminio'):
    with muro(S, g, k, u, z):
        g.box(-w / 2, -.02, -h / 2, w, .02, h, marco, .004)
        g.quad((0, -.0215, 0), w - .04, h - .04, mat)


def franja(g, x0, y0, x1, y1, mat='pintura_amarilla', w=.10, z=.003):
    dx, dy = x1 - x0, y1 - y0
    L = math.hypot(dx, dy)
    nx, ny = -dy / L * w / 2, dx / L * w / 2
    g.poly([(x0 - nx, y0 - ny), (x1 - nx, y1 - ny), (x1 + nx, y1 + ny), (x0 + nx, y0 + ny)], z, mat)


def mancha(g, x, y, r, mat, n=30, z=.004, sx=1):
    ph = [R.uniform(0, 6) for _ in range(3)]
    g.poly([(x + sx * r * math.cos(t) * k, y + r * math.sin(t) * k) for t in [2 * math.pi * i / n for i in range(n)] for k in [1 + .16 * math.sin(2 * t + ph[0]) + .10 * math.sin(3 * t + ph[1]) + .05 * math.sin(5 * t + ph[2])]], z, mat)


# ---------------------------------------------------------------- oficina
def oficina():
    S = Scene3D('oficina', 10, 8, 2.9)
    st = S.st
    S.room('piso_oficina', 'pared_blanca', {'W': [(.9, 3.3, .95, 2.35), (4.3, 6.7, .95, 2.35)], 'N': [(8.05, 9.25, 0, 2.12)]}, (1.0, 'pared_azul'))
    for u in (3.3, 6.7):
        with muro(S, S.wp['W'], 'W', u - 2.4, .95): ventana(S.wp['W'], 2.4, 1.4, 3)
    for rule, baja in (('-luz-persiana', .16), ('+luz-persiana', .80)):
        g = S.dyn(rule, 'W')
        for u in (.9, 4.3):
            with muro(S, g, 'W', u, .95): persiana(g, 2.4, 1.4, baja)
    n = S.wp['N']
    with muro(S, n, 'N', 8.1): puerta(n, 1.1, 2.06, 'verde', barra=True, vidrio=True)
    cartel(S, n, 'N', 4.05, 1.65, 1.9, 1.05, 'd_pizarra')
    with muro(S, n, 'N', 5.75, 2.35): n.cyl((0, 0, 0), (0, -.04, 0), .17, 'negro', n=32); n.quad((0, -.0415, 0), .31, .31, 'd_reloj')
    for u in (3.0, 5.2):
        with muro(S, n, 'N', u, .35): tomacorriente(n)
    e = S.wp['E']
    cartel(S, e, 'E', 5.3, 1.6, 1.1, .8, 'd_afiche', 'madera_oscura'); cartel(S, e, 'E', 4.1, 1.6, .55, .75, 'd_procedimiento')
    with muro(S, e, 'E', 2.4, 1.2): tablero_electrico(e, .42, .55)
    senal(S, 'riesgo-electrico', 'E', 2.19, 2.0, .24)
    # luminarias
    for rule, led in (('-luz-led', False), ('+luz-led', True)):
        g = S.dyn(rule)
        for x in (1.6, 4.5, 7.4):
            for y in (2.2, 5.2):
                with g.at(x, y, 2.45): luminaria(g, 1.4, led, .45)
    for x in (2.3, 5.2, 8.1):
        for y in (2.2, 5.2): S.area((x, y, 2.40), 1.4, .3, 46)
    # muebles fijos
    with st.at(.55, 7.38): archivador(st)
    with st.at(1.55, 7.38): archivador(st)
    with st.at(6.45, .06, rz=0):
        st.box(0, 0, 0, 1.6, .42, .8, 'melamina', .008); [st.box(.01 + i * .53, .415, .03, .52, .02, .74, 'madera_clara', .004) for i in range(3)]
        with st.at(.35, .22, .8): st.box(-.13, -.15, 0, .26, .3, .3, 'negro', .02); st.cyl((0, 0, .3), (0, 0, .34), .09, 'cromo', n=20)
        for i in range(5): st.cyl((.75 + i * .09, .2, .8), (.75 + i * .09, .2, .89), .035, 'blanco', n=14)
    with st.at(9.35, 1.0, rz=-90): dispensador(st)
    with st.at(9.3, 3.35, rz=-90): impresora(st)
    with st.at(.5, 7.0): pass
    with st.at(.45, .45): planta(st, 1.25)
    with st.at(9.5, 6.6): planta(st, 1.1)
    with st.at(9.45, 4.55): tacho(st, 'verde'); 
    with st.at(9.45, 4.95): tacho(st, 'azul')
    # puesto A: ergonomía (centro)
    with st.at(4.1, 2.75): escritorio(st, 1.6, .75)
    with st.at(4.1, 2.75, .738):
        with st.at(.62, .27): teclado(st)
        with st.at(1.38, .45): st.box(-.1, -.14, 0, .21, .29, .03, 'papel', .002); st.box(-.09, -.13, .03, .2, .28, .02, 'celeste', .003)
        with st.at(.14, .5): st.cyl((0, 0, 0), (0, 0, .1), .04, 'negro', n=16); [st.cyl((q * .012, .005 * q, .01), (q * .024, .012 * q, .17), .004, m, n=6) for q, m in ((-1, 'rojo'), (0, 'azul'), (1, 'amarillo'))]
    g = S.dyn('-erg-soporte')
    with g.at(4.72, 3.05, .738): monitor(g, .30, 'd_pantalla')
    g = S.dyn('+erg-soporte')
    with g.at(4.72, 3.22, .738): monitor(g, .47, 'd_pantalla', True)
    g = S.dyn('-erg-silla')
    with g.at(4.72, 2.28, rz=0): silla_fija(g, 'tela_gris')
    with g.at(4.72, 2.30, -.03): persona(g, 'encorvado', arriba='celeste', abajo='tela_gris')
    g.shadow(4.72, 2.35, .9, 1.0)
    g = S.dyn('+erg-silla')
    with g.at(4.72, 2.30): silla_ergonomica(g)
    with g.at(4.72, 2.24, -.02): persona(g, 'sentado', arriba='celeste', abajo='tela_gris')
    g.shadow(4.72, 2.35, 1.0, 1.0)
    g = S.dyn('+erg-pausas', 'E'); cartel(S, g, 'E', 6.1, 1.6, .42, .58, 'd_procedimiento', 'verde')
    # puesto B: reflejo de la ventana
    for rule, x, y, rz in (('-luz-reubicar', 1.25, 3.05, -90), ('+luz-reubicar', .75, 2.55, 0)):
        g = S.dyn(rule)
        with g.at(x, y, rz=rz):
            escritorio(g, 1.5, .75)
            with g.at(.62, .27, .738): teclado(g)
            with g.at(.62, .46, .738):
                monitor(g, .44, 'd_pantalla2')
                if rz: g.quad((.04, -.004, .47), .36, .20, 'deslumbre')
            with g.at(.62, -.42): silla_ergonomica(g, 'tela_azul')
            with g.at(.62, -.48, -.02): persona(g, 'sentado', piel='piel_b', arriba='camisa', abajo='negro', mujer=True)
            g.shadow(.7, .1, 1.9, 1.7)
    # puesto C: regleta sobrecargada
    with st.at(7.1, 2.75): escritorio(st, 1.5, .75)
    with st.at(7.1, 2.75, .738):
        with st.at(.6, .27): teclado(st)
        with st.at(.6, .46): monitor(st, .44, 'd_pantalla')
        with st.at(1.25, .5): st.box(-.1, -.1, 0, .22, .16, .10, 'negro', .02)
    with st.at(7.7, 2.05, rz=25): silla_ergonomica(st)
    g = S.dyn('-reg-retirar')
    for i, (x, y, r) in enumerate(((7.35, 3.85, 8), (7.8, 3.98, -14))):
        with g.at(x, y, .02, rz=r):
            g.box(0, -.03, 0, .38, .06, .04, 'blanco', .008)
            for k in range(5):
                g.box(.03 + k * .07, -.026, .04, .045, .05, .05, ('negro', 'blanco', 'negro', 'gris_oscuro', 'negro')[k], .006)
                g.tube([(.05 + k * .07, 0, .09), (.05 + k * .07, -.05 - k * .03, .16), (.1 + k * .09 - .2, -.28 - k * .05, .02), (.0 + k * .1 - .1, -.45, .02)], .0045, 'negro', 6, 5)
    g.tube([(7.75, 3.9, .035), (7.78, 3.96, .06), (7.82, 3.97, .035)], .005, 'blanco', 6, 4); g.tube([(8.2, 3.9, .03), (8.7, 4.3, .012), (9.3, 3.9, .012), (9.95, 4.2, .02), (9.98, 4.2, .3)], .006, 'blanco', 7, 8)
    g.shadow(7.8, 3.8, 1.2, .7)
    with muro(S, S.wp['E'], 'E', 4.2, .32): tomacorriente(S.wp['E'])
    g = S.dyn('+reg-retirar')
    g.box(7.1, 3.50, .30, 1.5, .05, .09, 'aluminio', .006)
    for i in range(4):
        with g.at(7.35 + i * .3, 3.50, .345): tomacorriente(g)
    g.box(8.6, 3.50, .0, .05, .05, .39, 'aluminio', .004)
    g = S.dyn('+reg-dif', 'E')
    with muro(S, g, 'E', 2.9, 1.35): g.box(0, -.09, 0, .22, .09, .28, 'blanco', .008); g.box(.03, -.098, .07, .16, .012, .14, 'gris_oscuro', .004); g.box(.05, -.112, .11, .03, .02, .05, 'azul', .004); g.box(.12, -.105, .12, .04, .01, .03, 'amarillo', .002)
    S.sign('riesgo-electrico', (7.85, 3.497, .56), .16, '+y', '+reg-adm')
    # cable en el pasillo
    g = S.dyn('-cab-reubicar -cab-canaleta')
    g.tube([(4.9, 3.42, .5), (4.95, 3.55, .06), (5.35, 3.9, .012), (4.6, 4.5, .012), (5.5, 5.0, .014), (4.7, 5.6, .012), (5.35, 6.3, .012), (5.0, 7.2, .012), (5.2, 7.9, .04), (5.2, 7.96, .33)], .009, 'negro', 9, 10)
    g.tube([(5.0, 3.42, .5), (5.05, 3.6, .04), (5.0, 4.0, .012), (5.4, 4.6, .024), (4.8, 5.2, .012), (5.4, 5.9, .012), (4.85, 6.7, .012), (5.25, 7.7, .012), (5.24, 7.96, .33)], .007, 'azul', 8, 10)
    g = S.dyn('+cab-canaleta -cab-reubicar')
    g.prism([(4.93, 0), (5.21, 0), (5.13, .022), (5.01, .022)], 3.5, 7.9, 'rayas'); g.box(5.12, 7.93, 0, .06, .05, .36, 'gris_claro', .004)
    g = S.dyn('+cab-reubicar')
    g.box(5.0, 3.42, .55, .06, .05, 2.35, 'aluminio', .005); g.box(5.0, 3.42, 2.55, .06, 4.55, .05, 'aluminio', .004); g.box(5.0, 7.94, .36, .06, .05, 2.2, 'aluminio', .005)
    g = S.dyn('+cab-orden')
    with g.at(4.35, 3.36, .52): g.box(0, 0, 0, 1.05, .14, .012, 'gris_oscuro', .003); g.box(0, .135, 0, 1.05, .008, .09, 'gris_oscuro', .002); [g.box(.12 + i * .2, .02, .02, .02, .1, .05, 'amarillo', .003) for i in range(5)]
    g = S.dyn('-cab-reubicar -cab-canaleta|+cab-canaleta -cab-reubicar|+cab-reubicar')
    with g.at(5.55, 5.2, rz=178): persona(g, 'camina', piel='piel_b', arriba='camisa_b', abajo='jean')
    g.shadow(5.55, 5.2, .8, .9)
    # archivador con cajas en altura
    for rule, ab in (('-arch-bloqueo', (2, 3)), ('+arch-bloqueo', (3,))):
        g = S.dyn(rule)
        with g.at(1.05, 7.38): archivador(g, ab)
    g = S.dyn('-arch-altura')
    for x, y, z, w, h, r in ((.55, 7.42, 1.32, .45, .32, 4), (1.06, 7.36, 1.32, .5, .34, -7), (1.1, 7.32, 1.66, .42, .28, 11), (1.6, 7.4, 1.32, .4, .3, 3), (.6, 7.38, 1.64, .38, .26, -6)):
        with g.at(x, y, z, rz=r): caja(g, w, .4, h)
    g = S.dyn('+arch-altura')
    with g.at(2.35, 7.45):
        for x in (0, .86): [g.box(x, y, 0, .04, .04, 1.1, 'gris', .004) for y in (0, .46)]
        for z in (.1, .55, 1.0): g.box(0, 0, z, .9, .5, .025, 'gris', .003)
        for x, z, w in ((.06, .125, .4), (.48, .125, .36), (.1, .575, .42)):
            with g.at(x, .05, z): caja(g, w, .4, .30)
    g = S.dyn('+arch-admin', 'N'); cartel(S, g, 'N', 1.35, 2.15, .4, .55, 'd_procedimiento', 'azul')
    # salida
    g = S.dyn('-sal-retirar')
    for x, y, z, r in ((7.95, 7.15, 0, 9), (8.45, 7.25, 0, -6), (8.0, 7.2, .34, -4), (8.75, 6.75, 0, 20)):
        with g.at(x, y, z, rz=r): caja(g, .46, .42, .34)
    with g.at(9.15, 7.2, rz=150): silla_fija(g, 'naranja')
    g.shadow(8.5, 7.2, 1.6, 1.2)
    senal(S, 'salida', 'N', 8.65, 2.42, .5, '+sal-puerta|-sal-puerta')
    g = S.dyn('+sal-puerta', 'N')
    with muro(S, g, 'N', 8.35, 2.62): g.box(0, -.09, 0, .6, .09, .14, 'blanco', .01); [g.cyl((x, -.09, .06), (x, -.15, .04), .05, 'luz', n=18) for x in (.14, .46)]
    g = S.dyn('+sal-demarcar')
    for x in (7.95, 9.35): franja(g, x, 4.6, x, 7.95, 'pintura_verde')
    for y in (4.9, 5.7, 6.5): g.poly([(8.65, y + .5), (8.40, y + .2), (8.56, y + .2), (8.56, y), (8.74, y), (8.74, y + .2), (8.90, y + .2)], .004, 'pintura_verde')
    # extintor
    with muro(S, n, 'N', 6.75, .75, .10): extintor(n)
    g = S.dyn('-ext-despejar')
    with g.at(6.4, 7.0, rz=5): caja(g, .55, .45, .5)
    with g.at(6.5, 7.05, .5, rz=-8): caja(g, .45, .4, .36)
    with g.at(7.05, 7.0, rz=-12): caja(g, .4, .4, .42)
    g.shadow(6.85, 7.2, 1.3, .9)
    senal(S, 'extintor', 'N', 6.75, 1.72, .3, '+ext-senal')
    g = S.dyn('+ext-senal'); [franja(g, *q, 'pintura_roja', .06) for q in ((6.35, 7.25, 7.15, 7.25), (6.35, 7.25, 6.35, 7.97), (7.15, 7.25, 7.15, 7.97))]
    g = S.dyn('+ext-insp', 'N')
    with muro(S, g, 'N', 6.75, .75, .10): g.tube([(.02, -.05, .52), (.06, -.09, .44)], .002, 'blanco', 5, 2); g.quad((.07, -.095, .36), .10, .15, 'd_tarjeta')
    for hid, c, cam in (('cable', (5.0, 5.0, .15), (7.6, 1.8, 2.7)), ('regleta', (7.85, 3.85, .15), (9.4, 6.4, 1.9)), ('ergonomia', (4.72, 2.4, 1.25), (7.0, .9, 1.9)), ('archivador', (1.3, 7.4, 1.7), (3.6, 4.6, 2.3)), ('salida', (8.65, 7.6, 1.2), (7.0, 4.0, 2.3)), ('extintor', (6.75, 7.8, 1.1), (5.6, 5.2, 1.8)), ('luz', (1.5, 2.9, 1.35), (4.0, .8, 2.3))): S.hz(hid, c, cam)
    S.sun((52, 0, -78), 2.2)
    return S


# ---------------------------------------------------------------- almacén
def almacen():
    S = Scene3D('almacen', 16, 12, 6.2)
    st = S.st
    S.room('piso_concreto', 'chapa', {'E': [(1.6, 4.8, 0, 4.0), (6.6, 9.8, 0, 4.0)], 'N': [(14.2, 15.3, 0, 2.12)]}, (1.6, 'pared_bloque'))
    e = S.wp['E']
    with muro(S, e, 'E', 4.8): cortina(e, 3.2, 4.0, .75)
    with muro(S, e, 'E', 9.8): cortina(e, 3.2, 4.0, 0)
    e.quad((S.W + 1.2, 3.2, 1.6), 5, 3.6, 'cielo', '-x')
    st.box(16.0, 1.2, -.18, 1.1, 4.0, .175, 'losa', .01)
    n = S.wp['N']
    with muro(S, n, 'N', 14.25): puerta(n, 1.0, 2.06, 'rojo', barra=True)
    with muro(S, n, 'N', 11.0, .7): gabinete_manguera(n)
    for x in (.12, 5.4, 10.7, 15.88):
        with st.at(x, 11.8): columna_h(st, 5.9)
    for y in (11.7,): st.box(0, y, 5.86, 16, .14, .03, 'gris', 0); st.box(0, y, 6.12, 16, .14, .03, 'gris', 0); st.box(0, y + .06, 5.89, 16, .02, .23, 'gris', 0)
    for x in (3, 8, 13):
        for y in (3.07, 7.6 if x != 13 else 6.07):
            with st.at(x, y, 5.0): campana(st, .85)
            S.area((x, y, 4.95), .9, .9, 330)
    # racks
    ms = [None, 'azul_tambor']
    def rack(y, vig):
        for i in range(4):
            with st.at(.9 + i * 2.75, y): bastidor(st, 1.0, 4.6)
        for i in range(3):
            for z in (1.45, 2.95):
                for q, r in ((y - .01, 0), (y + 1.01, 180)):
                    with st.at(.99 + i * 2.75 + (2.66 if r else 0), q, z, rz=r): viga(st, 2.66)
                for k in range(9): st.box(1.05 + i * 2.75 + k * .3, y + .02, z + .10, .1, .96, .018, 'madera_tosca', 0)
            for j in range(2):
                for z in (0, 1.575, 3.075):
                    if y < 6 and i == 1 and z > 3: continue
                    if (i, j, z > 3) == (2, 1, True) and y > 6: continue
                    with st.at(1.13 + i * 2.75 + j * 1.27, y, z): carga(st, 1.15, 1.0, R.choice([2, 3]), .32, .0, R.random() < .5, b=0)
    rack(9.7, 0); rack(5.1, 0)
    g = S.dyn('-est-carga')
    for j in range(2):
        with g.at(3.92 + j * 1.27, 5.02, 3.075, rz=(-3, 5)[j]): carga(g, 1.15, 1.0, 4, .36, .05)
    g = S.dyn('+est-carga')
    for j in range(2):
        with g.at(3.88 + j * 1.27, 5.1, 3.075): carga(g, 1.15, 1.0, 2, .32, 0, True)
    g = S.dyn('+est-anclaje')
    for i in range(4):
        for y in (5.1, 9.7):
            with g.at(.9 + i * 2.75, y): ancla(g)
        with g.at(.9 + i * 2.75, 5.0): protector(g)
    g = S.dyn('+est-rotulo')
    for i in range(3): g.box(1.9 + i * 2.75, 5.06, 1.46, .7, .012, .26, 'blanco', .003); g.quad((2.25 + i * 2.75, 5.052, 1.59), .66, .23, 'd_carga')
    # montacargas y peatón
    with st.at(12.1, 6.2, rz=8): montacargas(st)
    with st.at(11.98, 7.13, .12, rz=8):
        with st.at(-.6, 0): carga(st, 1.2, 1.0, 3, .3, 0, True)
    for rule, ch, cs in (('-mon-epp', False, None), ('+mon-epp', True, 'blanco')):
        for r2, x, y, rz in (('-mon-barrera', 10.3, 7.7, -70), ('+mon-barrera', 9.95, 4.0, 90)):
            g = S.dyn(rule + ' ' + r2)
            with g.at(x, y, rz=rz): persona(g, 'camina', piel='piel_b', arriba='camisa_b', abajo='jean', chaleco=ch, casco=cs)
            g.shadow(x, y, .9, .8)
    g = S.dyn('+mon-barrera')
    with g.at(9.7, 4.55, rz=0): baranda(g, 1.6)
    with g.at(9.55, 6.3, rz=90): baranda(g, 3.2)
    with g.at(9.6, 4.6): bolardo(g)
    for y in (3.35, 4.45): franja(g, 1.0, y, 11.2, y, 'pintura_verde')
    for i in range(6): g.box(11.35 + i * .5, 3.2, .001, .28, 1.4, .003, 'blanco', 0)
    g = S.dyn('+mon-adm', 'N')
    with muro(S, g, 'N', 12.7, 2.9): g.cyl((0, 0, 0), (0, -.3, 0), .02, 'gris', n=8); g.ball((0, -.34, 0), .30, 'cromo', 26, (1, .28, 1)); g.lathe((0, -.33, 0), (0, 1, 0), [(0, .31), (.03, .32), (.05, .30)], 'naranja', 26, False)
    senal(S, 'montacargas', 'N', 13.4, 2.4, .5, '+mon-adm')
    # carga manual
    for r1, pose in (('-man-adm', 'levanta'), ('+man-adm', 'agachado')):
        for r2, gu in (('-man-epp', None), ('+man-epp', 'cuero')):
            g = S.dyn(r1 + ' ' + r2 + ' -man-ayuda')
            with g.at(3.0, 1.35, rz=0):
                persona(g, pose, arriba='azul', abajo='jean', guantes=gu, chaleco=True)
                with g.at(-.24, .38 if pose == 'levanta' else .36, .36 if pose == 'levanta' else .48): caja(g, .48, .34, .32)
            g.shadow(3.0, 1.55, 1.1, 1.3)
    for r2, gu in (('-man-epp', None), ('+man-epp', 'cuero')):
        g = S.dyn('+man-ayuda ' + r2)
        with g.at(2.4, 1.3, rz=0):
            with g.at(0, .55): transpaleta(g)
            with g.at(-.55, .72, .11): carga(g, 1.1, 1.0, 2, .3)
            with g.at(0, -.32): persona(g, 'empuja', arriba='azul', abajo='jean', guantes=gu, chaleco=True)
        g.shadow(2.4, 1.7, 1.4, 2.6)
    with st.at(4.3, .9): carga(st, 1.2, 1.0, 2, .32)
    for x, y, r in ((3.75, 2.2, 14), (1.1, 1.0, -8), (1.2, 1.6, 20)):
        with st.at(x, y, rz=r): caja(st, .48, .36, .32)
    # apilamiento
    g = S.dyn('-api-altura')
    with g.at(7.0, 1.0, rz=2): carga(g, 1.2, 1.0, 7, .33, .13)
    g.shadow(7.6, 1.5, 1.7, 1.5)
    for rule, fi in (('+api-altura -api-film', False), ('+api-altura +api-film', True)):
        g = S.dyn(rule)
        with g.at(7.0, 1.0): carga(g, 1.2, 1.0, 4, .33, 0, fi, fi)
        g.shadow(7.6, 1.5, 1.7, 1.5)
    with st.at(8.55, 1.0): carga(st, 1.2, 1.0, 3, .33, 0, True)
    g = S.dyn('+api-proc'); g.cyl((6.6, 1.0, 0), (6.6, 1.0, 1.7), .02, 'gris', n=10); g.cyl((6.6, 1.0, 0), (6.6, 1.0, .03), .16, 'gris_oscuro', n=20); g.box(6.35, .985, 1.25, .5, .015, .65, 'blanco', .004); g.quad((6.6, 1.0015, 1.575), .46, .6, 'd_procedimiento', '+y')
    # derrame
    g = S.dyn('-der-fuente')
    with g.at(13.6, 10.9): tambor(g)
    with g.at(12.95, 11.1): tambor(g)
    with g.at(13.1, 10.15, .30, rx=90, rz=35): tambor(g, 'azul_tambor')
    g.shadow(13.3, 10.8, 2.0, 1.6)
    mancha(g, 13.0, 9.3, .75, 'aceite', sx=1.4)
    g = S.dyn('+der-fuente')
    with g.at(12.6, 10.45):
        g.box(0, 0, 0, 1.4, 1.35, .26, 'amarillo', .02); g.box(.05, .05, .25, 1.3, 1.25, .02, 'gris_oscuro', .004)
        for x, y in ((.37, .37), (1.03, .37), (.7, .98)):
            with g.at(x, y, .27): tambor(g)
    g.shadow(13.3, 11.1, 1.8, 1.7)
    g = S.dyn('+der-kit')
    with g.at(14.25, 10.35, rz=0): pass
    with g.at(11.95, 11.2): tacho(g, 'amarillo', .28, .8); g.box(-.12, -.31, .35, .24, .02, .24, 'blanco', .004); g.shadow(0, 0, .9, .9)
    for i in range(3): g.cyl((12.2 + i * .02, 10.3 - i * .12, .05), (12.5, 10.25 - i * .12, .05), .05, 'algodon', n=12)
    senal(S, 'riesgo-quimico', 'N', 13.2, 1.9, .4, '+der-senal')
    for r, gu, le in (('-der-epp', None, False), ('+der-epp', 'verde', True)):
        g = S.dyn(r)
        with g.at(14.6, 9.3, rz=70): persona(g, 'pie', arriba='overol', abajo='overol', guantes=gu, lentes=le, mascarilla=le, casco='azul', calzado='negro')
        g.shadow(14.6, 9.3, .8, .7)
    # señalización general
    for sid, k, u, z in (('salida', 'N', 14.75, 2.5), ('ruta-evacuacion', 'E', 5.8, 2.4), ('ruta-evacuacion', 'W', 7.8, 2.4), ('zona-segura', 'W', 3.2, 2.3)): senal(S, sid, k, u, z, .45, '+sen-evac')
    for i, sid in enumerate(('uso-casco', 'uso-chaleco', 'uso-calzado')): senal(S, sid, 'E', 5.35 + i * .42, 1.65, .36, '+sen-epp')
    g = S.dyn('+sen-piso')
    for q in ((.6, 7.0, 9.4, 7.0), (.6, 8.9, 9.4, 8.9), (11.2, .6, 11.2, 5.0), (13.4, 4.9, 13.4, 9.0), (6.6, .6, 10.2, .6), (6.6, 2.3, 10.2, 2.3), (6.6, .6, 6.6, 2.3), (10.2, .6, 10.2, 2.3)): franja(g, *q)
    with muro(S, S.wp['W'], 'W', 4.6, .75, .10): extintor(S.wp['W'])
    senal(S, 'extintor', 'W', 4.6, 1.8, .34)
    with muro(S, S.wp['W'], 'W', 10.8 - .6, 1.2): tablero_electrico(S.wp['W'], .5, .7)
    senal(S, 'riesgo-electrico', 'W', 10.45, 2.2, .3)
    for hid, c, cam in (('estanteria', (5.1, 5.1, 3.7), (8.5, .8, 4.6)), ('montacargas', (11.2, 7.0, 1.4), (14.4, 3.4, 3.4)), ('manual', (2.8, 1.8, 1.0), (6.0, 4.0, 2.4)), ('derrame', (13.2, 10.0, .6), (10.8, 6.9, 2.6)), ('apilamiento', (7.6, 1.5, 2.0), (10.8, 4.2, 2.8)), ('senalizacion', (9.6, 3.9, .8), (13.6, .9, 4.4))): S.hz(hid, c, cam)
    S.sun((50, 0, 72), 1.6)
    return S


# ---------------------------------------------------------------- metalmecánica
def metalmecanica():
    S = Scene3D('metalmecanica', 14, 11, 5.4)
    st = S.st
    S.room('piso_epoxico', 'chapa', {'W': [(1.0, 5.0, 3.1, 4.6), (6.0, 10.0, 3.1, 4.6)], 'E': [(4.0, 7.2, 0, 3.8)]}, (1.8, 'pared_bloque'))
    w, e, n = S.wp['W'], S.wp['E'], S.wp['N']
    for u in (1.0, 6.0):
        with muro(S, w, 'W', u, 3.1): ventana(w, 4.0, 1.5, 4)
    with muro(S, e, 'E', 7.2): cortina(e, 3.2, 3.8, .45)
    e.quad((S.W + 1.0, 5.6, 1.2), 5, 3, 'cielo', '-x')
    for x in (.12, 4.7, 9.3, 13.88):
        with st.at(x, 10.8): columna_h(st, 5.1)
    for x, y in ((3.2, 3.2), (3.2, 7.6), (8.0, 3.2), (8.0, 8.4), (12.0, 3.0), (12.0, 8.4)):
        with st.at(x, y, 4.5): campana(st, .6)
        S.area((x, y, 4.45), .8, .8, 235)
    # torno
    with st.at(2.0, 7.4): torno(st) if False else None
    for r, gd in (('-tor-guarda', False), ('+tor-guarda', True)):
        g = S.dyn(r)
        with g.at(1.7, 7.6): torno(g, gd)
        g.shadow(2.9, 7.95, 2.9, 1.2)
    for r, le in (('-tor-epp', False), ('+tor-epp', True)):
        g = S.dyn(r)
        with g.at(3.0, 7.12): persona(g, 'opera', arriba='overol', abajo='overol', lentes=le, casco='azul' if le else None)
        g.shadow(3.0, 7.15, .8, .7)
    st.box(2.2, 6.75, 0, 1.6, .8, .05, 'madera_tosca', .008)
    g = S.dyn('+tor-loto')
    with g.at(1.95, 7.6, 1.0): g.box(-.02, -.05, -.03, .05, .03, .05, 'rojo', .006); g.tube([(-.01, -.035, .02), (-.01, -.035, .05), (.02, -.035, .05), (.02, -.035, .02)], .004, 'cromo', 6, 3); g.quad((.005, -.055, -.14), .10, .16, 'd_tarjeta')
    cartel(S, g, 'N', 3.0, 1.9, .5, .7, 'd_procedimiento', 'rojo')
    with st.at(.5, 9.95): banco(st, 2.6, .8)
    with st.at(1.0, 10.2, .9): prensa(st)
    for i, m in enumerate(('rojo', 'azul', 'amarillo', 'gris_oscuro')): st.box(1.6 + i * .32, 10.35, .9, .26, .2, .12 + .03 * (i % 2), m, .012)
    with muro(S, n, 'N', 1.7, 1.5):
        n.box(-1.1, -.02, -.3, 2.2, .02, .9, 'gris_claro', .004)
        for i in range(12): n.box(-1.0 + i * .175, -.04, -.2 + .1 * (i % 3), .022, .015, .32 + .05 * (i % 4), 'cromo', .004); n.box(-1.01 + i * .175, -.045, -.22 + .1 * (i % 3), .04, .025, .10, ('rojo', 'amarillo', 'negro')[i % 3], .006)
    # esmeril
    for r, gd in (('-esm-guarda', False), ('+esm-guarda', True)):
        g = S.dyn(r)
        with g.at(6.5, 9.5): esmeril(g, gd)
        g.shadow(6.5, 9.5, .7, .6)
        with g.at(6.73, 9.36, 1.05): chispas(g, 16 if gd else 60, (0, -.55, -.7) if gd else (.1, -1, .25), .3 if gd else .9)
    for r, ca in (('-esm-epp', None), ('+esm-epp', 'facial')):
        g = S.dyn(r)
        with g.at(6.72, 8.92): persona(g, 'opera', piel='piel_b', arriba='azul', abajo='jean', guantes='cuero' if ca else None, careta=ca, orejeras=bool(ca), mandil='cuero' if ca else None)
        g.shadow(6.72, 8.95, .8, .7)
    g = S.dyn('+esm-biombo')
    with g.at(5.5, 8.6, rz=80): biombo(g, 1.7, 1.8, 'tela_verde')
    with g.at(7.8, 8.6, rz=100): biombo(g, 1.7, 1.8, 'tela_verde')
    # soldadura
    with st.at(9.6, 8.6): banco(st, 1.7, .9, .82, 'acero_oscuro', 'gris_oscuro'); st.box(.45, .32, .82, .8, .014, .22, 'acero', .002); st.box(.45, .2, .82, .8, .3, .014, 'acero', .002)
    with st.at(11.75, 9.2, rz=-20): soldadora(st)
    st.tube([(11.65, 8.8, .24), (11.4, 8.4, .02), (10.9, 8.25, .02), (10.6, 8.4, .5), (10.5, 8.85, .98)], .012, 'negro', 8, 7); st.tube([(11.8, 8.8, .24), (11.7, 8.3, .02), (11.2, 8.0, .02), (11.1, 8.7, .3), (11.15, 8.75, .8)], .012, 'negro', 8, 7)
    st.ball((10.42, 8.9, .86), .022, 'arco', 12)
    with st.at(10.42, 8.9, .86): chispas(st, 18, (0, -.4, .5), .4)
    S.area((10.42, 8.85, 1.0), .12, .12, 30, (0, 0, 0), (.7, .85, 1))
    for r, ca in (('-sol-epp', None), ('+sol-epp', 'soldar')):
        g = S.dyn(r)
        with g.at(10.45, 8.32): persona(g, 'opera', arriba='jean' if not ca else 'cuero', abajo='jean', careta=ca, guantes='cuero' if ca else None, mandil='cuero' if ca else None)
        g.shadow(10.45, 8.35, .8, .7)
    g = S.dyn('-sol-extractor')
    for i in range(4): g.loft([(10.42 + .10 * i, 8.95, .95 + i * .05, .03, .03), (10.46 + .08 * i, 9.0, 1.4, .10, .10), (10.38 + .14 * i, 9.0, 1.9, .17, .15), (10.55 + .10 * i, 9.1, 2.5, .10, .1)], 'humo', n=14, k=4, cap=False)
    g = S.dyn('+sol-extractor')
    g.lathe((10.42, 9.12, 1.30), (0, .15, 1), [(0, .30), (.05, .29), (.26, .10), (.30, .09)], 'gris_oscuro', 26, False); g.tube([(10.42, 9.16, 1.58), (10.42, 9.25, 2.0), (10.42, 9.7, 2.5), (10.42, 10.6, 2.7)], .085, 'naranja', 18, 7); g.box(10.12, 10.45, 2.45, .6, .5, .55, 'azul', .03); g.tube([(10.42, 10.7, 3.0), (10.42, 10.75, 4.0), (10.42, 10.75, 5.3)], .14, 'chapa', 20, 3)
    g = S.dyn('+sol-biombo')
    with g.at(9.2, 7.55): biombo(g, 1.9, 1.9)
    with g.at(9.1, 7.7, rz=90): biombo(g, 1.9, 1.9)
    # compresor
    with st.at(12.6, 2.0, rz=90): compresor(st)
    g = S.dyn('+rui-encierro')
    for q in ((11.95, 1.15, .06, 1.75), (13.2, 1.15, .06, 1.75)): g.box(q[0], q[1], 0, q[2], q[3], .75, 'azul', .01); g.box(q[0], q[1], .75, q[2], q[3], .75, 'vidrio', 0); g.box(q[0], q[1], 1.48, q[2], q[3], .05, 'azul', .006)
    g.box(11.95, 2.86, 0, 1.31, .06, 1.53, 'azul', .01); g.box(11.95, 1.10, 1.50, 1.31, 1.82, .05, 'azul', .01); g.box(11.95, 1.10, 0, 1.31, .05, 1.5, 'azul', .01); [g.box(12.1 + i * .2, 1.085, .3, .12, .02, .5, 'negro', .003) for i in range(5)]
    g = S.dyn('+rui-rotacion', 'S'); cartel(S, g, 'S', 11.4, 1.7, .5, .7, 'd_procedimiento', 'azul')
    senal(S, 'uso-orejeras', 'S', 12.4, 2.0, .4, '+rui-epp')
    for r, o in (('-rui-epp', False), ('+rui-epp', True)):
        g = S.dyn(r)
        with g.at(10.9, 2.5, rz=-80): persona(g, 'pie', arriba='overol', abajo='overol', casco='blanco', orejeras=o, chaleco=True)
        g.shadow(10.9, 2.5, .8, .7)
    # tablero
    for r, ab in (('-tab-cerrar', True), ('+tab-cerrar', False)):
        g = S.dyn(r, 'W')
        with muro(S, g, 'W', 4.4, .9): tablero_electrico(g, .8, 1.1, ab)
    w.tube([(.08, 4.6, 2.0), (.08, 4.6, 3.6), (.08, 4.6, 5.3)], .03, 'gris', 10, 1); w.tube([(.08, 4.9, 2.0), (.08, 4.9, 5.3)], .03, 'gris', 10, 1)
    g = S.dyn('+tab-loto +tab-cerrar', 'W')
    with muro(S, g, 'W', 4.4, .9): g.box(.72, -.225, .50, .05, .03, .06, 'rojo', .006); g.quad((.745, -.232, .38), .11, .17, 'd_tarjeta')
    g = S.dyn('+tab-loto', 'W'); cartel(S, g, 'W', 3.7, 1.6, .45, .62, 'd_procedimiento', 'rojo')
    senal(S, 'riesgo-electrico', 'W', 4.8, 2.35, .4, '+tab-senal')
    g = S.dyn('+tab-senal'); [franja(g, *q) for q in ((.05, 4.1, 1.1, 4.1), (1.1, 4.1, 1.1, 5.5), (.05, 5.5, 1.1, 5.5))]
    # izaje
    with st.at(4.2, 4.6): polipasto(st, 6.0, 4.3, 1.9)
    for x in (4.3, 10.1): st.box(x - .06, 4.5, 4.5, .12, .2, .9, 'gris', .005)
    for r, m in (('-iza-eslinga', 'tela_crema'), ('+iza-eslinga', 'tela_verde')):
        g = S.dyn(r)
        for x in (-.62, .62):
            g.tube([(7.2, 4.6, 1.90), (7.2 + x, 4.6, 1.52)], .014, m, 7, 1); g.box(7.2 + x - .03, 4.38, 1.18, .06, .45, .35, m, .004)
        if '+' in r: g.box(7.17, 4.55, 1.72, .10, .02, .07, 'azul', .003)
    for i in range(4): st.box(6.1, 4.40 + i * .105, 1.2, 2.2, .10, .30, 'acero', .004)
    for r, c in (('-iza-epp', None), ('+iza-epp', 'amarillo')):
        for r2, x, y in (('-iza-ruta', 6.9, 4.05), ('+iza-ruta', 6.2, 2.4)):
            g = S.dyn(r + ' ' + r2)
            with g.at(x, y, rz=-25 if y < 3 else 80): persona(g, 'pie' if y < 3 else 'camina', piel='piel_b', arriba='azul', abajo='jean', casco=c, chaleco=bool(c), guantes='cuero' if c else None)
            g.shadow(x, y, .8, .8)
    g = S.dyn('+iza-ruta')
    with g.at(5.2, 3.3): baranda(g, 4.2)
    for q in ((5.2, 3.2, 9.4, 3.2), (5.2, 6.0, 9.4, 6.0), (5.2, 3.2, 5.2, 6.0), (9.4, 3.2, 9.4, 6.0)): franja(g, *q, 'rayas', .12)
    S.sign('carga-suspendida', (7.3, 3.262, .78), .34, '-y', '+iza-ruta')
    with st.at(1.2, 1.2): st.box(0, 0, 0, .1, 1.2, .7, 'azul', .008); st.box(2.6, 0, 0, .1, 1.2, .7, 'azul', .008); [st.box(-.4, .05 + i * .14, .7, 3.6, .11, .055 + .02 * (i % 3), 'acero', .003) for i in range(8)]; [st.cyl((-.3, .1 + i * .09, .82), (3.1, .1 + i * .09, .82), .035, 'acero', n=12) for i in range(8)]
    # cilindros
    g = S.dyn('-cil-separar')
    for x, m, t in ((7.4, 'verde', False), (7.72, 'rojo', False), (8.02, 'verde', True)):
        with g.at(x, .55, 0, rx=0, ry=3 if x < 7.5 else -4): botella(g, m, tapa=t)
    with g.at(8.6, .9, .12, rx=-90, rz=60): botella(g, 'gris', tapa=False)
    g.shadow(7.8, .7, 1.5, .8)
    g = S.dyn('+cil-separar')
    for x, m, t in ((7.05, 'verde', True), (7.32, 'verde', True), (8.65, 'rojo', True), (8.92, 'rojo', True)):
        with g.at(x, .3): botella(g, m, tapa=t)
    g.box(7.95, .02, 0, .12, .9, 1.9, 'pared_bloque', .004); g.shadow(7.2, .35, .8, .7); g.shadow(8.8, .35, .8, .7)
    g = S.dyn('+cil-cadena')
    for x in (6.8, 8.4):
        for z in (.55, 1.0): g.box(x, .02, z - .03, .78, .08, .06, 'amarillo', .005); g.tube([(x + .02, .1, z), (x + .1, .45, z - .02), (x + .39, .47, z - .04), (x + .68, .45, z - .02), (x + .76, .1, z)], .010, 'cromo', 6, 5)
    senal(S, 'no-llama', 'S', 7.95, 2.35, .4, '+cil-senal'); senal(S, 'uso-lentes', 'N', 6.5, 2.2, .4); senal(S, 'uso-calzado', 'N', 7.0, 2.2, .4)
    with muro(S, n, 'N', 8.3, .75, .10): extintor(n)
    senal(S, 'extintor', 'N', 8.3, 1.75, .32)
    for hid, c, cam in (('torno', (2.7, 7.8, 1.35), (4.9, 4.9, 2.3)), ('esmeril', (6.7, 9.3, 1.3), (8.6, 6.8, 2.1)), ('soldadura', (10.4, 8.8, 1.2), (12.8, 6.6, 2.3)), ('ruido', (12.6, 2.0, 1.2), (9.6, 4.2, 2.3)), ('tablero', (.3, 4.8, 1.5), (2.9, 3.6, 2.0)), ('izaje', (7.2, 4.6, 1.9), (10.2, 1.2, 3.0)), ('cilindros', (7.9, .5, 1.2), (9.9, 3.2, 2.1))): S.hz(hid, c, cam)
    S.sun((55, 0, -70), 2.0)
    return S


# ---------------------------------------------------------------- confecciones
def confecciones():
    S = Scene3D('confecciones', 14, 10, 4.2)
    st = S.st
    S.room('piso_epoxico', 'pared_blanca', {'W': [(1.0, 4.4, 1.5, 3.3), (5.4, 8.8, 1.5, 3.3)], 'N': [(12.3, 13.5, 0, 2.12)]}, (1.2, 'pared_azul'))
    w, e, n = S.wp['W'], S.wp['E'], S.wp['N']
    for u in (1.0, 5.4):
        with muro(S, w, 'W', u, 1.5): ventana(w, 3.4, 1.8, 4)
    with muro(S, n, 'N', 12.35): puerta(n, 1.1, 2.06, 'verde', barra=True)
    senal(S, 'salida', 'N', 12.9, 2.5, .5)
    for x in (1.6, 4.6, 7.6, 10.6):
        for y in (2.2, 5.0, 7.8):
            with st.at(x, y, 3.1): luminaria(st, 1.6, True, 1.0)
            S.area((x + .8, y + .06, 3.05), 1.6, .3, 62)
    # línea de costura
    telas = ['tela_azul', 'tela_roja', 'tela_mostaza', 'tela_verde', 'tela_crema', 'tela_azul']
    for i, (x, y) in enumerate(((1.0, 3.0), (3.2, 3.0), (5.4, 3.0), (1.0, 5.6), (3.2, 5.6), (5.4, 5.6))):
        foco = (x, y) == (3.2, 3.0); post = (x, y) == (5.4, 3.0)
        if foco:
            for r, gd in (('-agu-guarda', False), ('+agu-guarda', True)):
                for r2, lz in (('-agu-luz', False), ('+agu-luz', True)):
                    g = S.dyn(r + ' ' + r2)
                    with g.at(x, y): maquina_coser(g, gd, lz)
                    g.shadow(x + .6, y + .3, 1.5, .9)
        else:
            with st.at(x, y): maquina_coser(st, True)
        with st.at(x + .02, y + .05, .776): st.box(.0, .02, 0, .36, .34, .012, telas[i], .004); tela_pliegue(st, .3, .25, telas[i], 3)
        with st.at(x + 1.3, y + .1): st.box(0, 0, 0, .42, .42, .5, 'celeste', .02); st.box(.03, .03, .45, .36, .36, .12, telas[(i + 1) % 6], .04)
        if not post:
            with st.at(x + .42, y - .42): silla_ergonomica(st, 'tela_azul')
            with st.at(x + .42, y - .46, -.02): persona(st, 'sentado', piel=('piel', 'piel_b')[i % 2], arriba=('camisa', 'celeste', 'camisa_b')[i % 3], abajo='jean', mujer=i % 3 != 1, mandil=None)
    for r in ('-pos-silla', '+pos-silla'):
        g = S.dyn(r)
        with g.at(5.82, 2.58):
            if r[0] == '-':
                g.box(-.18, -.18, .42, .36, .36, .03, 'madera_tosca', .005); [g.box(a, b, 0, .035, .035, .42, 'madera_tosca', .004) for a in (-.16, .125) for b in (-.16, .125)]; 
                with g.at(0, -.05, -.02): persona(g, 'encorvado', piel='piel_b', arriba='tela_roja', abajo='jean', mujer=True)
            else:
                silla_ergonomica(g, 'tela_gris')
                with g.at(0, -.05, -.02): persona(g, 'sentado', piel='piel_b', arriba='tela_roja', abajo='jean', mujer=True)
        g.shadow(5.82, 2.6, 1.0, 1.0)
    g = S.dyn('+pos-pie')
    with g.at(5.82, 3.05, 0, rx=14): g.box(-.24, -.16, .02, .48, .32, .025, 'goma', .006)
    for x in (5.62, 5.99): g.box(x, 2.92, 0, .03, .28, .06, 'gris', .004)
    g = S.dyn('+pos-pausas', 'S'); cartel(S, g, 'S', 5.9, 1.7, .5, .7, 'd_procedimiento', 'verde')
    g = S.dyn('+agu-proc', 'S'); cartel(S, g, 'S', 3.8, 1.7, .5, .7, 'd_procedimiento', 'rojo')
    # corte
    with st.at(8.2, 5.2): mesa_corte(st, 3.6, 1.5)
    with st.at(8.4, 5.35, .90): [st.box(0, 0, i * .010, 3.1, 1.2, .0095, ('tela_azul', 'tela_crema')[i % 2], 0) for i in range(8)]; st.box(.05, .05, .08, 2.9, 1.1, .002, 'papel', 0)
    for r, gd in (('-cor-guarda', False), ('+cor-guarda', True)):
        g = S.dyn(r)
        with g.at(9.7, 5.55, .98): cortadora(g, gd)
        g.tube([(9.7, 5.6, 1.42), (9.9, 5.9, 1.6), (10.1, 6.0, 2.4), (10.1, 6.0, 4.0)], .008, 'negro', 7, 6)
    for r, gu in (('-cor-guante', None), ('+cor-guante', 'cromo')):
        g = S.dyn(r)
        with g.at(9.72, 5.0): persona(g, 'opera', arriba='azul', abajo='jean', guantes=gu, lentes=bool(gu))
        g.shadow(9.72, 5.0, .8, .7)
    g = S.dyn('+cor-cap'); g.cyl((8.0, 5.0, 0), (8.0, 5.0, 1.5), .02, 'gris', n=10); g.cyl((8.0, 5.0, 0), (8.0, 5.0, .03), .16, 'gris_oscuro', n=20); g.box(7.75, 4.985, 1.1, .5, .015, .65, 'blanco', .004); g.quad((8.0, 4.984, 1.425), .46, .6, 'd_procedimiento')
    with st.at(8.4, 9.3): estante_telas(st, 2.4, 2.2)
    with st.at(11.0, 9.3): st.box(0, 0, 0, .9, .5, 1.9, 'gris_claro', .01); [st.box(.01 + i * .3, -.018, .02, .28, .02, 1.86, 'azul', .004) for i in range(3)]
    # pelusa e incendio
    g = S.dyn('-pel-limpieza')
    for x, y, r in ((1.4, 6.9, .55), (2.6, 7.3, .4), (3.7, 6.8, .6), (4.9, 7.2, .45), (6.2, 6.9, .4)): mancha(g, x, y, r, 'algodon', z=.004, sx=1.3); [g.ball((x + R.uniform(-.4, .4), y + R.uniform(-.3, .3), .03), R.uniform(.03, .08), R.choice(['algodon', 'tela_azul', 'tela_crema']), 8, (1.3, 1, .5)) for _ in range(9)]
    g = S.dyn('+pel-limpieza')
    with g.at(6.9, 7.0): tacho(g, 'verde', .26, .8); g.shadow(0, 0, .8, .8)
    with g.at(7.3, 7.15): g.cyl((0, 0, .1), (.12, .5, 1.4), .013, 'madera_clara', n=8); g.box(-.18, -.05, 0, .36, .07, .12, 'rojo', .01)
    with st.at(4.0, 8.9):
        st.box(0, 0, 0, 1.5, .85, .8, 'carton_b', .01); [st.box(R.uniform(.02, .9), R.uniform(.02, .4), .72 + R.uniform(0, .1), .55, .4, .10, m, .04, rz=R.uniform(-30, 30)) for m in telas]
    with muro(S, n, 'N', 3.2, .32): tomacorriente(n)
    g = S.dyn('+pel-extraccion')
    ducto(g, [(1.0, 7.7, 3.5), (4.0, 7.7, 3.5), (7.2, 7.7, 3.5)], .17); g.box(7.1, 7.35, 3.1, .8, .7, .8, 'azul', .03)
    for x in (1.6, 3.8, 6.0): g.tube([(x, 7.7, 3.4), (x, 7.6, 2.6), (x, 6.6, 1.9)], .075, 'chapa', 16, 5); g.lathe((x, 6.62, 1.92), (0, -.5, -1), [(0, .08), (.16, .19), (.18, .19)], 'gris', 20, False)
    g = S.dyn('+pel-extintor', 'N')
    with muro(S, g, 'N', 6.3, .75, .10): extintor(g)
    senal(S, 'extintor', 'N', 6.3, 1.75, .34, '+pel-extintor'); senal(S, 'no-fumar', 'N', 5.0, 2.3, .4, '+pel-extintor')
    # vapor
    for r, a in (('-vap-aislar', False), ('+vap-aislar', True)):
        g = S.dyn(r)
        with g.at(12.9, 1.0, rz=-90): caldera(g, a)
        g.tube([(12.9, 1.0, 1.35), (12.9, .9, 1.7), (12.4, .8, 1.75), (11.7, .8, 1.5), (11.6, 1.3, .7)], .035 if a else .018, 'algodon' if a else 'cobre', 12, 6); g.shadow(12.9, 1.0, .8, .8)
    for r, a in (('-vap-soporte', False), ('+vap-soporte', True)):
        g = S.dyn(r)
        with g.at(10.3, 1.35): plancha_vapor(g, a)
        g.shadow(11.0, 1.7, 1.7, 1.0)
    with st.at(10.75, 1.0): persona(st, 'opera', piel='piel_b', arriba='celeste', abajo='tela_gris', mujer=True)
    for i in range(2): st.loft([(10.85 + i * .1, 1.72, .95, .02, .02), (10.8 + i * .16, 1.75, 1.15, .05, .05), (10.9 + i * .1, 1.75, 1.45, .03, .03)], 'humo', n=10, k=4, cap=False)
    senal(S, 'uso-guantes', 'E', 1.7, 1.9, .36, '+vap-senal'); senal(S, 'no-paso', 'E', 1.2, 1.9, .36, '+vap-senal')
    g = S.dyn('+vap-senal', 'E'); cartel(S, g, 'E', 2.4, 1.8, .45, .62, 'd_procedimiento', 'rojo')
    with st.at(12.0, 3.4, rz=90): perchero(st, 1.8)
    with st.at(13.2, 3.4, rz=90): perchero(st, 1.8)
    # pasillo
    g = S.dyn('-pas-retirar')
    for x, y, z, r, m in ((12.2, 7.2, .13, 35, 'tela_roja'), (11.9, 7.9, .13, 8, 'tela_mostaza'), (12.1, 8.3, .13, -12, 'tela_verde'), (12.0, 8.1, .36, 4, 'tela_azul')):
        with g.at(x, y, z, rz=r): rollo(g, 1.6, .125, m)
    with g.at(12.0, 6.4, rz=12): caja(g, .6, .45, .45)
    g.shadow(12.8, 7.9, 2.4, 1.8)
    g = S.dyn('+pas-retirar')
    for x in (13.2, 13.9): [g.box(x, y, 0, .05, .05, 1.5, 'azul', .004) for y in (5.6, 7.3)]; 
    for z in (.25, .75, 1.25):
        for y in (5.6, 7.3): g.box(13.2, y, z - .06, .75, .05, .05, 'azul', .004)
        for i in range(2):
            with g.at(13.42 + i * .3, 5.55, z + .125, rz=90): rollo(g, 1.85, .12, telas[int(z * 4 + i) % 6])
    g.shadow(13.55, 6.5, 1.1, 2.2)
    g = S.dyn('+pas-demarcar')
    for q in ((12.15, 2.6, 12.15, 9.9), (13.1, 5.2, 13.1, 9.9)): franja(g, *q, 'pintura_verde')
    for y in (5.6, 7.0, 8.4): g.poly([(12.62, y + .5), (12.37, y + .2), (12.53, y + .2), (12.53, y), (12.71, y), (12.71, y + .2), (12.87, y + .2)], .004, 'pintura_verde')
    senal(S, 'ruta-evacuacion', 'E', 8.2, 2.2, .45, '+pas-senal'); senal(S, 'primeros-auxilios', 'E', 9.0, 2.2, .36, '+pas-senal')
    for hid, c, cam in (('aguja', (3.6, 3.2, 1.15), (5.0, .8, 2.0)), ('corte', (9.7, 5.4, 1.5), (7.4, 3.2, 2.4)), ('pelusa', (3.7, 6.9, .4), (7.6, 9.2, 2.6)), ('postura', (5.8, 2.6, 1.2), (8.2, 1.0, 1.9)), ('vapor', (11.7, 1.4, 1.3), (8.7, 3.4, 2.3)), ('pasillo', (12.6, 7.6, .6), (10.4, 4.0, 2.9))): S.hz(hid, c, cam)
    S.sun((55, 0, -75), 2.0)
    return S


# ---------------------------------------------------------------- señales en 3D
def senal3d():
    S = Scene3D('senal3d', 5.2, 3.6, 3.0)
    st = S.st
    S.room('piso_epoxico', 'pared_blanca', None, (1.15, 'pared_azul'))
    n, e = S.wp['N'], S.wp['E']
    n.box(1.0, 3.555, 1.27, .72, .035, .88, 'aluminio', .008); [n.cyl((x, 3.553, z), (x, 3.546, z), .012, 'cromo', n=12) for x in (1.035, 1.685) for z in (1.305, 2.115)]
    S.sign('@', (1.36, 3.55, 1.71), .64, '-y', None, 'N')
    with n.at(2.6, 3.6, .95): tablero_electrico(n, .8, 1.15)
    n.tube([(3.0, 3.52, 2.1), (3.0, 3.52, 2.95)], .03, 'gris', 10, 1)
    S.sign('@', (3.0, 3.418, 1.65), .34, '-y', None, 'N')
    with st.at(4.25, 2.6): tambor(st)
    S.sign('@', (4.25, 2.29, .43), .26, '-y')
    with st.at(4.25, 3.2): tambor(st, 'rojo')
    st.box(1.0, 1.0, .001, .9, 1.1, .002, 'pintura_amarilla', 0)
    S.sign('@', (1.45, 1.55, .006), .74, '+z')
    st.box(3.05, 1.0, 0, .36, .30, .03, 'goma', .01); st.box(3.05, 1.145, .0, .36, .012, .66, 'amarillo', .008)
    S.sign('@', (3.23, 1.1425, .36), .30, '-y')
    with st.at(.55, 2.6, rz=-150): persona(st, 'pie', arriba='overol', abajo='overol', casco='blanco', chaleco=True, lentes=True)
    with n.at(2.2, 3.5, .6): extintor(n)
    S.area((2.6, 1.6, 2.9), 2.6, 1.6, 150)
    S.area((1.0, .4, 2.8), 1, .6, 40)
    S.hz('marco', (1.36, 3.5, 1.7)); S.hz('tablero', (3.0, 3.4, 1.6)); S.hz('tambor', (4.25, 2.3, .5)); S.hz('piso', (1.45, 1.55, .05)); S.hz('caballete', (3.23, 1.1, .5))
    return S


if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]
    R.seed(7)
    globals()[a[0]]().finish(a[1], int(a[2]) if len(a) > 2 else 2048, int(a[3]) if len(a) > 3 else 160)
