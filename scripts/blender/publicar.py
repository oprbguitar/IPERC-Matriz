"""Convierte los mapas de luz .npy en WebP y registra su escala. Uso: python publicar.py <carpeta_horneado> [escenas...]"""
import json, os, sys
import cv2
import numpy as np
from PIL import Image

src = sys.argv[1]
ids = sys.argv[2:] or [f[:-4] for f in os.listdir(src) if f.endswith('.glb')]
out = os.path.join(os.path.dirname(__file__), '..', '..', 'public', '3d')
reg = os.path.join(os.path.dirname(__file__), '..', '..', 'src', 'data', 'scenes3d.json')
info = json.load(open(reg)) if os.path.exists(reg) else {}
for sid in ids:
    info.setdefault(sid, {})
    for atlas in ('room', 'props'):
        a = np.load(f'{src}/{sid}_{atlas}.npy').astype(np.float32)
        a = np.nan_to_num(a, posinf=8)
        mask = (a.sum(2) > 1e-5).astype(np.float32)
        # Suavizado enmascarado: no mezcla islas con el fondo vacío.
        if atlas == 'room':
            for _ in range(2):
                a = cv2.medianBlur(a, 5)
            k = (9, 9)
        else:
            a = cv2.medianBlur(a, 3)
            k = (3, 3)
        num = cv2.GaussianBlur(a * mask[..., None], k, 0)
        den = cv2.GaussianBlur(mask, k, 0)[..., None]
        a = np.where(den > 1e-3, num / np.maximum(den, 1e-3), 0)
        # Dilata los bordes para que el mipmap no oscurezca las aristas.
        hole = a.sum(2) <= 1e-5
        for _ in range(4):
            d = cv2.dilate(a, np.ones((3, 3)))
            a[hole] = d[hole]
            hole = a.sum(2) <= 1e-5
        # Un poco más de contraste alrededor de la mediana: asienta los objetos sin perder luz general.
        lum = a.max(2)
        med = float(np.median(lum[lum > 1e-4]))
        a *= np.where(lum < med, (np.maximum(lum, 1e-5) / med) ** .45, 1)[..., None]
        vals = a[a.sum(2) > 1e-4].max(1)
        S = float(np.percentile(vals, 99.2))
        x = np.clip(a / S, 0, 1)
        x = np.where(x <= .0031308, x * 12.92, 1.055 * np.power(np.maximum(x, 1e-8), 1 / 2.4) - .055)
        Image.fromarray((x * 255 + .5).astype(np.uint8)).save(f'{out}/{sid}_{atlas}.webp', quality=80, method=6)
        info[sid][atlas] = round(S, 4)
        print(sid, atlas, 'S', round(S, 3), 'mediana', round(float(np.median(vals)), 3), os.path.getsize(f'{out}/{sid}_{atlas}.webp') // 1024, 'KB')
json.dump(info, open(reg, 'w'), indent=1)
