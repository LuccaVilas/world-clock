/**
 * Every user-facing string, in Spanish and English. Spanish is the reference: the English
 * catalogue must have exactly the same keys (enforced by the type below).
 */
const es = {
  'app.title': 'World Clock',
  'lang.switch': 'English',
  'lang.switchLabel': 'Cambiar idioma a inglés',

  'hud.local': 'Tu hora local',
  'status.region': 'Estado de la simulación',
  'status.server': 'Tiempo real',
  'status.host': 'Tiempo real · reloj del dispositivo',
  'status.pending': 'Sincronizando…',
  'camera.earth': 'Cámara fija a la Tierra',
  'camera.space': 'Cámara fija en el espacio',
  'notice.scale':
    'Sol y Luna en su dirección real, a distancia comprimida para que entren en pantalla.',

  'layers.region': 'Capas del mapa',
  'layers.timeZones': 'Zonas horarias',
  'layers.borders': 'Fronteras políticas',

  'fly.region': 'Ir a',
  'fly.sun': 'Sol',
  'fly.moon': 'Luna',
  'fly.sunLabel': 'Mirar la Tierra desde atrás, con el Sol asomando',
  'fly.moonLabel': 'Volar hasta la Luna',

  'place.region': 'Lugar: {name}',
  'place.close': 'Cerrar',
  'place.sea': 'Aguas internacionales',
  'place.noCountry': 'Sin país',
  'place.timeZone': 'Zona horaria',
  'place.nautical': 'Hora náutica',
  'place.dst': 'horario de verano',
  'place.iana': 'IANA',
  'place.difference': 'Diferencia',
  'place.same': 'Misma hora que vos',
  'place.ahead': '{amount} más que vos',
  'place.behind': '{amount} menos que vos',
  'place.tomorrow': 'mañana',
  'place.yesterday': 'ayer',
  'place.offshore':
    'Punto en el mar, a {km} km de la costa (las costas del mapa están simplificadas).',
  'place.sky': 'Cielo',
  'place.phase.day': 'De día',
  'place.phase.civil-twilight': 'Crepúsculo civil',
  'place.phase.nautical-twilight': 'Crepúsculo náutico',
  'place.phase.astronomical-twilight': 'Crepúsculo astronómico',
  'place.phase.night': 'De noche',
  'place.sunElevation': 'Sol a {deg}° sobre el horizonte',
  'place.sunDepression': 'Sol a {deg}° bajo el horizonte',
  'place.sunrise': 'Amanecer',
  'place.sunset': 'Atardecer',
  'place.polarDay': 'Sol de medianoche: no se pone hoy',
  'place.polarNight': 'Noche polar: no sale hoy',
  'place.solarTime': 'Hora solar',
  'place.solarTimeHint': 'La que marcaría un reloj de sol aquí',
  'place.nextChange': 'Próximo cambio de hora',
  'place.noChange': 'Sin cambios previstos',
  'place.change': '{date}: {from} → {to}',
  'place.distances': 'Distancias',
  'place.fromHome': 'Desde {home}',
  'place.toBorder': 'Al límite de zona más cercano',
  'place.zoneWidth': 'Ancho de la franja en esta latitud',
  'place.zoneWidthValue':
    '{km} km ({deg}° de longitud; una franja teórica de 15° mide {theory} km)',
  'place.zoneCircles': 'La zona rodea todo el paralelo',
  'place.measuring': 'Midiendo…',
  'place.approx': 'aprox.',
  'place.setHome': 'Usar como mi lugar',

  'fallback.noWebgl':
    'Tu navegador no tiene WebGL 2 disponible, y sin eso no se puede dibujar el globo 3D.',
  'fallback.noWebglHint':
    'En Chrome o Edge activá «Usar aceleración de gráficos cuando esté disponible» en Configuración › Sistema y reiniciá el navegador. En chrome://gpu la línea «WebGL2» tiene que decir «Hardware accelerated».',
  'fallback.error':
    'El globo 3D falló al cargar. Tu navegador sí tiene WebGL, así que es un error nuestro.',
  'fallback.retry': 'Reintentar',
} as const;

export type MessageKey = keyof typeof es;
export type Catalogue = Record<MessageKey, string>;

const en: Catalogue = {
  'app.title': 'World Clock',
  'lang.switch': 'Español',
  'lang.switchLabel': 'Switch language to Spanish',

  'hud.local': 'Your local time',
  'status.region': 'Simulation status',
  'status.server': 'Live',
  'status.host': 'Live · device clock',
  'status.pending': 'Syncing…',
  'camera.earth': 'Camera locked to the Earth',
  'camera.space': 'Camera fixed in space',
  'notice.scale':
    'Sun and Moon in their real directions, at compressed distances so they fit on screen.',

  'layers.region': 'Map layers',
  'layers.timeZones': 'Time zones',
  'layers.borders': 'Political borders',

  'fly.region': 'Go to',
  'fly.sun': 'Sun',
  'fly.moon': 'Moon',
  'fly.sunLabel': 'Look at the Earth from behind, with the Sun peeking out',
  'fly.moonLabel': 'Fly to the Moon',

  'place.region': 'Place: {name}',
  'place.close': 'Close',
  'place.sea': 'International waters',
  'place.noCountry': 'No country',
  'place.timeZone': 'Time zone',
  'place.nautical': 'Nautical time',
  'place.dst': 'daylight saving time',
  'place.iana': 'IANA',
  'place.difference': 'Difference',
  'place.same': 'Same time as you',
  'place.ahead': '{amount} ahead of you',
  'place.behind': '{amount} behind you',
  'place.tomorrow': 'tomorrow',
  'place.yesterday': 'yesterday',
  'place.offshore': 'A point at sea, {km} km off the coast (map coastlines are simplified).',
  'place.sky': 'Sky',
  'place.phase.day': 'Daytime',
  'place.phase.civil-twilight': 'Civil twilight',
  'place.phase.nautical-twilight': 'Nautical twilight',
  'place.phase.astronomical-twilight': 'Astronomical twilight',
  'place.phase.night': 'Night',
  'place.sunElevation': 'Sun {deg}° above the horizon',
  'place.sunDepression': 'Sun {deg}° below the horizon',
  'place.sunrise': 'Sunrise',
  'place.sunset': 'Sunset',
  'place.polarDay': 'Midnight sun: it does not set today',
  'place.polarNight': 'Polar night: it does not rise today',
  'place.solarTime': 'Solar time',
  'place.solarTimeHint': 'What a sundial here would show',
  'place.nextChange': 'Next clock change',
  'place.noChange': 'None scheduled',
  'place.change': '{date}: {from} → {to}',
  'place.distances': 'Distances',
  'place.fromHome': 'From {home}',
  'place.toBorder': 'To the nearest zone boundary',
  'place.zoneWidth': 'Zone width at this latitude',
  'place.zoneWidthValue': '{km} km ({deg}° of longitude; a theoretical 15° zone is {theory} km)',
  'place.zoneCircles': 'The zone circles the whole parallel',
  'place.measuring': 'Measuring…',
  'place.approx': 'approx.',
  'place.setHome': 'Set as my place',

  'fallback.noWebgl': 'Your browser has no WebGL 2, which the 3D globe needs.',
  'fallback.noWebglHint':
    'In Chrome or Edge, turn on “Use graphics acceleration when available” in Settings › System and restart the browser. At chrome://gpu, “WebGL2” should read “Hardware accelerated”.',
  'fallback.error':
    'The 3D globe failed to load. Your browser does support WebGL, so this is our bug.',
  'fallback.retry': 'Try again',
};

export const catalogues = { es, en } satisfies Record<string, Catalogue>;
export type Language = keyof typeof catalogues;
