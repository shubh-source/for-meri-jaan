// Custom GLSL shaders for the night sky dome, Milky Way, layered stars, detailed moon, halo, and clouds

export const SKY_DOME_VERTEX = /* glsl */ `
  varying vec3 vWorldDir;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

export const SKY_DOME_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec3 uMoonDir;
  uniform float uSkyReveal;

  varying vec3 vWorldDir;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise3D(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);

    return mix(
      mix(
        mix(hash(i + vec3(0, 0, 0)), hash(i + vec3(1, 0, 0)), f.x),
        mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x),
        f.y
      ),
      mix(
        mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x),
        mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x),
        f.y
      ),
      f.z
    );
  }

  float fbm3D(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 5; i++) {
      v += a * noise3D(p);
      p = p * 2.04 + vec3(1.7, 9.2, 3.4);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    float elevation = clamp(dir.y, -0.2, 1.0);

    // Deep midnight-blue sky gradient
    vec3 horizonColor = vec3(0.042, 0.075, 0.175);
    vec3 midSkyColor  = vec3(0.014, 0.028, 0.088);
    vec3 zenithColor  = vec3(0.005, 0.010, 0.038);

    vec3 sky = mix(horizonColor, midSkyColor, smoothstep(0.0, 0.34, elevation));
    sky = mix(sky, zenithColor, smoothstep(0.28, 0.88, elevation));

    // Subtle indigo horizon glow
    float horizonGlow = exp(-max(elevation, 0.0) * 9.5);
    sky += vec3(0.045, 0.058, 0.13) * horizonGlow;

    // Multi-layered Milky Way galactic band arcing across the initial night sky
    vec3 galacticAxis = normalize(vec3(0.82, 0.55, 0.16));
    float bandDist = abs(dot(dir, galacticAxis));
    float broadBand = exp(-bandDist * bandDist * 7.5) * smoothstep(-0.04, 0.18, elevation);
    float innerBand = exp(-bandDist * bandDist * 24.0) * smoothstep(-0.04, 0.18, elevation);

    vec3 coreDir = normalize(vec3(-0.18, 0.34, -0.92));
    float coreGlow = pow(max(dot(dir, coreDir), 0.0), 3.8);

    float mwCloud1 = fbm3D(dir * 4.4 + vec3(0.0, uTime * 0.0008, 0.0));
    float mwCloud2 = fbm3D(dir * 9.2 - vec3(2.3, 1.1, 4.7));
    float darkRift = smoothstep(0.36, 0.65, fbm3D(dir * 6.8 + vec3(4.2, -1.5, 0.8)));

    vec3 mwOuterTint = vec3(0.08, 0.12, 0.28);
    vec3 mwInnerTint = vec3(0.18, 0.22, 0.42);
    vec3 mwCoreTint  = vec3(0.30, 0.23, 0.28);

    vec3 mwColor = mix(mwOuterTint, mwInnerTint, innerBand);
    mwColor = mix(mwColor, mwCoreTint, coreGlow * 0.85 + mwCloud1 * 0.22);

    float mwDensity = (broadBand * 0.62 + innerBand * 0.88) * (0.48 + 0.78 * mwCloud1) * (0.65 + 0.35 * mwCloud2);
    mwDensity *= (1.0 - 0.65 * darkRift * innerBand);
    sky += mwColor * mwDensity * 0.92;

    // Atmospheric moonlight scatter around the moon
    float moonDot = max(dot(dir, normalize(uMoonDir)), 0.0);
    float moonScatter = pow(moonDot, 12.0) * 0.14 + pow(moonDot, 72.0) * 0.22;
    sky += vec3(0.42, 0.52, 0.76) * moonScatter;

    gl_FragColor = vec4(sky * uSkyReveal, 1.0);
  }
`;

export const STARFIELD_VERTEX = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute float aSpeed;
  attribute float aBrightness;
  attribute vec3 aColor;

  uniform float uTime;
  uniform float uPixelRatio;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vSize;

  void main() {
    vColor = aColor;
    vSize = aSize;

    // Independent multi-harmonic shimmer (never synchronized)
    float t = uTime * aSpeed + aPhase;
    float twinkle = 0.60 + 0.26 * sin(t) + 0.10 * sin(t * 2.37 + aPhase * 1.7) + 0.04 * cos(t * 4.13);
    vAlpha = clamp(aBrightness * twinkle, 0.06, 1.0);

    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    gl_PointSize = aSize * uPixelRatio * (0.85 + 0.22 * twinkle);
  }
`;

export const STARFIELD_FRAGMENT = /* glsl */ `
  uniform float uStarReveal;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vSize;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float dist = length(uv);
    if (dist > 0.5) discard;

    float core = smoothstep(0.5, 0.03, dist);
    core = pow(core, 2.3);

    // Subtle 4-point diffraction sparkle on larger hero stars
    float crossSpark = exp(-abs(uv.x) * 20.0) * exp(-abs(uv.y) * 5.2)
                     + exp(-abs(uv.y) * 20.0) * exp(-abs(uv.x) * 5.2);
    float heroFactor = smoothstep(2.8, 5.2, vSize) * smoothstep(0.55, 0.98, vAlpha);
    float sparkle = core + crossSpark * 0.42 * heroFactor;

    gl_FragColor = vec4(vColor * (1.0 + vAlpha * 0.35), clamp(sparkle, 0.0, 1.0) * vAlpha * uStarReveal);
  }
`;

export const MOON_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const MOON_FRAGMENT = /* glsl */ `
  uniform float uMoonReveal;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;

  float hash21(vec2 p) {
    p = fract(p * vec2(234.34, 435.345));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
  }

  float noise2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 6; i++) {
      v += a * noise2(p);
      p *= 2.07;
      a *= 0.5;
    }
    return v;
  }

  float crater(vec2 uv, vec2 center, float radius, float rayStrength) {
    vec2 dVec = uv - center;
    float d = length(dVec) / radius;
    float rim = exp(-pow((d - 0.86) * 5.0, 2.0)) * 0.25;
    float bowl = smoothstep(0.92, 0.15, d) * -0.22;

    // Subtle bright ejecta rays around major craters
    float angle = atan(dVec.y, dVec.x);
    float rays = pow(0.5 + 0.5 * sin(angle * 7.0 + center.x * 12.0), 4.0)
               * exp(-max(d - 0.9, 0.0) * 1.4) * smoothstep(0.8, 1.15, d) * rayStrength;
    return rim + bowl + rays;
  }

  void main() {
    // Lunar maria (dark basaltic plains) + regolith highland detail
    float mariaBroad = fbm(vUv * 3.8 + vec2(1.4, 2.8));
    float mariaDetail = fbm(vUv * 9.5 + vec2(3.1, 0.7));
    float microRegolith = fbm(vUv * 26.0 + vec2(6.2, 1.9));

    float craters = 0.0;
    craters += crater(vUv, vec2(0.47, 0.26), 0.10, 0.18); // Tycho-like bright ray crater
    craters += crater(vUv, vec2(0.36, 0.58), 0.11, 0.08);
    craters += crater(vUv, vec2(0.64, 0.44), 0.09, 0.06);
    craters += crater(vUv, vec2(0.28, 0.39), 0.065, 0.03);
    craters += crater(vUv, vec2(0.70, 0.67), 0.055, 0.02);
    craters += crater(vUv, vec2(0.54, 0.72), 0.048, 0.02);
    craters += crater(vUv, vec2(0.41, 0.46), 0.038, 0.0);
    craters += crater(vUv, vec2(0.58, 0.34), 0.032, 0.0);

    float mareMask = smoothstep(0.42, 0.68, mariaBroad * 0.72 + mariaDetail * 0.28);
    float albedo = 0.74 - mareMask * 0.36 + (microRegolith - 0.5) * 0.16 + craters;
    albedo = clamp(albedo, 0.26, 0.96);

    // Subtle waxing gibbous shading + soft limb darkening (kept below bloom threshold so craters stay crisp)
    vec3 lightDir = normalize(vec3(0.30, 0.22, 0.92));
    float ndl = clamp(dot(normalize(vNormal), lightDir), 0.18, 1.0);
    float fresnel = clamp(dot(normalize(vNormal), normalize(vViewDir)), 0.0, 1.0);
    float limb = pow(fresnel, 0.34);

    vec3 moonBright = vec3(0.80, 0.77, 0.70);
    vec3 moonDark   = vec3(0.36, 0.40, 0.49);
    vec3 litColor = mix(moonDark, moonBright, albedo) * (0.40 + 0.58 * ndl) * limb;

    // Gentle atmospheric rim without blowing out to white
    litColor += vec3(0.68, 0.72, 0.80) * pow(1.0 - fresnel, 3.4) * 0.12;

    // Luminous warm harvest/blood-moon reddish-amber shade at intro start (always clearly visible, never black or invisible)
    vec3 harvestDark   = vec3(0.36, 0.09, 0.07);
    vec3 harvestBright = vec3(0.92, 0.38, 0.22);
    vec3 redMoon = mix(harvestDark, harvestBright, albedo) * (0.58 + 0.42 * ndl) * limb;
    redMoon += vec3(1.0, 0.52, 0.28) * pow(1.0 - fresnel, 2.8) * 0.26;

    vec3 finalColor = mix(redMoon, litColor, smoothstep(0.05, 0.95, uMoonReveal));
    gl_FragColor = vec4(finalColor, 1.0);
  }
`;

export const MOON_HALO_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const MOON_HALO_FRAGMENT = /* glsl */ `
  uniform float uHaloBoost;
  uniform float uMoonReveal;
  varying vec2 vUv;
  void main() {
    float d = length(vUv - 0.5) * 2.0;
    float innerGlow = exp(-d * d * 8.5) * (0.34 + 0.16 * uHaloBoost);
    float outerCorona = exp(-d * 3.1) * (0.18 + 0.10 * uHaloBoost) * smoothstep(1.0, 0.22, d);
    vec3 coolHalo = mix(vec3(0.46, 0.58, 0.88), vec3(0.92, 0.86, 0.74), innerGlow);
    vec3 warmHalo = mix(vec3(0.78, 0.28, 0.16), vec3(1.0, 0.52, 0.30), innerGlow);
    vec3 haloColor = mix(warmHalo, coolHalo, smoothstep(0.05, 0.95, uMoonReveal));
    float alpha = (innerGlow + outerCorona) * smoothstep(1.0, 0.08, d) * (0.65 + 0.35 * uMoonReveal);
    gl_FragColor = vec4(haloColor, alpha);
  }
`;

export const MOON_RAYS_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uMoonReveal;
  uniform float uHaloBoost;
  varying vec2 vUv;

  void main() {
    vec2 c = vUv - 0.5;
    float d = length(c) * 2.0;
    float angle = atan(c.y, c.x);

    // Subtle volumetric crepuscular rays filtering through clouds
    float ray1 = pow(0.5 + 0.5 * sin(angle * 7.0 + uTime * 0.05), 3.0);
    float ray2 = pow(0.5 + 0.5 * cos(angle * 11.0 - uTime * 0.035), 4.0);
    float rays = (ray1 * 0.6 + ray2 * 0.4) * exp(-d * 2.4) * smoothstep(0.14, 0.35, d) * smoothstep(1.0, 0.3, d);

    vec3 rayColor = vec3(0.62, 0.72, 0.94);
    float alpha = rays * (0.11 + 0.07 * uHaloBoost) * uMoonReveal;
    gl_FragColor = vec4(rayColor, alpha);
  }
`;

export const CLOUD_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const CLOUD_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uSeed;
  uniform float uOpacity;
  uniform vec3 uMoonPos;

  varying vec2 vUv;
  varying vec3 vWorldPos;

  float hash(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p *= 2.05;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 centered = vUv - 0.5;
    float radialMask = smoothstep(0.5, 0.1, length(centered * vec2(0.7, 1.25)));

    vec2 flowUv = vUv * vec2(3.2, 2.2) + vec2(uTime * 0.016 + uSeed, uSeed * 0.7);
    float n = fbm(flowUv);
    float n2 = fbm(flowUv * 1.85 - vec2(uTime * 0.009, 0.0));

    float density = smoothstep(0.42, 0.78, n * 0.7 + n2 * 0.35) * radialMask;

    // Silver-lining boost when cloud wisps pass in front of the moon
    float distToMoon = length(vWorldPos.xy - uMoonPos.xy);
    float moonRim = exp(-distToMoon * 0.045);

    vec3 cloudDark = vec3(0.06, 0.10, 0.22);
    vec3 cloudLit  = vec3(0.62, 0.70, 0.88);
    vec3 col = mix(cloudDark, cloudLit, smoothstep(0.22, 0.85, n2) * 0.65 + moonRim * 0.55);

    gl_FragColor = vec4(col, density * uOpacity);
  }
`;
