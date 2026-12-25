# Ambientes 3D

Los ambientes se modelan por código en Blender 5.3 (`scripts/blender`) y se publican en `public/3d`.

| Paso | Archivo | Resultado |
|---|---|---|
| Modelar y hornear la luz | `escenas.py` (usa `lib3d.py`, `muebles.py`, `texturas.py`) | glb y mapas de luz temporales |
| Publicar | `publicar.py` | `*_room.webp`, `*_props.webp`, `materials3d.json`, `scenes3d.json` |
| Comprimir | `comprimir.mjs` | `public/3d/{ambiente}.glb` |

- Se hornea un ambiente a la vez: cada proceso usa varios GB de memoria.
- La visibilidad de cada objeto depende de reglas (`src/lib/sceneRules.ts`): `+control` aparece al aplicarlo, `-control` desaparece y `|` significa «o».
- Peligros y controles: `src/data/simulatorScenes.ts`. `tests/reform.test.ts` comprueba que cada identificador exista en los modelos.
- Motor: `src/three/engine.ts`. `Viewer3D` lo carga en diferido y muestra la imagen `public/3d/{ambiente}.webp` mientras carga o si no hay WebGL. Si cambia un ambiente, vuelva a capturar esa imagen con `SceneEngine.snapshot`.
- Los escenarios son educativos y usan datos ficticios.
