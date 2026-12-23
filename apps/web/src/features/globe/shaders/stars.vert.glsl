attribute float aMagnitude;
attribute vec3 aColor;
uniform float uPixelRatio;
varying vec3 vColor;
varying float vAlpha;

void main() {
  // Brighter stars (lower magnitude) are drawn larger and more opaque.
  float brightness = pow(2.512, -aMagnitude);
  gl_PointSize = clamp(1.2 + 7.0 * pow(brightness, 0.35), 1.0, 6.0) * uPixelRatio;
  vAlpha = clamp(0.25 + 1.6 * pow(brightness, 0.3), 0.15, 1.0);
  vColor = aColor;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
