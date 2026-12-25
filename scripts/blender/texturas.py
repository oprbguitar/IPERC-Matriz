"""Texturas repetibles (color + normal) y calcomanías de los ambientes 3D. Uso: python texturas.py <salida>"""
import sys, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
out = sys.argv[1]
N = 512
rng = np.random.default_rng(7)
random.seed(7)

def noise(beta, ax=1, ay=1, n=N):
    f = np.fft.fft2(rng.standard_normal((n, n)))
    k = np.hypot(np.fft.fftfreq(n)[:, None] * ay, np.fft.fftfreq(n)[None] * ax)
    k[0, 0] = 1
    r = np.real(np.fft.ifft2(f / k ** beta))
    r -= r.mean()
    return r / r.std()

def save(name, g, h=None, k=2.0, tint=None):
    g = np.clip(g, 0, 1)
    rgb = np.stack([g] * 3, -1) if tint is None else np.clip(tint, 0, 1)
    Image.fromarray((rgb * 255).astype('u1')).save(f'{out}/{name}.webp', quality=80, method=6)
    if h is not None:
        dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k
        dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k
        n = np.stack([-dx, dy, np.ones_like(h)], -1)
        n /= np.linalg.norm(n, axis=-1, keepdims=True)
        Image.fromarray(((n * .5 + .5) * 255).astype('u1')).save(f'{out}/{name}_n.webp', quality=82, method=6)

y, x = np.mgrid[0:N, 0:N] / N
a, b, c = noise(1.7), noise(.6), noise(1.1)
poros = np.clip(noise(.9) - 2.1, 0, 1)
save('concreto', .88 + a * .035 + b * .018 - poros * .16, c * .05 - poros * .5, .5)
save('yeso', .965 + noise(1.4) * .008, noise(.8) * .1, .35)
g = np.minimum(np.minimum(x, 1 - x), np.minimum(y, 1 - y))
junta = np.clip(g / .004, 0, 1)
save('porcelanato', (.94 + noise(1.8) * .02 + b * .006) * (.72 + .28 * junta), junta * 1.2, .8)

def muro(name, rows, cols, gap, base, var, mk):
    r = np.floor(y * rows)
    xx = (x * cols + (r % 2) * .5) % 1
    yy = (y * rows) % 1
    e = np.minimum(np.minimum(xx, 1 - xx) / cols, np.minimum(yy, 1 - yy) / rows)
    m = np.clip((e - gap) / .004, 0, 1)
    ident = (np.floor(x * cols + (r % 2) * .5) % cols + r * 17).astype(int)
    tab = rng.uniform(-var, var, ident.max() + 1)
    save(name, (base + tab[ident] + b * .02 + a * .02) * m + mk * (1 - m), m * 1.6 + c * .06, .9)
muro('bloque', 8, 4, .0035, .92, .025, .74)
muro('ladrillo', 12, 5, .005, .86, .12, .98)
gr = noise(1.25, 1 / 14, 1)
anillo = np.sin((y * 9 + noise(1.9, 1 / 6, 1) * .35) * 2 * math.pi) * .5
save('madera', .86 + gr * .045 + anillo * .03 + noise(.3, 1 / 20, 1) * .015, gr * .16, .5)
save('cepillado', .9 + noise(.5, 1 / 40, 1) * .03)
on = np.sin(x * N / 512 * 2 * math.pi * 42)
save('carton', .92 + noise(1.0) * .02 + on * .008 + noise(.3, 1 / 8, 1) * .012, on * .12 + b * .05, .5)
u, v = x * 2 * math.pi * 48, y * 2 * math.pi * 48
t = np.where((np.floor(x * 96) + np.floor(y * 96)) % 2 == 0, np.abs(np.sin(u)), np.abs(np.sin(v)))
save('tela', .84 + t * .13 + b * .02 + a * .02, t * .7, .8)
s = ((x + y) * 2 % 1) < .5
save('rayas', None if False else s * 1.0, None, 1, np.stack([np.where(s, .95, .07), np.where(s, .72, .07), np.where(s, .02, .08)], -1))

F = lambda z, bold=True: ImageFont.truetype('arialbd.ttf' if bold else 'arial.ttf', z)
def dec(name, w, h, bg, fn, q=86):
    im = Image.new('RGB', (w, h), bg)
    fn(ImageDraw.Draw(im), im)
    im.save(f'{out}/{name}.webp', quality=q, method=6)

LV = ['#2e9e5b', '#8bc34a', '#f2b705', '#ef7d1a', '#d32f2f']
def pantalla(d, im):
    d.rectangle((0, 0, 512, 34), fill='#0b3f78'); d.text((12, 8), 'Matriz IPERC · Oficina', font=F(16), fill='white')
    d.rectangle((0, 34, 512, 56), fill='#dfe7f2')
    for i, t in enumerate(['Tarea', 'Peligro', 'P', 'S', 'NR', 'Control']): d.text(([12, 110, 230, 262, 296, 350][i], 38), t, font=F(12), fill='#17233c')
    for r in range(11):
        yy = 60 + r * 20; d.rectangle((0, yy, 512, yy + 19), fill='#ffffff' if r % 2 else '#f4f7fb')
        for a0, a1 in ((12, 92), (110, 210), (350, 350 + random.randint(60, 140))): d.rectangle((a0, yy + 6, a1 - random.randint(0, 24), yy + 12), fill='#8b98ab')
        p, s = random.randint(4, 12), random.randint(1, 3); d.text((230, yy + 2), str(p), font=F(12), fill='#17233c'); d.text((264, yy + 2), str(s), font=F(12), fill='#17233c')
        n = p * s; d.rectangle((292, yy + 1, 332, yy + 18), fill=LV[0 if n <= 4 else 1 if n <= 8 else 2 if n <= 16 else 3 if n <= 24 else 4]); d.text((302, yy + 2), str(n), font=F(12), fill='white')
dec('pantalla', 512, 288, 'white', pantalla)
def pantalla2(d, im):
    d.rectangle((0, 0, 512, 34), fill='#0f766e'); d.text((12, 8), 'Indicadores SST', font=F(16), fill='white')
    for i in range(3): d.rounded_rectangle((12 + i * 166, 46, 166 + i * 166, 104), 8, fill='#e8f3f2'); d.text((24 + i * 166, 54), ['IF 4.2', 'IS 38', '96 %'][i], font=F(24), fill='#0f4f4a')
    pts = [(24 + i * 42, 250 - random.randint(10, 110)) for i in range(12)]
    for i in range(12): d.rectangle((14 + i * 42, pts[i][1], 40 + i * 42, 268), fill='#9fd0cb')
    d.line(pts, fill='#d9480f', width=4)
dec('pantalla2', 512, 288, 'white', pantalla2)
def teclado(d, im):
    for r in range(5):
        for k in range(17): d.rounded_rectangle((6 + k * 14.7, 6 + r * 15.5, 18 + k * 14.7, 19 + r * 15.5), 2, fill='#3a3f46')
    d.rounded_rectangle((65, 68, 150, 81), 2, fill='#3a3f46')
dec('teclado', 256, 88, '#15181c', teclado)
def etiqueta(d, im):
    d.rectangle((4, 4, 251, 187), outline='#222', width=2); d.text((14, 12), 'FRÁGIL', font=F(34), fill='#c4161c'); d.text((14, 56), 'PESO: 35 kg', font=F(22), fill='#111'); d.text((14, 84), 'LIMA · PERÚ', font=F(16), fill='#333')
    px = 14
    while px < 236: w = random.choice([2, 2, 3, 5]); d.rectangle((px, 112, px + w, 168), fill='#111'); px += w + random.choice([2, 3, 4])
dec('etiqueta', 256, 192, '#fbfaf5', etiqueta)
def mano(d, im):
    d.ellipse((4, 4, 188, 188), fill='white', outline='#333', width=6)
    for i in range(11):
        t = math.radians(225 - i * 27); d.line((96 + 70 * math.cos(t), 96 - 70 * math.sin(t), 96 + 82 * math.cos(t), 96 - 82 * math.sin(t)), fill='#111' if i < 8 else '#c4161c', width=5)
    t = math.radians(80); d.line((96, 96, 96 + 60 * math.cos(t), 96 - 60 * math.sin(t)), fill='#c4161c', width=5); d.ellipse((88, 88, 104, 104), fill='#222'); d.text((78, 130), 'bar', font=F(18), fill='#222')
dec('manometro', 192, 192, '#c9cdd1', mano)
def reloj(d, im):
    d.ellipse((2, 2, 253, 253), fill='white', outline='#222', width=10)
    for i in range(12):
        t = math.radians(i * 30); d.line((128 + 96 * math.sin(t), 128 - 96 * math.cos(t), 128 + 110 * math.sin(t), 128 - 110 * math.cos(t)), fill='#222', width=6)
    d.line((128, 128, 178, 100), fill='#222', width=9); d.line((128, 128, 128, 40), fill='#222', width=6)
dec('reloj', 256, 256, '#eeebe4', reloj)
def pizarra(d, im):
    d.text((24, 16), 'JERARQUÍA DE CONTROLES', font=F(28), fill='#0b3f78')
    for i, (t, c) in enumerate([('Eliminar', LV[0]), ('Sustituir', '#0f766e'), ('Ingeniería', '#1a56a6'), ('Administrativo', '#7049b5'), ('EPP', '#d97706')]):
        w = 420 - i * 74; d.polygon([(230 - w / 2, 64 + i * 46), (230 + w / 2, 64 + i * 46), (230 + w / 2 - 34, 104 + i * 46), (230 - w / 2 + 34, 104 + i * 46)], fill=c); d.text((230, 84 + i * 46), t, font=F(17), fill='white', anchor='mm')
    for i in range(5): d.line((480, 90 + i * 40, 680 - random.randint(0, 80), 90 + i * 40), fill='#1a56a6' if i % 2 else '#c4161c', width=4); d.rectangle((456, 82 + i * 40, 470, 96 + i * 40), outline='#222', width=2)
dec('pizarra', 720, 320, '#fcfdfd', pizarra)
def afiche(d, im):
    d.rectangle((0, 0, 256, 78), fill='#0b5cad'); d.text((128, 26), 'POLÍTICA', font=F(26), fill='white', anchor='mm'); d.text((128, 56), 'DE SST', font=F(24), fill='white', anchor='mm')
    for i in range(12): d.rectangle((22, 100 + i * 18, 234 - random.randint(0, 60), 106 + i * 18), fill='#9aa6b5')
    d.ellipse((96, 316, 160, 352), outline='#0b5cad', width=4)
dec('afiche', 256, 362, 'white', afiche)
def proc(d, im):
    d.rectangle((0, 0, 256, 60), fill='#17233c'); d.text((128, 30), 'PROCEDIMIENTO', font=F(22), fill='white', anchor='mm')
    for i in range(6): d.ellipse((18, 78 + i * 44, 46, 106 + i * 44), fill='#0f766e'); d.text((32, 92 + i * 44), str(i + 1), font=F(17), fill='white', anchor='mm'); [d.rectangle((58, 82 + i * 44 + k * 12, 236 - random.randint(0, 50), 87 + i * 44 + k * 12), fill='#8b98ab') for k in range(2)]
dec('procedimiento', 256, 350, '#fdfdfb', proc)
def tab(d, im):
    for r in range(2):
        for k in range(6): X, Y = 14 + k * 40, 30 + r * 150; d.rectangle((X, Y, X + 34, Y + 110), fill='#e9ebed', outline='#444', width=2); d.rectangle((X + 9, Y + 36, X + 25, Y + 72), fill='#14181d'); d.rectangle((X + 11, Y + 38, X + 23, Y + 52), fill='#c4161c' if (k + r) % 5 == 0 else '#2f3740')
dec('tablero', 256, 320, '#8d949b', tab)
def cnc(d, im):
    d.text((14, 12), 'RPM 1250', font=F(30), fill='#7CFFB2'); [d.text((14, 58 + i * 30), t, font=F(22), fill='#e2f5ff') for i, t in enumerate(['X  +124.500', 'Z  -038.250', 'F   0.18 mm'])]
dec('cnc', 256, 160, '#07121c', cnc)
def carga(d, im):
    d.rectangle((0, 0, 512, 52), fill='#111'); d.text((256, 26), 'CARGA MÁXIMA', font=F(34), fill='#f2b705', anchor='mm'); d.text((256, 92), '1 000 kg / nivel', font=F(44), fill='#111', anchor='mm')
dec('carga', 512, 128, '#f2b705', carga)
def tarjeta(d, im):
    d.rectangle((0, 0, 128, 44), fill='#0e7a3e'); d.text((64, 22), 'INSPECCIÓN', font=F(17), fill='white', anchor='mm')
    for r in range(4):
        for k in range(3): d.rectangle((10 + k * 38, 54 + r * 32, 42 + k * 38, 80 + r * 32), outline='#444', width=2); (r * 3 + k < 10) and d.line((16 + k * 38, 68 + r * 32, 24 + k * 38, 76 + r * 32, 38 + k * 38, 58 + r * 32), fill='#0e7a3e', width=4)
dec('tarjeta', 128, 188, '#ffffff', tarjeta)
# sombra de contacto: canal alfa suave
q = np.clip(1 - np.maximum(np.abs(np.linspace(-1, 1, 128))[:, None], np.abs(np.linspace(-1, 1, 128))[None]), 0, 1)
s = np.clip(q * 2.6, 0, 1) ** 1.5
im = Image.fromarray((s * 150).astype('u1')).filter(ImageFilter.GaussianBlur(5))
Image.merge('RGBA', [Image.new('L', (128, 128), 0)] * 3 + [im]).save(f'{out}/sombra.webp', quality=80)
