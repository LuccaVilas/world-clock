// Halo rendered on the back faces of a slightly larger sphere, brighter towards the Sun.
uniform vec3 uSunDirection;
varying vec3 vNormalW;
varying vec3 vPositionW;

void main() {
  vec3 N = normalize(vNormalW);
  vec3 V = normalize(cameraPosition - vPositionW);
  float rim = pow(1.0 - abs(dot(N, V)), 0.8);
  float alpha = pow(clamp(1.0 - rim, 0.0, 1.0), 5.0);
  float sunward = smoothstep(-0.5, 0.6, dot(N, uSunDirection));
  vec3 color = mix(vec3(0.25, 0.45, 1.0), vec3(0.55, 0.75, 1.0), sunward);
  gl_FragColor = vec4(color * (0.25 + 1.4 * sunward), alpha * (0.35 + 0.9 * sunward));
}
