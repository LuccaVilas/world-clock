// A veil of cloud that the camera flies through while zooming. Not a weather layer: there are
// no clouds on the globe itself. Two octaves of the same noise at log-spaced scales cross-fade,
// so the pattern seems to grow out of the centre forever as the altitude drops.
uniform float uOpacity;
uniform float uZoom;      // grows as the camera descends
uniform vec2 uOffset;     // follows the camera's direction, for parallax while orbiting
uniform float uAspect;
uniform vec3 uLight;      // cloud tint: lit white by day, dim blue by night

varying vec2 vUv;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = p * 2.03 + vec2(17.1, 9.2);
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
  float z = uZoom;
  float f = fract(z);
  // Two layers one octave apart; each grows from the centre and fades as the other takes over.
  vec2 pa = p / exp2(f) * 4.0 + uOffset;
  vec2 pb = p / exp2(f - 1.0) * 4.0 + uOffset + vec2(31.7, 11.3);
  float n = mix(fbm(pb), fbm(pa), smoothstep(0.0, 1.0, f));
  float cloud = smoothstep(0.36, 0.56, n);
  // Thicker towards the edges, so the destination in the centre stays readable.
  float edge = smoothstep(0.1, 0.7, length(p));
  float alpha = cloud * uOpacity * (0.65 + 0.35 * edge);
  // Self-shadowing: thin parts are a little darker than the dense cores.
  vec3 color = uLight * mix(0.78, 1.0, smoothstep(0.45, 0.7, n));
  gl_FragColor = vec4(color, alpha);
}
