import{$ as e,A as t,C as n,D as r,F as i,G as a,H as o,I as s,J as c,K as l,L as u,N as d,O as f,Q as p,R as m,S as h,T as g,W as _,Y as v,_ as y,a as b,b as x,c as S,f as C,g as w,i as T,j as E,k as D,m as O,n as k,nt as A,o as j,p as M,r as N,s as P,t as F,tt as I,u as ee,w as L,x as R,y as te}from"./three-core-K3i5tK6a.js";import{a as ne,i as re,n as ie,o as ae,r as oe,t as se}from"./three-postprocessing-BTJ4kc6Z.js";(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))n(e);new MutationObserver(e=>{for(let t of e)if(t.type===`childList`)for(let e of t.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&n(e)}).observe(document,{childList:!0,subtree:!0});function t(e){let t={};return e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t}function n(e){if(e.ep)return;e.ep=!0;let n=t(e);fetch(e.href,n)}})();var ce=class{constructor(){this.time=0,this.strength=.65,this.gust=0,this.direction=new I(.86,.51).normalize(),this.mode=`normal`,this.modeMultipliers={gentle:.48,normal:1,breezy:1.72},this.currentMultiplier=1,this.targetMultiplier=1,this.uniforms={uTime:{value:0},uWindStrength:{value:this.strength},uWindGust:{value:this.gust},uWindDir:{value:this.direction.clone()}}}setMode(e){this.modeMultipliers[e]!==void 0&&(this.mode=e,this.targetMultiplier=this.modeMultipliers[e])}update(e,t=.016){this.time=e;let n=1-Math.exp(-t*2.2);this.currentMultiplier+=(this.targetMultiplier-this.currentMultiplier)*n;let r=Math.sin(e*.17)*.5+.5,i=Math.sin(e*.41+1.3)*.5+.5,a=Math.cos(e*.89+2.7)*.5+.5;this.strength=(.42+r*.45+i*.25)*this.currentMultiplier,this.gust=(r*.6+i*.4)**1.6*(.6+.4*a)*this.currentMultiplier;let o=.52+Math.sin(e*.11)*.28+Math.cos(e*.067)*.14;this.direction.set(Math.cos(o),Math.sin(o)).normalize(),this.uniforms.uTime.value=e,this.uniforms.uWindStrength.value=this.strength,this.uniforms.uWindGust.value=this.gust,this.uniforms.uWindDir.value.copy(this.direction)}},le=`
  varying vec3 vWorldDir;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`,ue=`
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
`,de=`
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
`,fe=`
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
`,z=`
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
`,B=`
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
`,V=`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`,H=`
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
`,U=`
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
`,pe=`
  varying vec2 vUv;
  varying vec3 vWorldPos;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`,W=`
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
`;function G(e,t){let n=Math.sin(e*127.1+t*311.7)*43758.5453123;return n-Math.floor(n)}function me(e,t){let n=Math.floor(e),r=Math.floor(t),i=e-n,a=t-r,o=i*i*i*(i*(i*6-15)+10),s=a*a*a*(a*(a*6-15)+10),c=G(n,r),l=G(n+1,r),u=G(n,r+1),d=G(n+1,r+1);return c+(l-c)*o+(u-c)*s+(c-l-u+d)*o*s}function K(e,t,n=4,r=2.05,i=.5){let a=0,o=.5,s=1,c=0;for(let l=0;l<n;l++)a+=o*(me(e*s,t*s)*2-1),c+=o,s*=r,o*=i;return a/c}function q(e,t){let n=e*.055,r=(t-2.5)*.075,i=4.2*Math.exp(-(n*n+r*r)),a=(e+26)*.045,o=(t+18)*.045,s=2.6*Math.exp(-(a*a+o*o)),c=(e-28)*.045,l=(t+22)*.04,u=2.2*Math.exp(-(c*c+l*l)),d=K(e*.025+4.1,t*.025-2.3,4)*2.1,f=Math.hypot(e,t-2.2),p=Math.min(1,Math.max(.15,(f-1.2)/3.5)),m=K(e*.14,t*.14,2)*.35*p,h=(t+32)*.038,g=-1.6*Math.exp(-(h*h));return i+s+u+d+m+g-.6}function J(e){let t=e>>>0;return function(){t|=0,t=t+0x6d2b79f5|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}var he=class{constructor(e){this.scene=e,this.group=new y,this.scene.add(this.group),this.moonPosition=new A(18,64,-195),this.moonDirection=this.moonPosition.clone().normalize(),this.maxStars=9e3,this.clouds=[],this.shootingStars=[],this.nextShootingStarTime=2.5,this.haloBoost=0,this.targetHaloBoost=0,this._initSkyDome(),this._initStars(),this._initMoon(),this._initClouds(),this._initShootingStars()}_initSkyDome(){let e=new l(420,48,32);this.skyUniforms={uTime:{value:0},uMoonDir:{value:this.moonDirection.clone()},uSkyReveal:{value:1}};let t=new a({vertexShader:le,fragmentShader:ue,uniforms:this.skyUniforms,side:1,depthWrite:!1});this.skyDome=new f(e,t),this.group.add(this.skyDome)}_initStars(){let e=J(42077),t=this.maxStars,n=new Float32Array(t*3),r=new Float32Array(t),i=new Float32Array(t),o=new Float32Array(t),s=new Float32Array(t),c=new Float32Array(t*3),l=[new S(`#cad8ff`),new S(`#eef2ff`),new S(`#fff5e0`),new S(`#ffe0a8`),new S(`#9ec2ff`),new S(`#ffd2b8`)],d=new A(.82,.55,.16).normalize(),f=new A(0,1,0).cross(d).normalize(),p=d.clone().cross(f).normalize(),m=new A;for(let a=0;a<t;a++){let t=a%10,u=t===0&&e()<.35,h=t>=5,g;if(h){let t=e()*Math.PI*2,n=(e()+e()-1)*.24;g=m.set(0,0,0).addScaledVector(f,Math.cos(t)).addScaledVector(p,Math.sin(t)).addScaledVector(d,n).normalize(),g.y<-.05&&(g.y=Math.abs(g.y))}else{let t=e(),n=e(),r=2*Math.PI*t,i=Math.acos(1-n*.96);g=m.set(Math.sin(i)*Math.cos(r),Math.cos(i),Math.sin(i)*Math.sin(r))}let _=365+e()*35;n[a*3]=g.x*_,n[a*3+1]=g.y*_,n[a*3+2]=g.z*_,u?(r[a]=4+e()*2.8,s[a]=.78+e()*.22):h?(r[a]=1.05+e()*1.95,s[a]=.36+e()*.58):(r[a]=1.35+e()*2.35,s[a]=.48+e()*.5),i[a]=e()*Math.PI*2,o[a]=.55+e()*2.25;let v=l[Math.floor(e()*l.length)];c[a*3]=v.r,c[a*3+1]=v.g,c[a*3+2]=v.b}let h=new N;h.setAttribute(`position`,new k(n,3)),h.setAttribute(`aSize`,new k(r,1)),h.setAttribute(`aPhase`,new k(i,1)),h.setAttribute(`aSpeed`,new k(o,1)),h.setAttribute(`aBrightness`,new k(s,1)),h.setAttribute(`aColor`,new k(c,3)),this.starUniforms={uTime:{value:0},uPixelRatio:{value:Math.min(window.devicePixelRatio||1,2)},uStarReveal:{value:1}};let g=new a({vertexShader:de,fragmentShader:fe,uniforms:this.starUniforms,transparent:!0,depthWrite:!1,blending:2});this.starPoints=new u(h,g),this.group.add(this.starPoints)}_initMoon(){let e=new l(14.5,48,48);this.moonUniforms={uMoonReveal:{value:1}};let t=new a({vertexShader:z,fragmentShader:B,uniforms:this.moonUniforms,fog:!1});this.moonMesh=new f(e,t),this.moonMesh.position.copy(this.moonPosition),this.moonMesh.renderOrder=1,this.group.add(this.moonMesh);let n=new i(90,90);this.haloUniforms={uHaloBoost:{value:0},uMoonReveal:{value:1}};let r=new a({vertexShader:V,fragmentShader:H,uniforms:this.haloUniforms,transparent:!0,depthWrite:!1,blending:2,fog:!1});this.moonHalo=new f(n,r),this.moonHalo.position.copy(this.moonPosition),this.moonHalo.renderOrder=1,this.group.add(this.moonHalo);let o=new i(135,135);this.raysUniforms={uTime:{value:0},uMoonReveal:{value:1},uHaloBoost:{value:0}};let s=new a({vertexShader:V,fragmentShader:U,uniforms:this.raysUniforms,transparent:!0,depthWrite:!1,blending:2,fog:!1});this.moonRays=new f(o,s),this.moonRays.position.copy(this.moonPosition),this.moonRays.renderOrder=1,this.group.add(this.moonRays)}_initClouds(){let e=[{offset:new A(-14,-2,22),scale:[78,22],speed:.52,phase:.4,seed:1.2,opacity:.34},{offset:new A(18,5,25),scale:[86,24],speed:-.38,phase:2.1,seed:4.8,opacity:.28},{offset:new A(0,-10,28),scale:[96,22],speed:.28,phase:4.3,seed:8.5,opacity:.22},{offset:new A(-75,-18,12),scale:[120,26],speed:.18,phase:1.1,seed:12.4,opacity:.16},{offset:new A(72,-16,15),scale:[115,24],speed:-.22,phase:3.6,seed:16.9,opacity:.15}];for(let t of e){let e=new i(t.scale[0],t.scale[1]),n={uTime:{value:0},uSeed:{value:t.seed},uOpacity:{value:t.opacity},uMoonPos:{value:this.moonPosition.clone()}},r=new a({vertexShader:pe,fragmentShader:W,uniforms:n,transparent:!0,depthWrite:!1,fog:!1}),o=new f(e,r),s=this.moonPosition.clone().add(t.offset);o.position.copy(s),o.renderOrder=2,this.group.add(o),this.clouds.push({mesh:o,uniforms:n,basePos:s,speed:t.speed,phase:t.phase})}}_initShootingStars(){for(let e=0;e<4;e++){let e=new Float32Array(72),t=new N;t.setAttribute(`position`,new k(e,3));let n=new g({color:new S(`#fff4d6`),transparent:!0,opacity:0,blending:2,depthWrite:!1}),r=new L(t,n);r.visible=!1,this.group.add(r);let i=new Float32Array(120),a=new N;a.setAttribute(`position`,new k(i,3));let o=new m({color:new S(`#ffe8b3`),size:1.35,transparent:!0,opacity:0,blending:2,depthWrite:!1}),s=new u(a,o);s.visible=!1,this.group.add(s),this.shootingStars.push({line:r,geo:t,mat:n,particles:s,pGeo:a,pMat:o,trailParticles:40,active:!1,age:0,duration:1.15,start:new A,velocity:new A,segments:24})}}triggerShootingStar(e=!1){let t=this.shootingStars.find(e=>!e.active)||this.shootingStars[0];if(!t)return;let n=e?(Math.random()-.5)*90:(Math.random()-.5)*210,r=e?72+Math.random()*28:75+Math.random()*65,i=e?-185-Math.random()*35:-180-Math.random()*80;t.start.set(n,r,i);let a=(n>0?-1:1)*(62+Math.random()*48),o=-(24+Math.random()*24),s=(Math.random()-.5)*18;t.velocity.set(a,o,s),t.age=0,t.duration=e?1.25:.9+Math.random()*.55,t.active=!0,t.line.visible=!0,t.particles.visible=!0}setMoonlightMode(e){this.targetHaloBoost=+!!e}setIntroReveal(e,t,n){this.skyUniforms.uSkyReveal.value=e,this.starUniforms.uStarReveal.value=t,this.moonUniforms.uMoonReveal.value=n,this.haloUniforms.uMoonReveal.value=n,this.raysUniforms.uMoonReveal.value=n}update(e,t,n){this.skyUniforms.uTime.value=e,this.starUniforms.uTime.value=e,this.haloBoost+=(this.targetHaloBoost-this.haloBoost)*(1-Math.exp(-t*2)),this.haloUniforms.uHaloBoost.value=this.haloBoost,this.raysUniforms.uTime.value=e,this.raysUniforms.uHaloBoost.value=this.haloBoost,n&&(this.moonHalo.quaternion.copy(n.quaternion),this.moonRays.quaternion.copy(n.quaternion),this.moonMesh.lookAt(n.position));for(let t of this.clouds){t.uniforms.uTime.value=e;let r=Math.sin(e*.045*t.speed+t.phase)*24;t.mesh.position.x=t.basePos.x+r,n&&t.mesh.quaternion.copy(n.quaternion)}e>=this.nextShootingStarTime&&(this.triggerShootingStar(!1),this.nextShootingStarTime=e+5+Math.random()*7);for(let n of this.shootingStars){if(!n.active)continue;n.age+=t;let r=n.age/n.duration;if(r>=1){n.active=!1,n.line.visible=!1,n.particles.visible=!1;continue}let i=n.geo.attributes.position;for(let e=0;e<n.segments;e++){let t=e/(n.segments-1),a=Math.max(0,r-t*.16);i.setXYZ(e,n.start.x+n.velocity.x*a,n.start.y+n.velocity.y*a,n.start.z+n.velocity.z*a)}i.needsUpdate=!0;let a=n.pGeo.attributes.position;for(let t=0;t<n.trailParticles;t++){let i=t/(n.trailParticles-1),o=Math.max(0,r-i*.28),s=Math.sin(t*12.9898+e*3)*.55*i;a.setXYZ(t,n.start.x+n.velocity.x*o+s,n.start.y+n.velocity.y*o+s*.6,n.start.z+n.velocity.z*o)}a.needsUpdate=!0;let o=Math.sin(r*Math.PI);n.mat.opacity=o*.94,n.pMat.opacity=o*.58}}setQuality(e){let t={low:3200,medium:6e3,high:this.maxStars}[e]??this.maxStars;this.starPoints.geometry.setDrawRange(0,t)}setPixelRatio(e){this.starUniforms.uPixelRatio.value=e}dispose(){this.group.traverse(e=>{e.geometry&&e.geometry.dispose(),e.material&&e.material.dispose()})}},Y=class{constructor(e,t){this.scene=e,this.windSystem=t,this.group=new y,this.scene.add(this.group),this._initTerrain(),this._initMountains(),this._initTreesAndBushes(),this._initRocks(),this._initWildflowers()}_initTerrain(){let e=new i(195,195,156,156);e.rotateX(-Math.PI/2);let n=e.attributes.position,a=new Float32Array(n.count*3),o=new S(`#091624`),s=new S(`#0f262c`),c=new S(`#163536`);for(let e=0;e<n.count;e++){let t=n.getX(e),i=n.getZ(e),l=q(t,i);n.setY(e,l);let u=r.clamp((l+1.5)/5.5,0,1),d=me(t*.12,i*.12)*.16,f=o.clone().lerp(s,r.clamp(u*1.15+d,0,1));u>.55&&f.lerp(c,(u-.55)*1.35),a[e*3]=f.r,a[e*3+1]=f.g,a[e*3+2]=f.b}e.setAttribute(`color`,new k(a,3)),e.computeVertexNormals();let l=new t({vertexColors:!0,roughness:.92,metalness:.02});this.terrainMesh=new f(e,l),this.terrainMesh.receiveShadow=!0,this.group.add(this.terrainMesh)}_initMountains(){for(let e of[{z:-112,width:360,baseHeight:16,peakHeight:24,seed:1.7,baseCol:`#070f24`,ridgeCol:`#122044`},{z:-158,width:440,baseHeight:24,peakHeight:34,seed:5.3,baseCol:`#09142e`,ridgeCol:`#162752`},{z:-215,width:540,baseHeight:32,peakHeight:46,seed:9.8,baseCol:`#0d1a3a`,ridgeCol:`#1b2e5e`}]){let n=new i(e.width,44,160,18);n.rotateX(-Math.PI/2);let a=n.attributes.position,o=new Float32Array(a.count*3),s=new S(e.baseCol),c=new S(e.ridgeCol);for(let t=0;t<a.count;t++){let n=a.getX(t),i=a.getZ(t),l=1-Math.abs(i/22),u=Math.max(0,l)**.75,d=1-Math.abs(K(n*.014+e.seed,e.seed*2.1,4)),f=K(n*.045-e.seed,i*.04,3)*.25+.25,p=(e.baseHeight*.35+Math.max(0,d)**1.65*e.peakHeight+f*6)*u;a.setY(t,p-3.5);let m=r.clamp(p/(e.peakHeight*.9),0,1),h=s.clone().lerp(c,m);o[t*3]=h.r,o[t*3+1]=h.g,o[t*3+2]=h.b}n.setAttribute(`color`,new k(o,3)),n.computeVertexNormals();let l=new t({vertexColors:!0,roughness:.96,metalness:.04}),u=new f(n,l);u.position.set(0,0,e.z),this.group.add(u)}}_initTreesAndBushes(){let e=J(99123),n=[{x:-13.5,z:-4.5,scale:1.15},{x:-17.2,z:1.5,scale:.92},{x:-21,z:-11,scale:1.35},{x:14.5,z:-5.5,scale:1.08},{x:18.8,z:-.5,scale:.88},{x:22.5,z:-13.5,scale:1.28},{x:-9.5,z:-16.5,scale:.95},{x:10.5,z:-18.5,scale:1.02}],r=new t({color:`#1b1720`,roughness:.94}),i=new t({color:`#112930`,roughness:.84,metalness:.05}),a=this.windSystem.uniforms;i.onBeforeCompile=e=>{e.uniforms.uTime=a.uTime,e.uniforms.uWindStrength=a.uWindStrength,e.uniforms.uWindGust=a.uWindGust,e.uniforms.uWindDir=a.uWindDir,e.vertexShader=`
        uniform float uTime;
        uniform float uWindStrength;
        uniform float uWindGust;
        uniform vec2 uWindDir;
      `+e.vertexShader,e.vertexShader=e.vertexShader.replace(`#include <begin_vertex>`,`
        #include <begin_vertex>
        vec4 wp = modelMatrix * vec4(transformed, 1.0);
        float windFactor = 0.65 + uWindStrength * 0.55 + uWindGust * 0.45;
        float leafWind = (sin(uTime * 1.15 + wp.x * 0.45 + wp.z * 0.35) * 0.08
                       + cos(uTime * 2.15 + wp.y * 0.9) * 0.032) * windFactor;
        float heightMask = smoothstep(-0.3, 1.0, position.y + 0.5);
        transformed.x += leafWind * heightMask * uWindDir.x;
        transformed.z += leafWind * heightMask * uWindDir.y;
        `)};for(let t of n){let n=new y,a=q(t.x,t.z);n.position.set(t.x,a-.15,t.z),n.scale.setScalar(t.scale),n.rotation.y=e()*Math.PI*2;let o=3.2+e()*.8,s=new C(.11,.24,o,8),c=new f(s,r);c.position.y=o*.5,c.rotation.z=(e()-.5)*.08,c.castShadow=!0,c.receiveShadow=!0,n.add(c);for(let t=0;t<5;t++){let r=(.85+e()*.55)*(1-t*.08),a=new x(r,1),s=new f(a,i),c=t/5*Math.PI*2+e()*.5,l=t===0?.1:.65+e()*.45;s.position.set(Math.cos(c)*l,o*.72+t*.35+e()*.25,Math.sin(c)*l),s.scale.set(1.15,.78,1.15),s.castShadow=!0,s.receiveShadow=!0,n.add(s)}this.group.add(n)}for(let t of[{x:-7.5,z:-2,scale:.75},{x:-11.2,z:3.2,scale:.9},{x:8.2,z:-3.5,scale:.8},{x:11.8,z:2.5,scale:.85},{x:-5.4,z:-10.5,scale:.72},{x:6.4,z:-11.8,scale:.78}]){let n=new y,r=q(t.x,t.z);n.position.set(t.x,r-.08,t.z),n.scale.setScalar(t.scale);for(let t=0;t<3;t++){let r=new f(new x(.45+e()*.22,1),i);r.position.set((t-1)*.32,.22+(t===1?.12:0),(e()-.5)*.25),r.scale.set(1.2,.8,1.1),r.castShadow=!0,r.receiveShadow=!0,n.add(r)}this.group.add(n)}}_initRocks(){let e=J(31415),r=new O(.28,1),i=new t({color:`#1b2230`,roughness:.9,metalness:.06}),a=new n(r,i,42);a.castShadow=!0,a.receiveShadow=!0;let o=new E,s=0;for(;s<42;){let t=3.2+e()*19,n=e()*Math.PI*2,r=Math.cos(n)*t,i=Math.sin(n)*t-3;if(Math.hypot(r,i-2.2)<2.2)continue;let c=q(r,i);o.position.set(r,c-.06,i),o.rotation.set(e()*.5,e()*Math.PI*2,e()*.5);let l=.6+e()*1.25,u=.4+e()*.65,d=.6+e()*1.15;o.scale.set(l,u,d),o.updateMatrix(),a.setMatrixAt(s,o.matrix),s++}a.instanceMatrix.needsUpdate=!0,this.group.add(a)}_initWildflowers(){let e=J(88241),r=new ee(.032,.035,5);r.rotateX(Math.PI);let i=new t({color:`#ffffff`,roughness:.72,emissive:`#1e2845`,emissiveIntensity:.35}),a=this.windSystem.uniforms;i.onBeforeCompile=e=>{e.uniforms.uTime=a.uTime,e.uniforms.uWindStrength=a.uWindStrength,e.uniforms.uWindDir=a.uWindDir,e.vertexShader=`
        uniform float uTime;
        uniform float uWindStrength;
        uniform vec2 uWindDir;
      `+e.vertexShader,e.vertexShader=e.vertexShader.replace(`#include <begin_vertex>`,`
        #include <begin_vertex>
        vec4 instPos = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float sway = sin(uTime * 1.45 + instPos.x * 0.5 + instPos.z * 0.4) * 0.025 * (0.6 + uWindStrength * 0.6);
        transformed.x += sway * uWindDir.x;
        transformed.z += sway * uWindDir.y;
        `)};let o=new n(r,i,340),s=[new S(`#c8b6ff`),new S(`#f2e2b8`),new S(`#9ec5ff`),new S(`#e6b8d4`)],c=new E,l=0;for(;l<340;){let t=1.1+e()**.75*18,n=e()*Math.PI*2,r=Math.cos(n)*t*1.1,i=Math.sin(n)*t-2.5;if(Math.hypot(r,i-2.15)<.8)continue;let a=q(r,i);c.position.set(r,a+.12+e()*.06,i),c.rotation.set((e()-.5)*.35,e()*Math.PI*2,(e()-.5)*.35),c.scale.setScalar(.7+e()*.75),c.updateMatrix(),o.setMatrixAt(l,c.matrix),o.setColorAt(l,s[Math.floor(e()*s.length)]),l++}o.instanceMatrix.needsUpdate=!0,o.instanceColor&&(o.instanceColor.needsUpdate=!0),this.group.add(o)}update(){}dispose(){this.group.traverse(e=>{e.geometry&&e.geometry.dispose(),e.material&&e.material.dispose()})}},X=`
  attribute vec3 aOffset;
  attribute float aScale;
  attribute float aRotation;
  attribute float aLean;
  attribute float aColorMix;
  attribute float aStiffness;

  uniform float uTime;
  uniform float uWindStrength;
  uniform float uWindGust;
  uniform vec2 uWindDir;
  uniform vec3 uFireflyLights[8];
  uniform float uFireflyIntensities[8];

  varying float vHeightFrac;
  varying float vColorMix;
  varying float vFireflyGlow;
  varying float vFogDepth;
  varying vec2 vWorldXZ;

  void main() {
    vHeightFrac = clamp(position.y / 0.30, 0.0, 1.0);
    vColorMix = aColorMix;

    // Rotate blade around Y
    float c = cos(aRotation);
    float s = sin(aRotation);
    vec3 localPos = position;
    localPos.y *= aScale;
    localPos.x *= (0.85 + 0.25 * aScale);

    vec3 rotated = vec3(
      localPos.x * c - localPos.z * s,
      localPos.y,
      localPos.x * s + localPos.z * c
    );

    // Natural resting curve + non-repetitive multi-directional wind gusts from WindSystem
    float bend = vHeightFrac * vHeightFrac;
    float waveSpeed = 1.10 + (1.0 - aStiffness) * 0.65;
    float phase = aRotation * 2.3 + aColorMix * 4.1;
    float gust1 = sin(uTime * waveSpeed + aOffset.x * 0.36 + aOffset.z * 0.29 + phase * 0.35);
    float gust2 = cos(uTime * (waveSpeed * 1.58) - aOffset.x * 0.58 + aOffset.z * 0.51 + phase) * 0.45;
    float microFlutter = sin(uTime * 3.7 + phase * 1.7) * 0.16;

    float windAmp = (0.55 + uWindStrength * 0.55 + uWindGust * 0.50) * (0.72 + (1.0 - aStiffness) * 0.48);
    float sway = (gust1 + gust2 + microFlutter + 0.22) * 0.115 * windAmp * bend;
    float crossSway = (cos(uTime * 1.15 + aOffset.z * 0.36 - aOffset.x * 0.22) * 0.055 + aLean * 0.045) * bend;

    float windX = sway * uWindDir.x - crossSway * uWindDir.y;
    float windZ = sway * uWindDir.y + crossSway * uWindDir.x;

    vec3 worldPos = aOffset + rotated + vec3(windX, -abs(sway) * 0.14 * bend, windZ);

    // Compute subtle warm yellow-green illumination from nearby fireflies
    float ffGlow = 0.0;
    for (int i = 0; i < 8; i++) {
      vec3 diff = worldPos - uFireflyLights[i];
      float distSq = dot(diff, diff);
      ffGlow += uFireflyIntensities[i] / (1.0 + distSq * 0.55);
    }
    vFireflyGlow = clamp(ffGlow, 0.0, 1.2);

    vec4 mvPos = modelViewMatrix * vec4(worldPos, 1.0);
    vFogDepth = -mvPos.z;
    vWorldXZ = worldPos.xz;
    gl_Position = projectionMatrix * mvPos;
  }
`,ge=`
  uniform vec3 uFogColor;
  uniform float uFogDensity;
  uniform float uTime;
  uniform float uMoonlightBoost;

  varying float vHeightFrac;
  varying float vColorMix;
  varying float vFireflyGlow;
  varying float vFogDepth;
  varying vec2 vWorldXZ;

  void main() {
    // Deep moonlit night grass palette (avoiding crushed pitch-black roots)
    vec3 rootColor = vec3(0.032, 0.068, 0.098);
    vec3 tipA = vec3(0.095, 0.23, 0.23);
    vec3 tipB = vec3(0.13, 0.27, 0.29);
    vec3 tipColor = mix(tipA, tipB, vColorMix);

    // Subtle moving cloud shadows drifting across the moonlit hill
    float cloudWave = sin(vWorldXZ.x * 0.14 + uTime * 0.12) * cos(vWorldXZ.y * 0.11 - uTime * 0.08);
    float cloudShadow = 0.85 + 0.15 * smoothstep(-0.6, 0.7, cloudWave);

    // Moonlight rim highlight & soft tip glint
    vec3 moonRim = vec3(0.36, 0.48, 0.68) * pow(vHeightFrac, 2.0) * (0.40 + 0.48 * uMoonlightBoost) * cloudShadow;
    vec3 baseCol = mix(rootColor, tipColor, smoothstep(0.04, 0.94, vHeightFrac)) * (0.94 + 0.26 * uMoonlightBoost) * cloudShadow + moonRim;

    // Warm yellow-green firefly bounce light on nearby grass
    vec3 fireflyTint = vec3(0.68, 0.92, 0.28) * vFireflyGlow * (0.35 + 0.65 * vHeightFrac) * 0.45;
    vec3 col = baseCol + fireflyTint;

    // Exponential fog matching scene FogExp2
    float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
    col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

    gl_FragColor = vec4(col, 1.0);
  }
`,_e=class{constructor(e,t,n=`#060c1f`,r=.0085){this.scene=e,this.windSystem=t,this.maxBlades=48e3,this.fireflyLights=Array.from({length:8},()=>new A(0,-100,0)),this.fireflyIntensities=new Float32Array(8),this.uniforms={uTime:this.windSystem.uniforms.uTime,uWindStrength:this.windSystem.uniforms.uWindStrength,uWindGust:this.windSystem.uniforms.uWindGust,uWindDir:this.windSystem.uniforms.uWindDir,uFogColor:{value:new S(n)},uFogDensity:{value:r},uMoonlightBoost:{value:0},uFireflyLights:{value:this.fireflyLights},uFireflyIntensities:{value:this.fireflyIntensities}},this._initGrass()}_initGrass(){let e=new N,t=new Float32Array([-.017,0,0,.017,0,0,-.013,.1,.005,.013,.1,.005,-.007,.21,.015,.007,.21,.015,0,.3,.03]);e.setAttribute(`position`,new k(t,3)),e.setIndex([0,1,2,1,3,2,2,3,4,3,5,4,4,5,6]);let n=new h;n.index=e.index,n.attributes.position=e.attributes.position,n.instanceCount=this.maxBlades;let i=new Float32Array(this.maxBlades*3),o=new Float32Array(this.maxBlades),s=new Float32Array(this.maxBlades),c=new Float32Array(this.maxBlades),l=new Float32Array(this.maxBlades),u=new Float32Array(this.maxBlades),d=J(13379),p=0;for(;p<this.maxBlades;){let e=d()**.72*34,t=d()*Math.PI*2,n=Math.cos(t)*e*1.15,a=Math.sin(t)*e-4,f=Math.hypot(n,a-2.15);if(f<.65&&d()<.78)continue;let m=q(n,a);i[p*3]=n,i[p*3+1]=m-.02,i[p*3+2]=a;let h=Math.sin(n*.22+1.1)*Math.cos(a*.19-.7)*.18,g=r.clamp((f-.6)/1.8,.52,1);o[p]=(.52+d()*.56+h*.35)*g,s[p]=d()*Math.PI*2,c[p]=(d()-.5)*2,l[p]=d(),u[p]=d(),p++}n.setAttribute(`aOffset`,new R(i,3)),n.setAttribute(`aScale`,new R(o,1)),n.setAttribute(`aRotation`,new R(s,1)),n.setAttribute(`aLean`,new R(c,1)),n.setAttribute(`aColorMix`,new R(l,1)),n.setAttribute(`aStiffness`,new R(u,1)),this.instancedGeo=n;let m=new a({vertexShader:X,fragmentShader:ge,uniforms:this.uniforms,side:2});this.mesh=new f(n,m),this.mesh.frustumCulled=!1,this.scene.add(this.mesh)}setMoonlightBoost(e){this.uniforms.uMoonlightBoost.value=e}setQuality(e){let t={low:18e3,medium:3e4,high:this.maxBlades};this.instancedGeo.instanceCount=t[e]??this.maxBlades}update(e){if(e)for(let t=0;t<8;t++){let n=e[t];n?(this.fireflyLights[t].copy(n.position),this.fireflyIntensities[t]=n.intensity):this.fireflyIntensities[t]=0}}dispose(){this.mesh.geometry.dispose(),this.mesh.material.dispose()}},ve=class{constructor(e,t){this.scene=e,this.windSystem=t,this.group=new y,this.scene.add(this.group),this.boyRefs={},this.girlRefs={},this._createBoy(),this._createGirl()}_applyClothShader(e,t=.014,n=1.5,r=[.46,.58,.86],i=.24){let a=this.windSystem.uniforms;e.onBeforeCompile=e=>{e.uniforms.uTime=a.uTime,e.uniforms.uWindStrength=a.uWindStrength,e.uniforms.uWindGust=a.uWindGust,e.uniforms.uWindDir=a.uWindDir,e.vertexShader=`
        uniform float uTime;
        uniform float uWindStrength;
        uniform float uWindGust;
        uniform vec2 uWindDir;
      `+e.vertexShader,e.vertexShader=e.vertexShader.replace(`#include <begin_vertex>`,`
        #include <begin_vertex>
        float clothMask = smoothstep(-0.08, 0.36, position.y + 0.18);
        float amp = ${t.toFixed(4)} * (0.65 + uWindStrength * 0.55 + uWindGust * 0.45);
        float ripple = sin(uTime * ${n.toFixed(2)} + position.y * 7.2 + position.x * 4.5) * amp;
        transformed.x += ripple * clothMask * uWindDir.x;
        transformed.z += cos(uTime * ${(n*1.18).toFixed(2)} + position.y * 5.4) * amp * 0.72 * clothMask * uWindDir.y;
        `),e.fragmentShader=e.fragmentShader.replace(`#include <dithering_fragment>`,`
        float rim = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.5);
        gl_FragColor.rgb += vec3(${r[0]}, ${r[1]}, ${r[2]}) * rim * ${i.toFixed(2)};
        #include <dithering_fragment>
        `)}}_applyHairShader(e,t=.036,n=1.7,r=.24){let i=this.windSystem.uniforms;e.onBeforeCompile=e=>{e.uniforms.uTime=i.uTime,e.uniforms.uWindStrength=i.uWindStrength,e.uniforms.uWindGust=i.uWindGust,e.uniforms.uWindDir=i.uWindDir,e.vertexShader=`
        uniform float uTime;
        uniform float uWindStrength;
        uniform float uWindGust;
        uniform vec2 uWindDir;
        varying float vStrandUvY;
      `+e.vertexShader,e.vertexShader=e.vertexShader.replace(`#include <begin_vertex>`,`
        #include <begin_vertex>
        vStrandUvY = uv.y;
        // uv.y = 0 at root, 1 at feathered tip
        float tipWeight = pow(clamp(uv.y, 0.0, 1.0), 1.65);
        float lockPhase = uv.x * 6.2831;
        float windFactor = 0.60 + uWindStrength * 0.55 + uWindGust * 0.55;
        float wave1 = sin(uTime * ${n.toFixed(2)} + lockPhase + uv.y * 3.8);
        float wave2 = cos(uTime * ${(n*1.43).toFixed(2)} + lockPhase * 1.3 + uv.y * 4.5);
        transformed.x += (wave1 * 0.65 + 0.35) * ${t.toFixed(4)} * windFactor * tipWeight * uWindDir.x;
        transformed.z += (wave2 * 0.55 + 0.25) * ${(t*.85).toFixed(4)} * windFactor * tipWeight * uWindDir.y;
        transformed.y += abs(wave1) * 0.008 * windFactor * tipWeight;
        `),e.fragmentShader=`
        varying float vStrandUvY;
      `+e.fragmentShader,e.fragmentShader=e.fragmentShader.replace(`#include <dithering_fragment>`,`
        vec3 n = normalize(vNormal);
        vec3 v = normalize(vViewPosition);
        float rim = pow(1.0 - abs(dot(n, v)), 2.4);
        // Soft silky anisotropic-like moonlight band across hair curve
        float sheenBand = exp(-pow((vStrandUvY - 0.38) * 3.8, 2.0)) * 0.14;
        float tipSheen = smoothstep(0.5, 1.0, vStrandUvY) * 0.06;
        gl_FragColor.rgb += vec3(0.46, 0.58, 0.86) * (rim * ${r.toFixed(2)} + sheenBand + tipSheen);
        #include <dithering_fragment>
        `)}}_createTaperedHairLock(e,t,n,i,a=0,o=12){let s=(o+1)*5,c=new Float32Array(s*3),l=new Float32Array(s*2),u=[],d=new A(0,1,0),f=new A,p=new A,m=new A;for(let s=0;s<=o;s++){let u=s/o,h=e.getPointAt(u);e.getTangentAt(u,f).normalize(),p.crossVectors(f,d),p.lengthSq()<.001?p.set(1,0,0):p.normalize(),m.crossVectors(p,f).normalize();let g=r.lerp(t,n,u**.85),_=i*(1-u*.78);for(let e=0;e<=4;e++){let t=e/4-.5,n=Math.cos(t*Math.PI)*_,r=s*5+e;c[r*3]=h.x+p.x*(t*g)+m.x*n,c[r*3+1]=h.y+p.y*(t*g)+m.y*n,c[r*3+2]=h.z+p.z*(t*g)+m.z*n,l[r*2]=a,l[r*2+1]=u}}for(let e=0;e<o;e++)for(let t=0;t<4;t++){let n=e*5+t,r=n+1,i=(e+1)*5+t,a=i+1;u.push(n,i,r,r,i,a)}let h=new N;return h.setAttribute(`position`,new k(c,3)),h.setAttribute(`uv`,new k(l,2)),h.setIndex(u),h.computeVertexNormals(),h}_createAnatomicalTorso({height:e,widthScale:t,depthScale:n,waistPinch:i,shoulderWidth:a,foldAmp:o=.008}){let s=new C(1,1,e,32,20,!1);s.translate(0,e*.5,0);let c=s.attributes.position;for(let s=0;s<c.count;s++){let l=c.getX(s),u=c.getY(s),d=c.getZ(s),f=r.clamp(u/e,0,1),p=Math.atan2(d,l),m=Math.hypot(l,d);if(m<.001){c.setY(s,u);continue}let h=1;h=f<.35?r.lerp(1.02,i,f/.35):f<.78?r.lerp(i,a,(f-.35)/.43):r.lerp(a,.44,((f-.78)/.22)**1.3);let g=Math.sin(f*Math.PI)*-.018,_=Math.exp(-(Math.abs(p-Math.PI*.5)**2)*3.5)*-.012*Math.sin(f*Math.PI),v=Math.sin(p*4+f*11)*o*(1-Math.abs(f-.35)*1.4),y=Math.cos(p*6-f*8.5)*o*.6,b=l/m*(h+v+y)*t,x=d/m*(h+v*.7+_)*n+g;c.setXYZ(s,b,u,x)}return s.computeVertexNormals(),s}_createAnatomicalHead(e,t=1){let n=new y,i=new l(.114*t,32,24),a=i.attributes.position;for(let e=0;e<a.count;e++){let n=a.getX(e),i=a.getY(e),o=a.getZ(e),s=i/(.114*t),c=o/(.114*t);if(s<.05){let e=r.lerp(1,.72,(-Math.min(0,s))**.9);n*=e}c>.1&&s<-.2?o*=.84:c>.2&&s>0&&(o*=1.06),c<-.5&&s<-.25&&(o*=1.08),c<-.82&&Math.abs(n)<.018*t&&s>-.25&&s<.22&&(o-=.012*t),a.setXYZ(e,n*.9,i*1.08,o*.98)}i.computeVertexNormals();let o=new f(i,e);o.position.y=.132*t,o.castShadow=!0,o.receiveShadow=!0,n.add(o);let s=new l(.02*t,12,10);for(let r of[-1,1]){let i=new f(s,e);i.scale.set(.45,1.25,.72),i.position.set(r*.102*t,.122*t,.008*t),i.rotation.z=r*-.14,i.rotation.y=r*.22,n.add(i)}return n}_createSculptedLimb(t,n,i,a,o=.004,s=18){let c=new j(t.map(e=>new A(...e))),l=new e(c,s,1,14,!1),u=l.attributes.position;for(let e=0;e<=s;e++){let t=e/s,l=c.getPointAt(t),d=t<.5?r.lerp(n,i,t*2):r.lerp(i,a,(t-.5)*2),f=Math.sin(t*24)*o*Math.exp(-(((t-.5)*3.5)**2));for(let t=0;t<15;t++){let n=e*15+t;if(n>=u.count)continue;let r=u.getX(n)-l.x,i=u.getY(n)-l.y,a=u.getZ(n)-l.z,o=d+f;u.setXYZ(n,l.x+r*o,l.y+i*o,l.z+a*o)}}return l.computeVertexNormals(),l}_createBoy(){let e=J(2048),n=new y,r=-.25,i=2.2,a=q(r,i);n.position.set(r,a+.02,i),n.rotation.y=-.1,this.group.add(n);let o=new t({color:`#cfa082`,roughness:.64,metalness:.02}),s=new t({color:`#203052`,roughness:.84,metalness:.03});this._applyClothShader(s,.011,1.45,[.46,.58,.88],.25);let c=new t({color:`#141e35`,roughness:.9}),u=new t({color:`#141b2d`,roughness:.88});this._applyClothShader(u,.004,1.2,[.35,.45,.72],.14);let d=new t({color:`#1f2433`,roughness:.82}),m=new t({color:`#1b161c`,roughness:.62,metalness:.08,side:2});this._applyHairShader(m,.018,2,.24);let h=new t({color:`#282028`,roughness:.58,metalness:.1,side:2});this._applyHairShader(h,.021,2.2,.28);let g=new f(new l(.165,22,16),u);g.scale.set(1.08,.62,.96),g.position.set(0,.082,0),g.castShadow=!0,g.receiveShadow=!0,n.add(g);let _=new f(this._createSculptedLimb([[-.095,.09,-.02],[-.135,.18,-.21],[-.155,.02,-.38]],.075,.062,.048,.005),u);_.castShadow=!0,_.receiveShadow=!0,n.add(_);let v=new f(this._createSculptedLimb([[.095,.09,-.02],[.135,.16,-.23],[.145,.01,-.4]],.075,.062,.048,.005),u);v.castShadow=!0,v.receiveShadow=!0,n.add(v);let x=new b(.04,.08,6,12),S=new f(x,d);S.rotation.x=Math.PI*.42,S.position.set(-.16,.012,-.42),n.add(S);let w=new f(x,d);w.rotation.x=Math.PI*.42,w.position.set(.15,.005,-.44),n.add(w);let T=new y;T.position.set(0,.125,0),n.add(T);let E=this._createAnatomicalTorso({height:.46,widthScale:.162,depthScale:.118,waistPinch:.92,shoulderWidth:1.12,foldAmp:.011}),D=new f(E,s);D.rotation.x=-.08,D.castShadow=!0,D.receiveShadow=!0,T.add(D);let O=new f(new p(.082,.026,12,24),c);O.position.set(0,.44,.018),O.rotation.x=Math.PI*.48,T.add(O);let k=new f(new p(.114,.042,14,24,Math.PI*1.45),s);k.position.set(0,.4,.068),k.rotation.x=Math.PI*.44,k.rotation.z=-Math.PI*.22,k.castShadow=!0,T.add(k);let M=new f(this._createSculptedLimb([[-.155,.37,.005],[-.235,.19,.06],[-.3,-.01,.12]],.058,.047,.036,.004),s);M.castShadow=!0,M.receiveShadow=!0,T.add(M);let N=new f(new l(.036,12,10),o);N.scale.set(.95,.72,1.18),N.position.set(-.3,-.02,.12),T.add(N);let P=new f(this._createSculptedLimb([[.155,.37,.005],[.215,.21,-.08],[.165,.1,-.22]],.058,.047,.036,.004),s);P.castShadow=!0,P.receiveShadow=!0,T.add(P);let F=new f(new l(.034,12,10),o);F.position.set(.165,.095,-.23),T.add(F);let I=new y;I.position.set(0,.455,.012),T.add(I);let ee=new C(.044,.062,.11,16),L=new f(ee,o);L.position.y=.03,L.castShadow=!0,I.add(L),I.add(this._createAnatomicalHead(o,1.02));let R=new f(new l(.118,22,18,0,Math.PI*2,0,Math.PI*.62),m);R.scale.set(.92,1.06,1),R.position.set(0,.142,.01),R.rotation.x=-.22,I.add(R);for(let t=0;t<38;t++){let n=t%3,r=t/37-.5,i=r*Math.PI*1.32,a=.225-n*.035+(e()-.5)*.015,o=.072+n*.024,s=Math.sin(i)*o,c=Math.cos(i)*o+.012,l=.115+(1-Math.abs(r))*.035-n*.012,u=.022+(e()-.5)*.012,d=new j([new A(s*.85,a+.015,c*.85),new A(Math.sin(i)*(o+u),a-l*.45,Math.cos(i)*(o+u)+.018),new A(Math.sin(i+.08)*(o+u*.65),a-l,Math.cos(i+.08)*(o+u*.65)+.012)]),p=this._createTaperedHairLock(d,.044-n*.005,.006,.016-n*.003,e(),10),g=new f(p,n===1?h:m);g.castShadow=!0,I.add(g)}I.rotation.x=.24,I.rotation.z=-.04,this.boyRefs={root:n,torsoPivot:T,headPivot:I}}_createGirl(){let e=J(4096),n=new y,r=.16,a=2.22,o=q(r,a);n.position.set(r,o+.02,a),n.rotation.y=.14,n.rotation.z=.11,this.group.add(n);let s=new t({color:`#d8ab8e`,roughness:.62,metalness:.02}),c=new t({color:`#43264d`,roughness:.8,metalness:.04});this._applyClothShader(c,.015,1.45,[.48,.58,.88],.26);let u=new t({color:`#885484`,roughness:.58,metalness:.06,side:2,transparent:!0,opacity:.92}),d=this.windSystem.uniforms;u.onBeforeCompile=e=>{e.uniforms.uTime=d.uTime,e.uniforms.uWindStrength=d.uWindStrength,e.uniforms.uWindGust=d.uWindGust,e.uniforms.uWindDir=d.uWindDir,e.vertexShader=`
        uniform float uTime;
        uniform float uWindStrength;
        uniform float uWindGust;
        uniform vec2 uWindDir;
        varying vec2 vDupattaUv;
      `+e.vertexShader,e.vertexShader=e.vertexShader.replace(`#include <begin_vertex>`,`
        #include <begin_vertex>
        vDupattaUv = uv;
        float trail = smoothstep(0.05, 1.0, uv.x);
        float windAmp = 0.68 + uWindStrength * 0.55 + uWindGust * 0.52;
        float w1 = sin(uTime * 1.65 - uv.x * 5.8 + uv.y * 2.5);
        float w2 = cos(uTime * 2.45 - uv.x * 8.2);
        transformed.y += (w1 * 0.052 + w2 * 0.020) * windAmp * trail;
        transformed.x += (w1 * 0.038 + 0.055) * windAmp * trail * uWindDir.x;
        transformed.z += w2 * 0.032 * windAmp * trail * uWindDir.y;
        `),e.fragmentShader=`
        varying vec2 vDupattaUv;
      `+e.fragmentShader,e.fragmentShader=e.fragmentShader.replace(`#include <dithering_fragment>`,`
        float rim = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.3);
        // Subtle woven golden-silver edge border along dupatta edges
        float edgeBorder = smoothstep(0.41, 0.48, abs(vDupattaUv.y - 0.5)) * 0.22;
        gl_FragColor.rgb += vec3(0.50, 0.58, 0.86) * rim * 0.28 + vec3(0.72, 0.62, 0.45) * edgeBorder;
        #include <dithering_fragment>
        `)};let p=new t({color:`#140f17`,roughness:.58,metalness:.1,side:2});this._applyHairShader(p,.04,1.68,.26);let m=new t({color:`#211826`,roughness:.54,metalness:.12,side:2});this._applyHairShader(m,.048,1.85,.3);let h=this._createAnatomicalTorso({height:.24,widthScale:.21,depthScale:.22,waistPinch:.68,shoulderWidth:.64,foldAmp:.018}),g=new f(h,c);g.position.set(0,0,-.02),g.castShadow=!0,g.receiveShadow=!0,n.add(g);let _=new f(new l(.064,14,12),c);_.position.set(-.088,.085,-.21),n.add(_);let v=new f(new l(.064,14,12),c);v.position.set(.088,.078,-.23),n.add(v);let b=new y;b.position.set(0,.155,0),b.rotation.z=.08,n.add(b);let x=this._createAnatomicalTorso({height:.42,widthScale:.132,depthScale:.098,waistPinch:.84,shoulderWidth:1.04,foldAmp:.008}),S=new f(x,c);S.rotation.x=-.05,S.castShadow=!0,S.receiveShadow=!0,b.add(S);let w=new f(this._createSculptedLimb([[-.125,.34,.005],[-.165,.19,-.06],[-.115,.08,-.17]],.043,.034,.026,.003),c);w.castShadow=!0,b.add(w);let T=new f(this._createSculptedLimb([[.125,.34,.005],[.175,.18,-.05],[.105,.07,-.18]],.043,.034,.026,.003),c);T.castShadow=!0,b.add(T);let E=new i(.98,.36,40,14),D=E.attributes.position;for(let e=0;e<D.count;e++){let t=Math.max(0,Math.min(1,(D.getX(e)+.49)/.98)),n=D.getY(e),r=t*.44+Math.sin(t*Math.PI)*.06,i=.36-t**1.15*.52,a=.085+t*.35+n*.34;D.setXYZ(e,r,i,a)}E.computeVertexNormals();let O=new f(E,u);O.position.set(.02,.02,0),O.castShadow=!0,O.receiveShadow=!0,b.add(O);let k=new y;k.position.set(0,.405,.008),b.add(k);let M=new f(new C(.036,.048,.1,16),s);M.position.y=.025,M.castShadow=!0,k.add(M),k.add(this._createAnatomicalHead(s,.94));let N=new f(new l(.112,22,18,0,Math.PI*2,0,Math.PI*.64),p);N.scale.set(.92,1.07,1),N.position.set(0,.135,.01),N.rotation.x=-.2,k.add(N);for(let t=0;t<48;t++){let n=t%3,r=t/47-.5,i=r*Math.PI*1.18,a=.21-n*.02+(e()-.5)*.012,o=.088+n*.012,s=(.42+(1-Math.abs(r)*1.2)*.11)*(n===2?.94:1),c=Math.sin(i)*o,l=Math.cos(i)*o+.012,u=.024+n*.008,d=(e()-.5)*.035,h=new j([new A(c*.85,a,l*.85),new A(c*1.12,a-s*.3,l*1.15+.025),new A(c*1.18+d,a-s*.65,l*1.18+.045+u),new A(c*1.08+d*1.4,a-s,l*1.12+.055)]),g=this._createTaperedHairLock(h,n===0?.052:n===1?.042:.028,.005,n===0?.014:.01,e(),14),_=new f(g,n===2?m:p);_.castShadow=!0,k.add(_)}k.rotation.x=.22,k.rotation.z=.28,this.girlRefs={root:n,torsoPivot:b,headPivot:k}}update(e){if(this.boyRefs.torsoPivot){let t=Math.sin(e*1.12)*.7+Math.sin(e*.53)*.3;this.boyRefs.torsoPivot.scale.set(1+t*.011,1+t*.015,1+t*.014),this.boyRefs.headPivot.rotation.x=.24+Math.sin(e*.34)*.028+Math.sin(e*.13)*.016,this.boyRefs.headPivot.rotation.y=Math.sin(e*.19+.5)*.048}if(this.girlRefs.torsoPivot){let t=Math.sin(e*1.22+1.4)*.7+Math.sin(e*.57+.9)*.3;this.girlRefs.torsoPivot.scale.set(1+t*.01,1+t*.014,1+t*.013),this.girlRefs.headPivot.rotation.x=.22+Math.sin(e*.4+1.1)*.016,this.girlRefs.headPivot.rotation.y=Math.sin(e*.23+2.2)*.02,this.girlRefs.headPivot.rotation.z=.28+Math.sin(e*.55+.8)*.01}}dispose(){this.group.traverse(e=>{e.geometry&&e.geometry.dispose(),e.material&&e.material.dispose()})}},ye=`
  attribute float aSize;
  attribute float aAlpha;

  uniform float uPixelRatio;

  varying float vAlpha;

  void main() {
    vAlpha = aAlpha;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPos;
    float distScale = 12.0 / max(-mvPos.z, 1.5);
    gl_PointSize = clamp(aSize * uPixelRatio * distScale, 1.5, 42.0);
  }
`,be=`
  uniform float uFireflyReveal;
  varying float vAlpha;

  void main() {
    if (vAlpha <= 0.01 || uFireflyReveal <= 0.01) discard;

    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    if (d > 0.5) discard;

    // Bright yellow-green core + soft warm halo
    float core = exp(-d * d * 28.0);
    float halo = exp(-d * 5.5) * 0.55;
    float intensity = (core + halo) * smoothstep(0.5, 0.08, d);

    vec3 coreColor = vec3(0.95, 1.0, 0.62);
    vec3 haloColor = vec3(0.58, 0.92, 0.24);
    vec3 col = mix(haloColor, coreColor, core);

    gl_FragColor = vec4(col, intensity * vAlpha * uFireflyReveal);
  }
`,xe=class{constructor(e){this.scene=e,this.maxCount=560,this.activeCount=this.maxCount,this.trailLength=6,this.totalPoints=this.maxCount*this.trailLength,this.fireflies=[],this.heroLights=[],this.heroData=[],this.gatherActive=!1,this.gatherTarget=new A,this.scatterEnergy=0,this._initFireflies(),this._initAtmosphericMotes(),this._initPointLights()}_initFireflies(){let e=J(77331),t=new Float32Array(this.totalPoints*3),n=new Float32Array(this.totalPoints),r=new Float32Array(this.totalPoints);for(let t=0;t<this.maxCount;t++){let n=t>=8&&t<36,r=t>=36&&t<52,i,a,o;if(n)i=(e()-.5)*6.5,a=3.2+e()*2.6,o=q(i,a)+.45+e()*1.4;else if(r)i=(e()-.5)*4.5,a=3.6+e()*1.8,o=q(i,a)+.7+e()*1.2;else{let t=e()**.78*28,n=e()*Math.PI*2;i=Math.cos(n)*t*1.2,a=Math.sin(n)*t-4.5,o=q(i,a)+.35+e()*2.4}let s=[];for(let e=0;e<this.trailLength;e++)s.push(new A(i,o,a));this.fireflies.push({basePos:new A(i,o,a),position:new A(i,o,a),currentPos:new A(i,o,a),trail:s,phase:e()*Math.PI*2,speedX:.25+e()*.45,speedY:.3+e()*.5,speedZ:.22+e()*.42,radius:.6+e()*1.8,pulseSpeed:.55+e()*1.15,pulsePhase:e()*Math.PI*2,cycleSpeed:.12+e()*.18,cyclePhase:e()*Math.PI*2,baseSize:n||r?3.8+e()*2.8:2.2+e()*2.6,intensity:0,isHero:t<8,isCameraVisitor:r})}this.geo=new N,this.geo.setAttribute(`position`,new k(t,3)),this.geo.setAttribute(`aSize`,new k(n,1)),this.geo.setAttribute(`aAlpha`,new k(r,1)),this.uniforms={uPixelRatio:{value:Math.min(window.devicePixelRatio||1,2)},uFireflyReveal:{value:1}},this.mat=new a({vertexShader:ye,fragmentShader:be,uniforms:this.uniforms,transparent:!0,depthWrite:!1,blending:2}),this.points=new u(this.geo,this.mat),this.points.frustumCulled=!1,this.scene.add(this.points)}_initAtmosphericMotes(){let e=J(55109),t=new Float32Array(480);this.moteSeeds=[];for(let n=0;n<160;n++){let r=(e()-.5)*26,i=(e()-.5)*26-2,a=q(r,i)+.4+e()*4.5;t[n*3]=r,t[n*3+1]=a,t[n*3+2]=i,this.moteSeeds.push({x:r,y:a,z:i,phase:e()*Math.PI*2,speed:.15+e()*.25})}this.moteGeo=new N,this.moteGeo.setAttribute(`position`,new k(t,3)),this.moteMat=new m({color:`#9db8ff`,size:.045,transparent:!0,opacity:.28,blending:2,depthWrite:!1}),this.motes=new u(this.moteGeo,this.moteMat),this.scene.add(this.motes)}interactAt(e){return this.gatherActive?(this.gatherActive=!1,this.scatterEnergy=1):(this.gatherActive=!0,this.gatherTarget.copy(e),this.gatherTarget.y=q(e.x,e.z)+.55,this.scatterEnergy=0),this.gatherActive}_initPointLights(){for(let e=0;e<3;e++){let e=new s(`#b6f252`,.45,5.2,2);this.scene.add(e),this.heroLights.push(e)}for(let e=0;e<8;e++){let t=this.fireflies[e],n=e/8*Math.PI*2,r=1.6+e%3*1.4;t.basePos.x=Math.cos(n)*r*1.4,t.basePos.z=2+Math.sin(n)*r-1.2,t.basePos.y=q(t.basePos.x,t.basePos.z)+.55+e%2*.45,this.heroData.push({position:t.position,intensity:0})}}update(e,t=.016){let n=this.geo.attributes.position,i=this.geo.attributes.aSize,a=this.geo.attributes.aAlpha;this.scatterEnergy=Math.max(0,this.scatterEnergy-t*.45);let o=1-Math.exp(-t*2.4);for(let t=0;t<this.activeCount;t++){let s=this.fireflies[t],c=e,l=s.basePos.x+Math.sin(c*s.speedX+s.phase)*s.radius+Math.cos(c*.21+s.phase)*.5,u=s.basePos.z+Math.cos(c*s.speedZ+s.phase*1.3)*s.radius;s.isCameraVisitor&&!this.gatherActive&&(u+=Math.sin(c*.24+s.phase)*1.45);let d=q(l,u)+.22,f=Math.max(d,s.basePos.y+Math.sin(c*s.speedY+s.phase*.7)*.55);if(this.gatherActive){if(s.basePos.distanceTo(this.gatherTarget)<11.5){let e=c*(.45+t%5*.08)+s.phase,n=.45+t%7*.22;l=this.gatherTarget.x+Math.cos(e)*n,u=this.gatherTarget.z+Math.sin(e)*n,f=this.gatherTarget.y+Math.sin(c*1.2+s.phase)*.35+t%4*.12}}else if(this.scatterEnergy>.01){let e=s.currentPos.x-this.gatherTarget.x,t=s.currentPos.z-this.gatherTarget.z,n=Math.hypot(e,t)||1;l+=e/n*this.scatterEnergy*2.4,u+=t/n*this.scatterEnergy*2.4,f+=this.scatterEnergy*.65}s.currentPos.x+=(l-s.currentPos.x)*o,s.currentPos.y+=(f-s.currentPos.y)*o,s.currentPos.z+=(u-s.currentPos.z)*o;for(let e=this.trailLength-1;e>0;e--)s.trail[e].copy(s.trail[e-1]);s.position.copy(s.currentPos),s.trail[0].copy(s.position);let p=.55+.45*Math.sin(c*s.pulseSpeed+s.pulsePhase),m=Math.sin(c*s.cycleSpeed+s.cyclePhase),h=p*(s.isHero?.45+.55*Math.max(0,m*.5+.5):r.smoothstep(m,-.25,.45));s.intensity=h,t<8&&(this.heroData[t].position.copy(s.position),this.heroData[t].intensity=h),t<3&&(this.heroLights[t].position.copy(s.position),this.heroLights[t].intensity=h*.65);for(let e=0;e<this.trailLength;e++){let r=t*this.trailLength+e,o=s.trail[e],c=(1-e/this.trailLength)**1.85;n.setXYZ(r,o.x,o.y,o.z),i.setX(r,s.baseSize*(.45+.55*c)),a.setX(r,h*c*(e===0?1:.42))}}if(n.needsUpdate=!0,i.needsUpdate=!0,a.needsUpdate=!0,this.moteGeo){let t=this.moteGeo.attributes.position;for(let n=0;n<this.moteSeeds.length;n++){let r=this.moteSeeds[n];t.setXYZ(n,r.x+Math.sin(e*r.speed+r.phase)*.65,r.y+Math.cos(e*r.speed*.8+r.phase)*.35,r.z+Math.cos(e*r.speed*.7+r.phase)*.55)}t.needsUpdate=!0}}getHeroFireflies(){return this.heroData}setIntroReveal(e){this.uniforms.uFireflyReveal.value=e,this.moteMat&&(this.moteMat.opacity=.28*e)}setQuality(e){let t={low:240,medium:400,high:this.maxCount};this.activeCount=t[e]??this.maxCount,this.geo.setDrawRange(0,this.activeCount*this.trailLength)}setPixelRatio(e){this.uniforms.uPixelRatio.value=e}dispose(){this.geo.dispose(),this.mat.dispose(),this.moteGeo&&this.moteGeo.dispose(),this.moteMat&&this.moteMat.dispose()}},Se=`night_stars_custom_config_v1`,Z={mainHeading:`A Night Under The Stars`,subtitle:`A quiet moment beneath the moonlight`,specialDate:``,characterLabels:{boy:``,girl:``,show:!0},hiddenStar:{label:`A Quiet Star`,message:`Some nights become memories that stay with us forever.`},memoryPoints:{moon:{label:`Beneath the Moon`,message:`Some moments are beautiful without needing words.`},fireflies:{label:`Among the Fireflies`,message:`Even the smallest lights can make the darkest night beautiful.`},hill:{label:`On the Grassy Hill`,message:`Sometimes, just sitting together is enough.`}},constellation:{completedMessage:`A quiet constellation, connected under the same sky.`},finalMessage:{heading:`For You, Under These Stars`,message:`No matter how busy the days get or how quiet the night feels, I hope you always look up and remember how peaceful it is to simply share this sky together.`,closeLabel:`Return to the Night`}};function Ce(){return JSON.parse(JSON.stringify(Z))}function we(e){if(!e||typeof e!=`string`)return``;let t=e.trim();if(!t)return``;let n=/^(\d{4})-(\d{2})-(\d{2})$/.exec(t),r;if(n){let e=Number(n[1]),t=Number(n[2])-1,i=Number(n[3]);if(r=new Date(e,t,i),r.getFullYear()!==e||r.getMonth()!==t||r.getDate()!==i)return``}else r=new Date(t);return Number.isNaN(r.getTime())?``:r.toLocaleDateString(`en-US`,{year:`numeric`,month:`long`,day:`numeric`})}function Te(e){let t=Ce();if(!e||typeof e!=`object`)return t;let n=(e,t,n=300)=>typeof e==`string`?e.trim().slice(0,n):t;if(typeof e.mainHeading==`string`&&e.mainHeading.trim()&&(t.mainHeading=n(e.mainHeading,t.mainHeading,80)),typeof e.subtitle==`string`&&(t.subtitle=n(e.subtitle,t.subtitle,120)),typeof e.specialDate==`string`&&(t.specialDate=n(e.specialDate,``,40)),e.characterLabels&&typeof e.characterLabels==`object`&&(t.characterLabels.boy=n(e.characterLabels.boy,``,32),t.characterLabels.girl=n(e.characterLabels.girl,``,32),typeof e.characterLabels.show==`boolean`&&(t.characterLabels.show=e.characterLabels.show)),e.hiddenStar&&typeof e.hiddenStar==`object`&&e.hiddenStar.message?.trim()&&(t.hiddenStar.message=n(e.hiddenStar.message,t.hiddenStar.message,260)),e.memoryPoints&&typeof e.memoryPoints==`object`)for(let r of[`moon`,`fireflies`,`hill`]){let i=e.memoryPoints[r];i&&typeof i==`object`&&typeof i.message==`string`&&i.message.trim()&&(t.memoryPoints[r].message=n(i.message,t.memoryPoints[r].message,260))}return e.finalMessage&&typeof e.finalMessage==`object`&&(typeof e.finalMessage.heading==`string`&&e.finalMessage.heading.trim()&&(t.finalMessage.heading=n(e.finalMessage.heading,t.finalMessage.heading,100)),typeof e.finalMessage.message==`string`&&e.finalMessage.message.trim()&&(t.finalMessage.message=n(e.finalMessage.message,t.finalMessage.message,600))),t}function Ee(){try{let e=localStorage.getItem(Se);return e?Te(JSON.parse(e)):Ce()}catch{return Ce()}}function De(e){let t=Te(e);try{localStorage.setItem(Se,JSON.stringify(t))}catch{}return t}function Oe(){try{localStorage.removeItem(Se)}catch{}return Ce()}var Q=class{constructor(e,t={}){this.scene=e,this.config=t.config||Z,this.onShowMessage=t.onShowMessage||null,this.onConstellationChange=t.onConstellationChange||null,this.group=new y,this.scene.add(this.group),this.interactiveMeshes=[],this.memoryOrbs=[],this.constellationStars=[],this.selectedStars=[],this.constellationLine=null,this.constellationPulse=0,this.hiddenStarPulse=0,this._initHiddenStar(),this._initMemoryPoints(),this._initConstellation()}_createSoftOrbTexture(){let e=document.createElement(`canvas`);e.width=64,e.height=64;let t=e.getContext(`2d`),n=t.createRadialGradient(32,32,0,32,32,32);return n.addColorStop(0,`rgba(255, 248, 220, 1)`),n.addColorStop(.28,`rgba(245, 216, 140, 0.72)`),n.addColorStop(.65,`rgba(155, 190, 255, 0.2)`),n.addColorStop(1,`rgba(0, 0, 0, 0)`),t.fillStyle=n,t.fillRect(0,0,64,64),new T(e)}_initHiddenStar(){let e=this._createSoftOrbTexture();this.orbTexture=e;let t=new l(1.4,12,12),n=new D({visible:!1});this.hiddenStarHit=new f(t,n),this.hiddenStarHit.position.set(-16.5,21,-54),this.hiddenStarHit.userData={storyType:`hiddenStar`},this.group.add(this.hiddenStarHit),this.interactiveMeshes.push(this.hiddenStarHit);let r=new v({map:e,color:`#ffe599`,transparent:!0,opacity:.95,blending:2,depthWrite:!1,fog:!1});this.hiddenStarSprite=new c(r),this.hiddenStarSprite.scale.set(2.8,2.8,1),this.hiddenStarHit.add(this.hiddenStarSprite)}_initMemoryPoints(){let e=[{key:`moon`,pos:new A(8.5,20.5,-54),hitRadius:1.5,spriteScale:2.2,color:`#cfe2ff`},{key:`fireflies`,pos:new A(2.2,q(2.2,.1)+.95,.1),hitRadius:.42,spriteScale:.58,color:`#e9ff9e`},{key:`hill`,pos:new A(-1.85,q(-1.85,1.35)+.52,1.35),hitRadius:.4,spriteScale:.52,color:`#f5d88c`}];for(let t of e){let e=new f(new l(t.hitRadius,12,12),new D({visible:!1}));e.position.copy(t.pos),e.userData={storyType:`memoryPoint`,key:t.key},this.group.add(e),this.interactiveMeshes.push(e);let n=new c(new v({map:this.orbTexture,color:t.color,transparent:!0,opacity:.82,blending:2,depthWrite:!1,fog:!1}));n.scale.set(t.spriteScale,t.spriteScale,1),e.add(n),this.memoryOrbs.push({hit:e,sprite:n,baseY:t.pos.y,baseScale:t.spriteScale,phase:Math.random()*Math.PI*2})}}_initConstellation(){let e=[[-8.5,14.5,-56],[-5.2,17,-56],[-1.5,18.2,-56],[2.2,17.4,-56],[5.4,15.2,-56],[7.8,13,-56]];e.forEach((e,t)=>{let n=new f(new l(1.15,10,10),new D({visible:!1}));n.position.set(e[0],e[1],e[2]),n.userData={storyType:`constellationStar`,index:t},this.group.add(n),this.interactiveMeshes.push(n);let r=new c(new v({map:this.orbTexture,color:`#cad8ff`,transparent:!0,opacity:.72,blending:2,depthWrite:!1,fog:!1}));r.scale.set(1.45,1.45,1),n.add(r),this.constellationStars.push({hit:n,sprite:r,selected:!1,index:t})});let t=new N,n=e.length;t.setAttribute(`position`,new k(new Float32Array(n*3),3)),t.setDrawRange(0,0);let r=new g({color:`#ffe28a`,transparent:!0,opacity:.92,blending:2,depthWrite:!1,fog:!1});this.constellationLine=new L(t,r),this.constellationLine.frustumCulled=!1,this.group.add(this.constellationLine)}setConfig(e){this.config=e}handleHit(e){let t=e.userData;if(!t)return!1;if(t.storyType===`hiddenStar`)return this.hiddenStarPulse=1,this.onShowMessage&&this.onShowMessage(this.config.hiddenStar.label,this.config.hiddenStar.message,{isHiddenStar:!0}),!0;if(t.storyType===`memoryPoint`){let e=this.config.memoryPoints[t.key];return e&&this.onShowMessage&&this.onShowMessage(e.label,e.message),!0}if(t.storyType===`constellationStar`){let e=this.constellationStars[t.index];return e?(e.selected||(e.selected=!0,e.sprite.material.color.set(`#ffe7a3`),e.sprite.material.opacity=1,this.selectedStars.push(e),this._updateConstellationLine(),this.onConstellationChange&&this.onConstellationChange(this.selectedStars.length,this.constellationStars.length),this.selectedStars.length===this.constellationStars.length&&(this.constellationPulse=1,this.onShowMessage&&this.onShowMessage(`Constellation`,this.config.constellation.completedMessage))),!0):!1}return!1}_updateConstellationLine(){let e=this.constellationLine.geometry.attributes.position;for(let t=0;t<this.selectedStars.length;t++){let n=this.selectedStars[t].hit.position;e.setXYZ(t,n.x,n.y,n.z)}e.needsUpdate=!0,this.constellationLine.geometry.setDrawRange(0,this.selectedStars.length),this.constellationLine.geometry.computeBoundingSphere()}resetConstellation(){this.selectedStars=[],this.constellationPulse=0;for(let e of this.constellationStars)e.selected=!1,e.sprite.material.color.set(`#cad8ff`),e.sprite.material.opacity=.72;this.constellationLine.geometry.setDrawRange(0,0),this.onConstellationChange&&this.onConstellationChange(0,this.constellationStars.length)}getInteractiveMeshes(){return this.interactiveMeshes}update(e,t,n=1){if(this.group.visible=n>.05,!this.group.visible)return;this.hiddenStarPulse=Math.max(0,this.hiddenStarPulse-t*1.4);let r=2.6+Math.sin(e*2.2)*.32+this.hiddenStarPulse*1.5;this.hiddenStarSprite.scale.set(r,r,1),this.hiddenStarSprite.material.opacity=(.75+Math.sin(e*2.2)*.15)*n;for(let t of this.memoryOrbs){t.hit.position.y=t.baseY+Math.sin(e*1.3+t.phase)*.08;let r=t.baseScale*(.92+Math.sin(e*1.8+t.phase)*.12);t.sprite.scale.set(r,r,1),t.sprite.material.opacity=(.68+Math.sin(e*1.8+t.phase)*.18)*n}this.constellationPulse>0&&(this.constellationPulse=Math.max(0,this.constellationPulse-t*.5));for(let t of this.constellationStars){let n=t.selected?1.85+Math.sin(e*3+t.index)*.22+this.constellationPulse*.5:1.4+Math.sin(e*1.5+t.index)*.12;t.sprite.scale.set(n,n,1)}this.constellationLine.material.opacity=(.82+this.constellationPulse*.18)*n}dispose(){this.orbTexture&&this.orbTexture.dispose(),this.group.traverse(e=>{e.geometry&&e.geometry.dispose(),e.material&&e.material.dispose()})}},ke={uniforms:{tDiffuse:{value:null},uVignette:{value:.22}},vertexShader:`
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,fragmentShader:`
    uniform sampler2D tDiffuse;
    uniform float uVignette;
    varying vec2 vUv;
    void main() {
      vec4 tex = texture2D(tDiffuse, vUv);
      vec3 col = tex.rgb;

      // Subtle filmic night color grading: soft navy shadow lift, gentle warm highlights
      float luma = dot(col, vec3(0.299, 0.587, 0.114));
      col += vec3(0.012, 0.018, 0.036) * (1.0 - smoothstep(0.0, 0.35, luma));
      col = mix(col, col * vec3(1.02, 1.01, 0.99), smoothstep(0.45, 0.95, luma));

      vec2 centered = vUv - 0.5;
      float dist = dot(centered, centered);
      float vig = 1.0 - smoothstep(0.20, 0.75, dist) * uVignette;
      gl_FragColor = vec4(col * vig, tex.a);
    }
  `},Ae=class{constructor(e,t=`high`,n={}){this.container=e,this.clock=new P,this.rafId=null,this.disposed=!1,this.quality=t,this.onIntroProgress=n.onIntroProgress||null,this.onLoadProgress=n.onLoadProgress||null,this.onShowMessage=n.onShowMessage||null,this.onConstellationChange=n.onConstellationChange||null,this.onCharacterProject=n.onCharacterProject||null,this.reducedMotion=!!n.reducedMotion,this._savedCamPos=new A,this._desiredCamPos=new A,this._ndcVec=new I,this._projBoy=new A,this._projGirl=new A,this.fogColor=`#060c1f`,this.fogDensity=.0072,this.cameraPresets={landscape:{pos:new A(.15,4.9,6.9),target:new A(.45,4.85,-12),minPolar:Math.PI*.22,maxPolar:Math.PI*.535},couple:{pos:new A(.72,4.15,4.35),target:new A(-.05,3.85,2.05),minPolar:Math.PI*.25,maxPolar:Math.PI*.535},sky:{pos:new A(.15,4.35,5.2),target:new A(1.2,13.5,-24),minPolar:Math.PI*.15,maxPolar:Math.PI*.72}},this.cameraMode=`landscape`,this.defaultCamPos=this.cameraPresets.landscape.pos.clone(),this.defaultTarget=this.cameraPresets.landscape.target.clone(),this.activePresetPos=this.defaultCamPos.clone(),this.activePresetTarget=this.defaultTarget.clone(),this.isTransitioningCamera=!1,this.cinematicMode=!1,this.moonlightMode=!1,this.moonlightBlend=0,this.pointerNorm=new I(0,0),this.parallaxOffset=new I(0,0),this.raycaster=new o,this.pointerDownPos=new I,this._reportProgress(15,`Initializing renderer & lighting...`),this._initRenderer(),this._initScene(),this._initLighting(),this._initPostProcessing(),this._initControls(),this._bindEvents(),this._reportProgress(35,`Creating night sky & Milky Way...`),this.windSystem=new ce,this.skySystem=new he(this.scene),this._reportProgress(58,`Sculpting hill, trees & meadow grass...`),this.terrainSystem=new Y(this.scene,this.windSystem),this.grassSystem=new _e(this.scene,this.windSystem,this.fogColor,this.fogDensity),this._reportProgress(80,`Preparing characters & fireflies...`),this.characterSystem=new ve(this.scene,this.windSystem),this.fireflySystem=new xe(this.scene),this.storySystem=new Q(this.scene,{config:n.storyConfig,onShowMessage:this.onShowMessage,onConstellationChange:this.onConstellationChange}),this._reportProgress(95,`Calibrating moonlight...`),this.setQuality(this.quality),this._initIntro(),this._reportProgress(100,`Ready`),this._animate()}_reportProgress(e,t){this.onLoadProgress&&this.onLoadProgress(e,t)}_initIntro(){this.introDuration=9.2,this.introElapsed=0,this.introPosCurve=new j([new A(0,7.6,-15.5),new A(-1.4,6.4,-5),new A(-.7,5.1,2.8),this.cameraPresets.landscape.pos.clone()]),this.introTargetCurve=new j([new A(.5,22,-70),new A(.8,7.8,-32),new A(.35,4.7,-11),this.cameraPresets.landscape.target.clone()]),this.reducedMotion?(this.introState=`done`,this.skySystem.setIntroReveal(1,1,1),this.fireflySystem.setIntroReveal(1),this.controls.enabled=!0):(this.introState=`running`,this.controls.enabled=!1,this.skySystem.setIntroReveal(.04,.12,0),this.fireflySystem.setIntroReveal(0),this.moonLight.intensity=.08,this.hemiLight.intensity=.14,this.coupleRim.intensity=.06,this.camera.position.copy(this.introPosCurve.getPoint(0)),this.camera.lookAt(this.introTargetCurve.getPoint(0)))}skipIntro(){this.introState!==`done`&&(this.introState=`done`,this.skySystem.setIntroReveal(1,1,1),this.fireflySystem.setIntroReveal(1),this.camera.position.copy(this.activePresetPos),this.controls.target.copy(this.activePresetTarget),this.controls.enabled=!0,this.controls.update(),this.onIntroProgress&&this.onIntroProgress(this.introDuration,`done`))}enterExploreMode(){this.introState=`done`,this.controls.enabled=!0,this.controls.target.copy(this.activePresetTarget),this.controls.update(),this.onIntroProgress&&this.onIntroProgress(this.introDuration,`done`)}_getDprForQuality(e){let t=window.devicePixelRatio||1;return e===`low`?1:e===`medium`?Math.min(t,1.5):Math.min(t,2)}_initRenderer(){let e=this.container.clientWidth||window.innerWidth,t=this.container.clientHeight||window.innerHeight,n=this._getDprForQuality(this.quality);this.renderer=new F({antialias:this.quality!==`low`,powerPreference:`high-performance`}),this.renderer.setPixelRatio(n),this.renderer.setSize(e,t),this.renderer.toneMapping=4,this.renderer.toneMappingExposure=1.02,this.renderer.shadowMap.enabled=!0,this.renderer.shadowMap.type=2,this.container.appendChild(this.renderer.domElement)}_initScene(){this.scene=new _,this.scene.background=new S(`#040814`),this.scene.fog=new w(this.fogColor,this.fogDensity);let e=(this.container.clientWidth||window.innerWidth)/(this.container.clientHeight||window.innerHeight),t=e<.85?62:52;this.camera=new d(t,e,.1,600),this.camera.position.copy(this.defaultCamPos)}_initLighting(){this.hemiLight=new te(`#2a4278`,`#080e1c`,.65),this.scene.add(this.hemiLight),this.moonLight=new M(`#b8ccf5`,1.48),this.moonLight.position.set(14,42,-90),this.moonLight.castShadow=!0,this.moonLight.shadow.mapSize.set(1024,1024),this.moonLight.shadow.camera.near=10,this.moonLight.shadow.camera.far=160,this.moonLight.shadow.camera.left=-22,this.moonLight.shadow.camera.right=22,this.moonLight.shadow.camera.top=22,this.moonLight.shadow.camera.bottom=-22,this.moonLight.shadow.bias=-6e-4,this.scene.add(this.moonLight);let e=new M(`#5c6ba8`,.36);e.position.set(-8,12,14),this.scene.add(e),this.coupleRim=new s(`#9ab6ff`,.58,4.2,1.8),this.coupleRim.position.set(0,4.5,1.1),this.scene.add(this.coupleRim)}_initPostProcessing(){let e=this.container.clientWidth||window.innerWidth,t=this.container.clientHeight||window.innerHeight;this.composer=new re(this.renderer),this.composer.addPass(new oe(this.scene,this.camera)),this.bloomPass=new ie(new I(e,t),.26,.5,.86),this.composer.addPass(this.bloomPass),this.vignettePass=new ne(ke),this.composer.addPass(this.vignettePass),this.composer.addPass(new se)}_initControls(){this.controls=new ae(this.camera,this.renderer.domElement),this.controls.target.copy(this.defaultTarget),this.controls.enableDamping=!0,this.controls.dampingFactor=.05,this.controls.enablePan=!1,this.controls.rotateSpeed=.45,this.controls.zoomSpeed=.65,this.controls.minDistance=3.2,this.controls.maxDistance=26,this.controls.minPolarAngle=Math.PI*.25,this.controls.maxPolarAngle=Math.PI*.535,this.controls.minAzimuthAngle=-Math.PI*.42,this.controls.maxAzimuthAngle=Math.PI*.42,this.controls.update()}_bindEvents(){this._onResize=()=>this.handleResize(),window.addEventListener(`resize`,this._onResize),this._onPointerMove=e=>{let t=e.clientX/window.innerWidth*2-1,n=e.clientY/window.innerHeight*2-1;if(this.pointerNorm.set(t,n),this.introState===`done`&&this.storySystem){let t=this.renderer.domElement.getBoundingClientRect();this._ndcVec.set((e.clientX-t.left)/t.width*2-1,-((e.clientY-t.top)/t.height)*2+1),this.raycaster.setFromCamera(this._ndcVec,this.camera);let n=this.raycaster.intersectObjects(this.storySystem.getInteractiveMeshes(),!1);this.renderer.domElement.style.cursor=n.length>0?`pointer`:``}},window.addEventListener(`pointermove`,this._onPointerMove,{passive:!0}),this._onPointerDown=e=>{this.pointerDownPos.set(e.clientX,e.clientY)},this.renderer.domElement.addEventListener(`pointerdown`,this._onPointerDown,{passive:!0}),this._onPointerUp=e=>{if(this.introState!==`done`||Math.hypot(e.clientX-this.pointerDownPos.x,e.clientY-this.pointerDownPos.y)>8)return;let t=this.renderer.domElement.getBoundingClientRect();this._ndcVec.set((e.clientX-t.left)/t.width*2-1,-((e.clientY-t.top)/t.height)*2+1),this.raycaster.setFromCamera(this._ndcVec,this.camera);let n=this.raycaster.intersectObjects(this.storySystem.getInteractiveMeshes(),!1);if(n.length>0&&this.storySystem.handleHit(n[0].object))return;let r=this.raycaster.intersectObject(this.terrainSystem.terrainMesh,!1);r.length>0&&this.fireflySystem.interactAt(r[0].point)},this.renderer.domElement.addEventListener(`pointerup`,this._onPointerUp)}setQuality(e){this.quality=e;let t=this._getDprForQuality(e),n=this.container.clientWidth||window.innerWidth,r=this.container.clientHeight||window.innerHeight;this.renderer.setPixelRatio(t),this.renderer.setSize(n,r),this.renderer.shadowMap.enabled=e!==`low`,this.moonLight.castShadow=e!==`low`,this.composer.setPixelRatio(t),this.composer.setSize(n,r),this.bloomPass.enabled=e!==`low`,this.vignettePass.enabled=e!==`low`,this.skySystem.setQuality(e),this.skySystem.setPixelRatio(t),this.grassSystem.setQuality(e),this.fireflySystem.setQuality(e),this.fireflySystem.setPixelRatio(t)}handleResize(){if(this.disposed)return;let e=this.container.clientWidth||window.innerWidth,t=this.container.clientHeight||window.innerHeight,n=this._getDprForQuality(this.quality);this.camera.aspect=e/t,this.camera.fov=this.camera.aspect<.85?62:52,this.camera.updateProjectionMatrix(),this.renderer.setPixelRatio(n),this.renderer.setSize(e,t),this.composer.setPixelRatio(n),this.composer.setSize(e,t),this.bloomPass.setSize(e,t),this.skySystem.setPixelRatio(n),this.fireflySystem.setPixelRatio(n)}setCameraMode(e){let t=this.cameraPresets[e];t&&(this.cameraMode=e,this.activePresetPos.copy(t.pos),this.activePresetTarget.copy(t.target),this.controls.minPolarAngle=t.minPolar,this.controls.maxPolarAngle=t.maxPolar,this.isTransitioningCamera=!0)}resetCamera(){this.setCameraMode(`landscape`)}setCinematicMode(e){this.cinematicMode=e,e&&(this.isTransitioningCamera=!1)}setWindMode(e){this.windSystem.setMode(e)}setMoonlightMode(e){this.moonlightMode=e,this.skySystem.setMoonlightMode(e)}triggerShootingStar(){this.skySystem.triggerShootingStar(!0)}resetConstellation(){this.storySystem.resetConstellation()}setStoryConfig(e){this.storySystem.setConfig(e)}_animate(){if(this.disposed)return;this.rafId=requestAnimationFrame(()=>this._animate());let e=Math.min(this.clock.getDelta(),.05),t=this.clock.elapsedTime;this.windSystem.update(t,e),this.skySystem.update(t,e,this.camera),this.terrainSystem.update(),this.characterSystem.update(t),this.fireflySystem.update(t,e),this.grassSystem.update(this.fireflySystem.getHeroFireflies()),this.storySystem.update(t,e,+(this.introState===`done`));let n=1;if(this.introState===`running`){this.introElapsed+=e;let t=this.introElapsed,r=Math.min(1,t/this.introDuration),i=r*r*r*(r*(r*6-15)+10),a=(e,t,n)=>{let r=Math.max(0,Math.min(1,(n-e)/(t-e)));return r*r*(3-2*r)},o=.04+.96*a(0,2.8,t),s=.12+.88*a(.15,2.2,t),c=a(1.8,4.8,t),l=a(4,7.4,t);n=.12+.88*a(1.8,6.8,t),this.skySystem.setIntroReveal(o,s,c),this.fireflySystem.setIntroReveal(l);let u=this.introPosCurve.getPoint(i),d=this.introTargetCurve.getPoint(i);this.camera.position.copy(u),this.controls.target.copy(d),this.camera.lookAt(d),this.onIntroProgress&&this.onIntroProgress(t,r>=1?`awaiting_explore`:`running`),r>=1&&(this.introState=`awaiting_explore`)}let r=+!!this.moonlightMode;if(this.moonlightBlend+=(r-this.moonlightBlend)*(1-Math.exp(-e*2)),this.moonLight.intensity=(1.48+this.moonlightBlend*.92)*n,this.hemiLight.intensity=(.65+this.moonlightBlend*.28)*(.2+.8*n),this.coupleRim.intensity=(.58+this.moonlightBlend*.36)*n,this.grassSystem.setMoonlightBoost(this.moonlightBlend),this.introState===`done`){if(this.isTransitioningCamera)this.camera.position.lerp(this.activePresetPos,.06),this.controls.target.lerp(this.activePresetTarget,.06),this.camera.position.distanceTo(this.activePresetPos)<.025&&this.controls.target.distanceTo(this.activePresetTarget)<.025&&(this.camera.position.copy(this.activePresetPos),this.controls.target.copy(this.activePresetTarget),this.isTransitioningCamera=!1);else if(this.cinematicMode){let e=Math.sin(t*.14)*1.05,n=Math.cos(t*.11)*.2;this._desiredCamPos.set(this.activePresetPos.x+e,this.activePresetPos.y+n,this.activePresetPos.z+Math.sin(t*.09)*.42),this.camera.position.lerp(this._desiredCamPos,.02),this.controls.target.lerp(this.activePresetTarget,.03)}this.controls.update()}this.parallaxOffset.lerp(this.pointerNorm,.04),this._savedCamPos.copy(this.camera.position);let i=Math.sin(t*.35)*.025,a=Math.cos(t*.45)*.032;if(this.introState===`done`&&!this.cinematicMode?(this.camera.position.x+=this.parallaxOffset.x*.18+i,this.camera.position.y+=-this.parallaxOffset.y*.1+a):this.introState===`done`&&(this.camera.position.x+=i,this.camera.position.y+=a),this.quality===`low`?this.renderer.render(this.scene,this.camera):this.composer.render(),this.onCharacterProject&&this.introState===`done`){let e=this.container.clientWidth||window.innerWidth,t=this.container.clientHeight||window.innerHeight,n=this.characterSystem.boyRefs.root,r=this.characterSystem.girlRefs.root;n&&r&&(this._projBoy.set(n.position.x-.06,n.position.y+.92,n.position.z),this._projGirl.set(r.position.x+.08,r.position.y+.86,r.position.z),this._projBoy.project(this.camera),this._projGirl.project(this.camera),this.onCharacterProject({x:(this._projBoy.x*.5+.5)*e,y:(-this._projBoy.y*.5+.5)*t,visible:this._projBoy.z<1&&this._projBoy.z>-1},{x:(this._projGirl.x*.5+.5)*e,y:(-this._projGirl.y*.5+.5)*t,visible:this._projGirl.z<1&&this._projGirl.z>-1}))}this.camera.position.copy(this._savedCamPos)}dispose(){this.disposed=!0,this.rafId!==null&&cancelAnimationFrame(this.rafId),window.removeEventListener(`resize`,this._onResize),window.removeEventListener(`pointermove`,this._onPointerMove),this.renderer.domElement.removeEventListener(`pointerdown`,this._onPointerDown),this.renderer.domElement.removeEventListener(`pointerup`,this._onPointerUp),this.controls.dispose(),this.skySystem.dispose(),this.terrainSystem.dispose(),this.grassSystem.dispose(),this.characterSystem.dispose(),this.fireflySystem.dispose(),this.storySystem.dispose(),this.bloomPass.dispose(),this.vignettePass.dispose&&this.vignettePass.dispose(),this.composer.dispose(),this.renderer.dispose(),this.renderer.domElement&&this.renderer.domElement.parentNode&&this.renderer.domElement.parentNode.removeChild(this.renderer.domElement)}},$=`night_stars_audio_volumes`,je=class{constructor(){this.ctx=null,this.masterGain=null,this.windGain=null,this.cricketsGain=null,this.padGain=null,this.isPlaying=!1,this.cricketTimer=null,this.padNodes=[],this.windNode=null,this.volumes=this._loadSessionVolumes()}_loadSessionVolumes(){let e={wind:.7,crickets:.65,music:.6};try{let t=sessionStorage.getItem($);if(!t)return e;let n=JSON.parse(t);return{wind:typeof n.wind==`number`?n.wind:e.wind,crickets:typeof n.crickets==`number`?n.crickets:e.crickets,music:typeof n.music==`number`?n.music:e.music}}catch{return e}}_saveSessionVolumes(){try{sessionStorage.setItem($,JSON.stringify(this.volumes))}catch{}}_initContext(){if(this.ctx)return;let e=window.AudioContext||window.webkitAudioContext;if(!e)throw Error(`Web Audio API is not supported in this browser.`);this.ctx=new e,this.masterGain=this.ctx.createGain(),this.masterGain.gain.value=1e-4,this.masterGain.connect(this.ctx.destination),this.windGain=this.ctx.createGain(),this.windGain.gain.value=.24*this.volumes.wind,this.windGain.connect(this.masterGain),this.cricketsGain=this.ctx.createGain(),this.cricketsGain.gain.value=this.volumes.crickets,this.cricketsGain.connect(this.masterGain),this.padGain=this.ctx.createGain(),this.padGain.gain.value=.14*this.volumes.music,this.padGain.connect(this.masterGain),this._setupWind(),this._setupAmbientPad()}_setupWind(){let e=this.ctx.sampleRate*4,t=this.ctx.createBuffer(1,e,this.ctx.sampleRate),n=t.getChannelData(0),r=0,i=0,a=0;for(let t=0;t<e;t++){let e=Math.random()*2-1;r=.99765*r+e*.099046,i=.963*i+e*.2965164,a=.57*a+e*1.0526913,n[t]=(r+i+a+e*.1848)*.08}let o=this.ctx.createBufferSource();o.buffer=t,o.loop=!0;let s=this.ctx.createBiquadFilter();s.type=`bandpass`,s.frequency.value=340,s.Q.value=.85;let c=this.ctx.createOscillator();c.frequency.value=.11;let l=this.ctx.createGain();l.gain.value=140,c.connect(l),l.connect(s.frequency),o.connect(s),s.connect(this.windGain),o.start(),c.start(),this.windNode={noise:o,lfo:c}}_setupAmbientPad(){let e=[146.83,220,277.18,329.63,440],t=this.ctx.createBiquadFilter();t.type=`lowpass`,t.frequency.value=620,t.connect(this.padGain),e.forEach((n,r)=>{let i=this.ctx.createOscillator();i.type=r%2==0?`sine`:`triangle`,i.frequency.value=n;let a=this.ctx.createGain();a.gain.value=.16/e.length;let o=this.ctx.createOscillator();o.frequency.value=.07+r*.023;let s=this.ctx.createGain();s.gain.value=.8,o.connect(s),s.connect(i.detune),i.connect(a),a.connect(t),i.start(),o.start(),this.padNodes.push(i,o)})}_triggerCricketChirp(){if(!this.isPlaying||!this.ctx)return;let e=this.ctx.currentTime,t=4100+Math.random()*500,n=3+Math.floor(Math.random()*2),r=this.ctx.createStereoPanner?this.ctx.createStereoPanner():null;r&&(r.pan.value=(Math.random()*2-1)*.75,r.connect(this.cricketsGain));let i=r||this.cricketsGain;for(let r=0;r<n;r++){let n=e+r*.055,a=this.ctx.createOscillator();a.type=`sine`,a.frequency.setValueAtTime(t,n);let o=this.ctx.createGain();o.gain.setValueAtTime(1e-4,n),o.gain.exponentialRampToValueAtTime(.018,n+.012),o.gain.exponentialRampToValueAtTime(1e-4,n+.042),a.connect(o),o.connect(i),a.start(n),a.stop(n+.045)}let a=900+Math.random()*2500;this.cricketTimer=window.setTimeout(()=>this._triggerCricketChirp(),a)}setWindVolume(e){this.volumes.wind=Math.max(0,Math.min(1,e)),this._saveSessionVolumes(),this.windGain&&this.ctx&&this.windGain.gain.setTargetAtTime(.24*this.volumes.wind,this.ctx.currentTime,.08)}setCricketsVolume(e){this.volumes.crickets=Math.max(0,Math.min(1,e)),this._saveSessionVolumes(),this.cricketsGain&&this.ctx&&this.cricketsGain.gain.setTargetAtTime(this.volumes.crickets,this.ctx.currentTime,.08)}setMusicVolume(e){this.volumes.music=Math.max(0,Math.min(1,e)),this._saveSessionVolumes(),this.padGain&&this.ctx&&this.padGain.gain.setTargetAtTime(.14*this.volumes.music,this.ctx.currentTime,.08)}getVolumes(){return{...this.volumes}}async toggle(){if(this.isPlaying){let e=this.ctx.currentTime;this.masterGain.gain.cancelScheduledValues(e),this.masterGain.gain.setValueAtTime(Math.max(this.masterGain.gain.value,1e-4),e),this.masterGain.gain.exponentialRampToValueAtTime(1e-4,e+.55),this.isPlaying=!1,this.cricketTimer&&=(clearTimeout(this.cricketTimer),null)}else{this._initContext(),this.ctx.state===`suspended`&&await this.ctx.resume();let e=this.ctx.currentTime;this.masterGain.gain.cancelScheduledValues(e),this.masterGain.gain.setValueAtTime(Math.max(this.masterGain.gain.value,1e-4),e),this.masterGain.gain.exponentialRampToValueAtTime(.75,e+1.2),this.isPlaying=!0,this._triggerCricketChirp()}return this.isPlaying}dispose(){this.cricketTimer&&=(clearTimeout(this.cricketTimer),null),this.ctx&&=(this.ctx.close(),null)}};function Me(){try{let e=document.createElement(`canvas`);return!!(window.WebGLRenderingContext&&(e.getContext(`webgl`)||e.getContext(`experimental-webgl`)))}catch{return!1}}function Ne(){let e=document.getElementById(`canvas-container`),t=document.getElementById(`loading-overlay`),n=document.getElementById(`loader-bar-fill`),r=document.getElementById(`loader-subtitle`),i=document.getElementById(`error-overlay`),a=document.getElementById(`error-message`),o=document.getElementById(`btn-sound`),s=document.getElementById(`btn-camera`),c=document.getElementById(`btn-reset`),l=document.getElementById(`btn-meteor`),u=document.getElementById(`btn-letter`),d=document.getElementById(`btn-personalize`),f=document.getElementById(`btn-atmosphere`),p=document.getElementById(`btn-cinematic`),m=document.getElementById(`btn-fullscreen`),h=document.getElementById(`btn-exit-cinematic`),g=document.getElementById(`intro-title`),_=document.getElementById(`btn-explore`),v=document.getElementById(`btn-skip-intro`),y=document.getElementById(`label-boy`),b=document.getElementById(`label-girl`),x=document.getElementById(`header-title`),S=document.getElementById(`header-subtitle`),C=document.getElementById(`header-date`),w=document.getElementById(`intro-heading-text`),T=document.getElementById(`intro-subtitle-text`),E=document.getElementById(`story-panel`),D=document.getElementById(`story-label`),O=document.getElementById(`story-text`),k=document.getElementById(`btn-close-story`),A=document.getElementById(`btn-reset-constellation`),j=document.getElementById(`final-letter-overlay`),M=document.getElementById(`letter-heading`),N=document.getElementById(`letter-date`),P=document.getElementById(`letter-body`),F=document.getElementById(`btn-close-letter`),I=document.getElementById(`personalize-panel`),ee=document.getElementById(`btn-close-personalize`),L=document.getElementById(`btn-reset-personalize`),R=document.getElementById(`btn-save-personalize`),te=document.getElementById(`inp-boy-name`),ne=document.getElementById(`inp-girl-name`),re=document.getElementById(`inp-show-names`),ie=document.getElementById(`inp-title`),ae=document.getElementById(`inp-subtitle`),oe=document.getElementById(`inp-date`),se=document.getElementById(`inp-hidden-msg`),ce=document.getElementById(`inp-mem-moon`),le=document.getElementById(`inp-mem-fireflies`),ue=document.getElementById(`inp-mem-hill`),de=document.getElementById(`inp-note-heading`),fe=document.getElementById(`inp-note-body`),z=null,B=Ee(),V=JSON.parse(JSON.stringify(B)),H=e=>{let t=e.mainHeading||`A Night Under The Stars`;x.textContent=t,document.querySelector(`.loader-title`).textContent=t,w.textContent=t,S.textContent=e.subtitle||``,S.classList.toggle(`hidden`,!e.subtitle),T.textContent=e.subtitle||``,T.classList.toggle(`hidden`,!e.subtitle);let n=we(e.specialDate);C.textContent=n,C.classList.toggle(`hidden`,!n),N.textContent=n,N.classList.toggle(`hidden`,!n),M.textContent=e.finalMessage.heading,P.textContent=e.finalMessage.message,F.textContent=e.finalMessage.closeLabel,y.textContent=e.characterLabels.boy||``,b.textContent=e.characterLabels.girl||``,z&&z.setStoryConfig(e)},U=e=>{te.value=e.characterLabels.boy||``,ne.value=e.characterLabels.girl||``,re.checked=e.characterLabels.show!==!1,ie.value=e.mainHeading||``,ae.value=e.subtitle||``,oe.value=e.specialDate||``,se.value=e.hiddenStar.message||``,ce.value=e.memoryPoints.moon.message||``,le.value=e.memoryPoints.fireflies.message||``,ue.value=e.memoryPoints.hill.message||``,de.value=e.finalMessage.heading||``,fe.value=e.finalMessage.message||``},pe=()=>{let e=JSON.parse(JSON.stringify(B));return e.characterLabels.boy=te.value.trim(),e.characterLabels.girl=ne.value.trim(),e.characterLabels.show=re.checked,e.mainHeading=ie.value.trim()||`A Night Under The Stars`,e.subtitle=ae.value.trim(),e.specialDate=oe.value.trim(),e.hiddenStar.message=se.value.trim()||B.hiddenStar.message,e.memoryPoints.moon.message=ce.value.trim()||B.memoryPoints.moon.message,e.memoryPoints.fireflies.message=le.value.trim()||B.memoryPoints.fireflies.message,e.memoryPoints.hill.message=ue.value.trim()||B.memoryPoints.hill.message,e.finalMessage.heading=de.value.trim()||B.finalMessage.heading,e.finalMessage.message=fe.value.trim()||B.finalMessage.message,e};H(V),U(V);let W=document.getElementById(`atmosphere-panel`),G=document.getElementById(`btn-moonlight`),me=document.getElementById(`vol-wind`),K=document.getElementById(`vol-crickets`),q=document.getElementById(`vol-music`);if(!Me()){t.classList.add(`hidden`),i.classList.remove(`hidden`);return}let J=window.innerWidth<768?`medium`:`high`,he=window.matchMedia&&window.matchMedia(`(prefers-reduced-motion: reduce)`).matches,Y=new je,X=()=>{document.body.classList.remove(`intro-active`),g.classList.add(`hidden`),g.classList.remove(`visible`),v.classList.add(`hidden`),_.classList.add(`hidden`)};he||(document.body.classList.add(`intro-active`),g.classList.remove(`hidden`),v.classList.remove(`hidden`));let ge=(e,t)=>{if(t===`running`){let t=e>=1.1&&e<=5.2;g.classList.toggle(`visible`,t)}else t===`awaiting_explore`?(g.classList.remove(`visible`),v.classList.add(`hidden`),_.classList.remove(`hidden`)):t===`done`&&X()},_e=(e,t)=>{D.textContent=e,O.textContent=t,E.classList.remove(`hidden`),requestAnimationFrame(()=>E.classList.add(`visible`))},ve=()=>{E.classList.remove(`visible`),window.setTimeout(()=>{E.classList.contains(`visible`)||E.classList.add(`hidden`)},400)};k.addEventListener(`click`,ve);try{z=new Ae(e,J,{reducedMotion:he,storyConfig:V,onIntroProgress:ge,onLoadProgress:(e,t)=>{n&&(n.style.width=`${e}%`),r&&t&&(r.textContent=t)},onShowMessage:_e,onConstellationChange:e=>{A.classList.toggle(`hidden`,e===0)},onCharacterProject:(e,t)=>{let n=V.characterLabels.show!==!1,r=n&&!!V.characterLabels.boy&&e.visible,i=n&&!!V.characterLabels.girl&&t.visible;y.classList.toggle(`hidden`,!r),b.classList.toggle(`hidden`,!i),r&&(y.style.left=`${e.x}px`,y.style.top=`${e.y}px`),i&&(b.style.left=`${t.x}px`,b.style.top=`${t.y}px`)}})}catch(e){console.error(`Failed to initialize 3D scene:`,e),X(),t.classList.add(`hidden`),a.textContent=e?.message||`An unexpected error occurred while starting WebGL.`,i.classList.remove(`hidden`);return}v.addEventListener(`click`,()=>{z.skipIntro(),X()}),_.addEventListener(`click`,()=>{z.enterExploreMode(),X()});let ye=document.querySelectorAll(`[data-quality]`);ye.forEach(e=>{e.classList.toggle(`active`,e.dataset.quality===J)});let be=Y.getVolumes();me.value=String(be.wind),K.value=String(be.crickets),q.value=String(be.music),requestAnimationFrame(()=>{requestAnimationFrame(()=>{t.classList.add(`fade-out`)})}),o.addEventListener(`click`,async()=>{try{let e=await Y.toggle();o.setAttribute(`aria-pressed`,String(e)),o.querySelector(`.icon-sound-off`).classList.toggle(`hidden`,e),o.querySelector(`.icon-sound-on`).classList.toggle(`hidden`,!e),o.querySelector(`.btn-label`).textContent=e?`Sound On`:`Sound Off`}catch(e){console.error(`Audio playback failed:`,e)}});let xe=[`landscape`,`couple`,`sky`],Se={landscape:`Landscape`,couple:`Couple`,sky:`Sky`},Z=0;s.addEventListener(`click`,()=>{Z=(Z+1)%xe.length;let e=xe[Z];z.setCameraMode(e),s.querySelector(`.btn-label`).textContent=Se[e]}),c.addEventListener(`click`,()=>{Z=0,z.resetCamera(),s.querySelector(`.btn-label`).textContent=Se.landscape}),l.addEventListener(`click`,()=>{z.triggerShootingStar()}),A.addEventListener(`click`,()=>{z.resetConstellation(),ve()});let Ce=()=>{j.classList.remove(`hidden`),requestAnimationFrame(()=>j.classList.add(`visible`))},Te=()=>{j.classList.remove(`visible`),window.setTimeout(()=>{j.classList.contains(`visible`)||j.classList.add(`hidden`)},550)};u.addEventListener(`click`,Ce),F.addEventListener(`click`,Te);let Q=(e=!0)=>{I.classList.add(`hidden`),d.setAttribute(`aria-pressed`,`false`),e&&(V=JSON.parse(JSON.stringify(B)),H(V),U(V))};d.addEventListener(`click`,()=>{I.classList.contains(`hidden`)?(W.classList.add(`hidden`),f.setAttribute(`aria-pressed`,`false`),U(V),I.classList.remove(`hidden`),d.setAttribute(`aria-pressed`,`true`)):Q(!0)}),ee.addEventListener(`click`,()=>Q(!0)),[te,ne,re,ie,ae,oe,se,ce,le,ue,de,fe].forEach(e=>{e.addEventListener(`input`,()=>{V=pe(),H(V)}),e.addEventListener(`change`,()=>{V=pe(),H(V)})}),R.addEventListener(`click`,()=>{B=De(pe()),V=JSON.parse(JSON.stringify(B)),H(V),Q(!1)}),L.addEventListener(`click`,()=>{B=Oe(),V=JSON.parse(JSON.stringify(B)),H(V),U(V)}),f.addEventListener(`click`,()=>{let e=W.classList.toggle(`hidden`);f.setAttribute(`aria-pressed`,String(!e))});let ke=document.querySelectorAll(`[data-wind]`);ke.forEach(e=>{e.addEventListener(`click`,()=>{let t=e.dataset.wind;z.setWindMode(t),ke.forEach(t=>t.classList.toggle(`active`,t===e))})}),G.addEventListener(`click`,()=>{let e=G.getAttribute(`aria-pressed`)!==`true`;G.setAttribute(`aria-pressed`,String(e)),G.querySelector(`.toggle-text`).textContent=e?`Bright`:`Soft`,z.setMoonlightMode(e)}),ye.forEach(e=>{e.addEventListener(`click`,()=>{let t=e.dataset.quality;z.setQuality(t),ye.forEach(t=>t.classList.toggle(`active`,t===e))})}),me.addEventListener(`input`,e=>Y.setWindVolume(parseFloat(e.target.value))),K.addEventListener(`input`,e=>Y.setCricketsVolume(parseFloat(e.target.value))),q.addEventListener(`input`,e=>Y.setMusicVolume(parseFloat(e.target.value)));let $=e=>{document.body.classList.toggle(`cinematic-active`,e),p.setAttribute(`aria-pressed`,String(e)),h.classList.toggle(`hidden`,!e),e&&(W.classList.add(`hidden`),f.setAttribute(`aria-pressed`,`false`)),z.setCinematicMode(e)};p.addEventListener(`click`,()=>{let e=!document.body.classList.contains(`cinematic-active`);$(e)}),h.addEventListener(`click`,()=>{$(!1)});let Ne=e=>{e.key===`Escape`&&(I.classList.contains(`hidden`)?j.classList.contains(`hidden`)?E.classList.contains(`hidden`)?document.body.classList.contains(`cinematic-active`)?$(!1):W.classList.contains(`hidden`)||(W.classList.add(`hidden`),f.setAttribute(`aria-pressed`,`false`)):ve():Te():Q(!0))};window.addEventListener(`keydown`,Ne);let Pe=()=>{let e=!!document.fullscreenElement;m.setAttribute(`aria-pressed`,String(e)),m.querySelector(`.icon-fs-enter`).classList.toggle(`hidden`,e),m.querySelector(`.icon-fs-exit`).classList.toggle(`hidden`,!e),m.querySelector(`.btn-label`).textContent=e?`Exit Full`:`Fullscreen`};m.addEventListener(`click`,async()=>{try{document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen()}catch(e){console.warn(`Fullscreen request declined:`,e)}}),document.addEventListener(`fullscreenchange`,Pe),window.addEventListener(`beforeunload`,()=>{window.removeEventListener(`keydown`,Ne),document.removeEventListener(`fullscreenchange`,Pe),Y.dispose(),z.dispose()})}Ne();