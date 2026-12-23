// Day/night shading driven by the real direction of the Sun.
// mu = cos(solar zenith angle) = sin(solar elevation) at each fragment.
uniform sampler2D uDayMap;
uniform sampler2D uLightsMap;   // single channel city lights
uniform sampler2D uWaterMap;    // 1 = ocean
uniform vec3 uSunDirection;     // world space, normalised

varying vec2 vUv;
varying vec3 vNormalW;
varying vec3 vPositionW;

// sin of the solar elevation at the edges of each twilight band.
const float SIN_SUNRISE = -0.01454;  // -0.833 deg
const float SIN_CIVIL = -0.10453;    // -6 deg
const float SIN_NAUTICAL = -0.20791; // -12 deg
const float SIN_ASTRO = -0.30902;    // -18 deg

void main() {
  vec3 N = normalize(vNormalW);
  vec3 V = normalize(cameraPosition - vPositionW);
  float mu = dot(N, uSunDirection);

  vec3 day = texture2D(uDayMap, vUv).rgb;
  float lightsMask = texture2D(uLightsMap, vUv).r;
  float water = texture2D(uWaterMap, vUv).r;

  // Daylight: Lambert term plus a little sky light that fades through civil twilight.
  float direct = clamp(mu, 0.0, 1.0);
  float sky = smoothstep(SIN_CIVIL, 0.15, mu);
  vec3 lit = day * (0.06 + 1.1 * direct + 0.25 * sky);

  // Warm scattering along the terminator.
  float band = exp(-pow((mu - SIN_SUNRISE) / 0.05, 2.0));
  lit += vec3(1.0, 0.42, 0.15) * band * 0.14;

  // Specular glint on the oceans.
  vec3 H = normalize(uSunDirection + V);
  lit += vec3(1.0, 0.93, 0.82) * pow(max(dot(N, H), 0.0), 80.0) * water * 0.8 * step(0.0, mu);

  // Night: city lights appear as the sky darkens past civil twilight, fully on at nautical.
  float darkness = 1.0 - smoothstep(SIN_NAUTICAL, SIN_CIVIL, mu);
  vec3 lights = vec3(1.0, 0.72, 0.4) * pow(lightsMask, 1.2) * 1.35 * darkness;
  // The night side is never pitch black to the eye: keep continents and oceans readable with a
  // faint cool tint (an artistic choice, like a moonlit photo), well below any daylight value.
  vec3 night = lights + day * vec3(0.10, 0.13, 0.19) + vec3(0.004, 0.007, 0.014);

  // Blend day into night across the twilight bands.
  float dayWeight = smoothstep(SIN_ASTRO, 0.05, mu);
  vec3 color = mix(night, lit, dayWeight);

  // Thin atmosphere on the lit limb.
  float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  color += vec3(0.35, 0.6, 1.0) * fresnel * smoothstep(-0.3, 0.4, mu) * 0.8;

  gl_FragColor = vec4(color, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
