# World Clock

> Explorá las zonas horarias del mundo sobre una Tierra 3D iluminada por el Sol y la Luna reales.

[Read in English](README.md)

World Clock es un globo interactivo donde cada zona de luz, cada límite horario y cada reloj se
derivan de datos reales y del instante actual. Si lo dejás abierto 24 horas, vas a ver a la Tierra
completar una rotación y al terminador recorrer los continentes, tal como sucede.

> **Estado:** en desarrollo (hito 4 de 5).

- **Astronomía real:** rotación por tiempo sidéreo, punto subsolar por efemérides y Luna
  calculada de forma independiente, probadas contra los ejemplos resueltos de Meeus y contra
  astronomy-engine.
- **Límites horarios reales:** derivados de OpenStreetMap, nunca confundidos con fronteras.
- **Reloj corregido:** se ajusta contra un servidor y deriva siempre de un instante absoluto.
- **Buscador:** 34.000 ciudades (GeoNames), todos los países y todas las zonas IANA, sin
  importar tildes, en español e inglés y usable con el teclado (tecla `/`).
- **Panel de cada lugar:** hora local, zona y horario de verano, próximo cambio de hora, salida
  y puesta del Sol, hora solar, distancia desde tu lugar y al límite de zona más cercano.
- **Un núcleo sin frameworks:** tiempo, astronomía y geodesia en TypeScript puro y testeado.

La documentación técnica completa está en inglés: [README.md](README.md) y [docs/](docs).

```bash
pnpm install
pnpm db:setup   # una vez: descarga las ciudades de GeoNames y arma la base local
pnpm dev        # web en http://localhost:5173 y API en :8787
```

Sin `pnpm db:setup` la app funciona igual, pero el buscador avisa que las ciudades no están
disponibles (países y zonas sí).

Licencia del código: MIT. Los datos conservan sus licencias (ver [ATTRIBUTIONS.md](ATTRIBUTIONS.md)).
