# Llevant: Daimús en mundo abierto

Juego 3D original para el navegador, a pie y en coche, ambientado en Daimús (Valencia). Funciona en móvil y en ordenador, sin instalar nada.

## Jugar en tu ordenador

Hay que servir la carpeta por HTTP; abrir `index.html` con doble clic no funciona.

```sh
python3 -m http.server 8000
```

Después, abre `http://localhost:8000`.

## Controles

| Acción | Móvil | Teclado |
|---|---|---|
| Moverse o conducir | Palanca y pedales | WASD o flechas |
| Subir o bajar del coche | Botón | F |
| Primera acción (comer, beber) | Botón naranja | E |
| Segunda acción | Botón verde | Q |
| Hablar con alguien | Acércate y pulsa «Hablar» | E |
| Elegir respuesta | Toca la frase | 1 a 4 |

## Carpetas

- `index.html`, `js/`, `map.json`, `ground.png`, `o/`: el juego, listo para servir.
- `fuente/`: el código del que sale. Cambia los archivos de ahí y ejecuta `fuente/generar.sh`; lo que edites a mano en `js/` se pierde al regenerar.

Lo que cuentan los vecinos está en `fuente/gente.js`, en la lista `COTIS`.

## Datos

- Calles y nombres: © colaboradores de [OpenStreetMap](https://www.openstreetmap.org/copyright), licencia ODbL.
- Plantas y alturas: Dirección General del Catastro.
- Fotografía aérea: PNOA, CC BY 4.0 scne.es.

## Aviso

Es una obra de ficción sin relación con los negocios que aparecen. Todos los personajes son inventados. Cartas, precios, interiores y efectos de las bebidas son inventados.
