// =========================================================
// 300,000-Particle GPU-Accelerated 3D Rose Bouquet (WebGL)
// =========================================================

(() => {
  const canvas = document.getElementById("flowerCanvas");
  const flowerQuickBtn = document.getElementById("flowerQuickBtn");
  const assembleBtn = document.getElementById("assembleFlowerBtn");
  const scatterBtn = document.getElementById("scatterFlowerBtn");
  if (!canvas) return;

  const PARTICLE_COUNT = 300000;
  let targetAssemble = 1.0;
  let currentAssemble = 0.0;
  let rotY = 0.0;
  let rotX = 0.22;
  let isDragging = false;
  let lastMouseX = 0;
  let lastMouseY = 0;
  let pointerNDC = { x: -99, y: -99 };
  const startTime = performance.now();

  window.addEventListener("enterBouquetStage", () => {
    currentAssemble = 0.0;
    targetAssemble = 1.0;
    resizeFlowerCanvas();
  });

  if (flowerQuickBtn) {
    flowerQuickBtn.addEventListener("click", () => {
      if (typeof goToStage === "function") goToStage(6);
      currentAssemble = 0.0;
      targetAssemble = 1.0;
      resizeFlowerCanvas();
    });
  }

  document.querySelectorAll(".rail-dot").forEach((dot) => {
    dot.addEventListener("click", () => {
      if (Number(dot.dataset.step) === 6) {
        currentAssemble = 0.0;
        targetAssemble = 1.0;
        resizeFlowerCanvas();
      }
    });
  });

  if (assembleBtn) {
    assembleBtn.addEventListener("click", () => {
      targetAssemble = 1.0;
      if (typeof playTone === "function") playTone(659.25, 0.16);
    });
  }

  if (scatterBtn) {
    scatterBtn.addEventListener("click", () => {
      targetAssemble = 0.0;
      if (typeof playTone === "function") playTone(440, 0.14);
    });
  }

  canvas.addEventListener("pointerdown", (e) => {
    isDragging = true;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
    if (canvas.setPointerCapture) {
      try { canvas.setPointerCapture(e.pointerId); } catch {}
    }
  });

  window.addEventListener("pointerup", () => {
    isDragging = false;
  });

  window.addEventListener("pointercancel", () => {
    isDragging = false;
  });

  canvas.addEventListener("touchstart", (e) => {
    if (e.touches.length === 1) {
      e.preventDefault();
      isDragging = true;
      lastMouseX = e.touches[0].clientX;
      lastMouseY = e.touches[0].clientY;
    }
  }, { passive: false });

  canvas.addEventListener("touchmove", (e) => {
    if (e.touches.length === 1 && isDragging) {
      e.preventDefault();
      const t = e.touches[0];
      const dx = t.clientX - lastMouseX;
      const dy = t.clientY - lastMouseY;
      rotY += dx * 0.01;
      rotX = Math.max(-0.45, Math.min(0.95, rotX + dy * 0.008));
      lastMouseX = t.clientX;
      lastMouseY = t.clientY;
    }
  }, { passive: false });

  canvas.addEventListener("touchend", () => {
    isDragging = false;
  });

  canvas.addEventListener("pointermove", (e) => {
    const rect = canvas.getBoundingClientRect();
    pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNDC.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);

    if (isDragging) {
      const dx = e.clientX - lastMouseX;
      const dy = e.clientY - lastMouseY;
      rotY += dx * 0.008;
      rotX = Math.max(-0.45, Math.min(0.95, rotX + dy * 0.006));
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
    }
  });

  canvas.addEventListener("pointerleave", () => {
    pointerNDC.x = -99;
    pointerNDC.y = -99;
  });

  // -------------------------------------------------------
  // Generate 300,000 Independent 3D Bouquet Particles
  // -------------------------------------------------------
  function buildBouquetData() {
    const starts = new Float32Array(PARTICLE_COUNT * 3);
    const targets = new Float32Array(PARTICLE_COUNT * 3);
    const colors = new Float32Array(PARTICLE_COUNT * 3);
    const seeds = new Float32Array(PARTICLE_COUNT);

    // 11 Plump 3D Roses in a natural dome:
    // 1 top center, 4 middle ring, 6 outer ring
    const roses = [
      { cx: 0.0, cy: 0.44, cz: 0.0, scale: 0.44, tiltAngle: 0, tilt: 0, palette: [0.85, 0.08, 0.24] },
    ];
    const palettes = [
      [0.95, 0.18, 0.38], // Classic Rose
      [0.78, 0.05, 0.2],  // Deep Crimson
      [1.0, 0.38, 0.54],  // Blush Pink
      [0.9, 0.12, 0.32],  // Velvet Ruby
      [0.98, 0.28, 0.46], // Coral Rose
    ];
    for (let j = 0; j < 4; j++) {
      const ang = (j * Math.PI * 2) / 4 + 0.3;
      const dist = 0.22;
      roses.push({
        cx: Math.cos(ang) * dist,
        cy: 0.37,
        cz: Math.sin(ang) * dist,
        scale: 0.39,
        tiltAngle: ang,
        tilt: 0.32,
        palette: palettes[j % palettes.length],
      });
    }
    for (let j = 0; j < 6; j++) {
      const ang = (j * Math.PI * 2) / 6;
      const dist = 0.41;
      roses.push({
        cx: Math.cos(ang) * dist,
        cy: 0.26,
        cz: Math.sin(ang) * dist,
        scale: 0.37,
        tiltAngle: ang,
        tilt: 0.58,
        palette: palettes[(j + 1) % palettes.length],
      });
    }

    const totalRoseParticles = 198000; // 18,000 per rose * 11
    const perRose = totalRoseParticles / roses.length;
    const wrapEnd = totalRoseParticles + 56000; // Conical luxury paper wrap
    const ribbonEnd = wrapEnd + 18000;          // Satin ribbon & bow
    const stemsEnd = ribbonEnd + 14000;         // Bottom stems peeking out
    // Remaining 14,000 = Emerald leaves & baby's breath

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      // Scattered stardust start
      const sTheta = Math.random() * Math.PI * 2;
      const sPhi = Math.acos(2 * Math.random() - 1);
      const sRad = 1.0 + Math.random() * 2.0;
      starts[i * 3] = sRad * Math.sin(sPhi) * Math.cos(sTheta);
      starts[i * 3 + 1] = sRad * Math.cos(sPhi);
      starts[i * 3 + 2] = sRad * Math.sin(sPhi) * Math.sin(sTheta);

      seeds[i] = Math.random();

      let tx = 0;
      let ty = 0;
      let tz = 0;
      let r = 1;
      let g = 0.3;
      let b = 0.5;

      if (i < totalRoseParticles) {
        const roseIdx = Math.min(roses.length - 1, Math.floor(i / perRose));
        const rose = roses[roseIdx];
        const localIdx = i - roseIdx * perRose;

        if (localIdx < perRose * 0.9) {
          // Plump 3D Rose Spiral Petals (spherical-cupped layers)
          const layer = Math.floor(Math.random() * 7); // 0 tight bud -> 6 outer petals
          const layerT = layer / 6;
          const petalsInLayer = 4 + Math.floor(layer * 0.65);
          const theta = Math.random() * Math.PI * 2;
          const u = Math.random(); // bottom to tip of petal

          const lobe = Math.pow(Math.abs(Math.sin((petalsInLayer * theta) / 2 + layer * 1.1)), 0.45);
          const maxR = (0.08 + layerT * 0.36) * rose.scale;
          const radius = maxR * (0.28 + 0.72 * Math.sin(u * Math.PI * 0.65)) * (0.65 + 0.35 * lobe);

          // Tall cupped 3D petal profile so roses look round & lush from every angle
          const height = (0.04 + 0.28 * u - 0.08 * layerT * u * u) * rose.scale;

          let px = radius * Math.cos(theta);
          let pz = radius * Math.sin(theta);
          let py = height - 0.06 * rose.scale;

          // Tilt outer roses outward from bouquet center
          if (rose.tilt > 0) {
            const cT = Math.cos(rose.tilt);
            const sT = Math.sin(rose.tilt);
            const dirX = Math.cos(rose.tiltAngle);
            const dirZ = Math.sin(rose.tiltAngle);
            const radial = px * dirX + pz * dirZ;
            const tang = -px * dirZ + pz * dirX;
            const nRad = radial * cT + py * sT;
            const nY = -radial * sT + py * cT;
            px = nRad * dirX - tang * dirZ;
            pz = nRad * dirZ + tang * dirX;
            py = nY;
          }

          tx = rose.cx + px;
          ty = rose.cy + py;
          tz = rose.cz + pz;

          const [pr, pg, pb] = rose.palette;
          // Darker velvet inside, softer highlights at petal tips
          const shade = 0.55 + 0.45 * u;
          r = Math.min(1, pr * shade + 0.14 * layerT * u);
          g = Math.min(1, pg * shade + 0.16 * layerT * u);
          b = Math.min(1, pb * shade + 0.18 * layerT * u);
        } else {
          // Warm golden center inside the bud
          const k = localIdx - perRose * 0.9;
          const totalCore = perRose * 0.1;
          const goldenAngle = k * 2.39996323;
          const rad = 0.055 * rose.scale * Math.sqrt(k / totalCore);
          tx = rose.cx + rad * Math.cos(goldenAngle);
          tz = rose.cz + rad * Math.sin(goldenAngle);
          ty = rose.cy + 0.05 * rose.scale;

          r = 0.98;
          g = 0.78;
          b = 0.32;
        }
      } else if (i < wrapEnd) {
        // Luxury Flared Bouquet Paper Wrap (Classic V-open front so green stems & leaves peek through!)
        const k = i - totalRoseParticles;
        const totalWrap = wrapEnd - totalRoseParticles;
        const ratio = k / totalWrap;
        const ang = Math.random() * Math.PI * 2;
        const pleat = Math.sin(ang * 9.0) * 0.018;

        if (ratio < 0.78) {
          const t = Math.random(); // 0 at waist (-0.32) -> 1 at top rim
          // Front (+Z, sin(ang) > 0) dips lower in a V-shape so green stems inside are visible; back (-Z) rises high
          const frontDip = Math.max(0, Math.sin(ang)) * 0.24;
          const backBoost = Math.max(0, -Math.sin(ang)) * 0.14;
          const topY = 0.28 + backBoost - frontDip;
          const rad = 0.14 + t * 0.43 + pleat * t;
          tx = Math.cos(ang) * rad;
          tz = Math.sin(ang) * rad;
          ty = -0.32 + t * (topY + 0.32);
        } else {
          // Lower flared skirt below the ribbon (-0.32 down to -0.60)
          const t = Math.random();
          const rad = 0.14 + t * 0.1 + pleat * 0.5;
          tx = Math.cos(ang) * rad;
          tz = Math.sin(ang) * rad;
          ty = -0.32 - t * 0.28;
        }

        const edgeHighlight = Math.abs(Math.sin(ang * 9.0)) * 0.08;
        r = 0.92 - edgeHighlight;
        g = 0.76 - edgeHighlight;
        b = 0.72 - edgeHighlight;
      } else if (i < ribbonEnd) {
        // Crimson & Gold Satin Ribbon + Bow at waist (y = -0.32)
        const k = i - wrapEnd;
        const totalRib = ribbonEnd - wrapEnd;
        const ratio = k / totalRib;

        if (ratio < 0.55) {
          const ang = Math.random() * Math.PI * 2;
          const rad = 0.145 + (Math.random() - 0.5) * 0.008;
          tx = Math.cos(ang) * rad;
          tz = Math.sin(ang) * rad;
          ty = -0.32 + (Math.random() - 0.5) * 0.075;
        } else {
          // Two bow loops + two ribbon tails hanging down in front (+Z)
          const sub = (ratio - 0.55) / 0.45;
          if (sub < 0.65) {
            const side = sub < 0.325 ? -1 : 1;
            const t = Math.random() * Math.PI * 2;
            tx = side * (0.03 + Math.abs(Math.sin(t)) * 0.12);
            ty = -0.32 + Math.sin(t * 2) * 0.045;
            tz = 0.15 + Math.cos(t) * 0.03;
          } else {
            const side = sub < 0.825 ? -1 : 1;
            const t = Math.random();
            tx = side * (0.025 + t * 0.07);
            ty = -0.33 - t * 0.24;
            tz = 0.155 + t * 0.03;
          }
        }

        r = 0.96;
        g = 0.22;
        b = 0.42;
      } else if (i < stemsEnd) {
        // All 11 Green Stems converging from each rose base -> tightly bundled together as ONE neat bundle below waist
        const k = i - ribbonEnd;
        const roseIdx = k % roses.length;
        const rose = roses[roseIdx];
        const t = Math.random(); // 0 at rose base -> 1 at bottom
        const a = Math.random() * Math.PI * 2;
        const thick = 0.015;

        // Converge from rose.cx/cz at t=0 down to a tight unified bundle (spread=0.14) from waist (t>=0.58) to bottom
        const gather = Math.min(1, t / 0.58);
        const spread = 1.0 - 0.86 * (gather * gather * (3 - 2 * gather));
        const startY = rose.cy - 0.04;
        const endY = -0.82;

        tx = rose.cx * spread + Math.cos(a) * thick;
        tz = rose.cz * spread + Math.sin(a) * thick;
        ty = startY + t * (endY - startY);

        r = 0.12;
        g = 0.62 + 0.18 * (1 - t);
        b = 0.3;
      } else {
        // Lush Emerald Leaves + Delicate White Baby's Breath around the rim
        const k = i - stemsEnd;
        const totalExtra = PARTICLE_COUNT - stemsEnd;
        if (k < totalExtra * 0.65) {
          const leafIdx = k % 8;
          const ang = (leafIdx * Math.PI * 2) / 8 + 0.25;
          const u = Math.random();
          const v = (Math.random() - 0.5) * 2;
          const leafW = Math.sin(u * Math.PI) * 0.095;
          const rad = 0.34 + u * 0.24;
          const ca = Math.cos(ang);
          const sa = Math.sin(ang);
          const lx = rad;
          const lz = v * leafW;
          tx = lx * ca - lz * sa;
          tz = lx * sa + lz * ca;
          ty = 0.18 + Math.sin(u * Math.PI) * 0.08 - u * 0.04;

          r = 0.1;
          g = 0.58 + 0.2 * (1 - Math.abs(v));
          b = 0.28;
        } else {
          // Baby's breath clusters
          const cluster = k % 22;
          const cAng = cluster * 2.39996;
          const cRad = 0.14 + (cluster / 22) * 0.34;
          tx = Math.cos(cAng) * cRad + (Math.random() - 0.5) * 0.04;
          tz = Math.sin(cAng) * cRad + (Math.random() - 0.5) * 0.04;
          ty = 0.34 + (1 - cRad / 0.5) * 0.12 + (Math.random() - 0.5) * 0.03;

          r = 1.0;
          g = 0.94;
          b = 0.96;
        }
      }

      targets[i * 3] = tx;
      targets[i * 3 + 1] = ty;
      targets[i * 3 + 2] = tz;

      colors[i * 3] = r;
      colors[i * 3 + 1] = g;
      colors[i * 3 + 2] = b;
    }

    return { starts, targets, colors, seeds };
  }

  // -------------------------------------------------------
  // WebGL Setup (Alpha-Blended + Depth-Tested for Rich Colors)
  // -------------------------------------------------------
  const gl = canvas.getContext("webgl", { alpha: true, antialias: true });
  if (!gl) return;

  const vsSource = `
    attribute vec3 aStart;
    attribute vec3 aTarget;
    attribute vec3 aColor;
    attribute float aSeed;

    uniform float uAssemble;
    uniform float uTime;
    uniform float uRotY;
    uniform float uRotX;
    uniform float uAspect;
    uniform vec2 uMouse;

    varying vec3 vColor;
    varying float vAlpha;

    void main() {
      float delay = aSeed * 0.34;
      float localT = clamp((uAssemble * 1.34 - delay) / 1.0, 0.0, 1.0);
      float ease = localT * localT * (3.0 - 2.0 * localT);

      float swirlAngle = (1.0 - ease) * (4.2 + aSeed * 6.0);
      vec3 basePos = mix(aStart, aTarget, ease);

      float cs = cos(swirlAngle * (1.0 - ease));
      float sn = sin(swirlAngle * (1.0 - ease));
      vec3 pos = vec3(
        basePos.x * cs - basePos.z * sn,
        basePos.y + sin(uTime * 1.2 + aSeed * 50.0) * (0.008 + (1.0 - ease) * 0.08),
        basePos.x * sn + basePos.z * cs
      );

      pos.x += cos(uTime * 0.9 + aSeed * 37.0) * (1.0 - ease) * 0.09;
      pos.z += sin(uTime * 1.1 + aSeed * 29.0) * (1.0 - ease) * 0.09;

      float cy = cos(uRotY);
      float sy = sin(uRotY);
      vec3 r1 = vec3(pos.x * cy - pos.z * sy, pos.y, pos.x * sy + pos.z * cy);

      float cx = cos(uRotX);
      float sx = sin(uRotX);
      vec3 r2 = vec3(r1.x, r1.y * cx - r1.z * sx, r1.y * sx + r1.z * cx);

      float zDist = 2.05 + r2.z;
      vec2 proj = vec2(r2.x / (zDist * uAspect), (r2.y + 0.12) / zDist) * 2.2;

      vec2 toMouse = proj - uMouse;
      float mDist = length(toMouse);
      if (mDist < 0.25 && mDist > 0.001) {
        proj += normalize(toMouse) * (0.25 - mDist) * 0.28;
      }

      gl_Position = vec4(proj, r2.z * 0.25, 1.0);
      gl_PointSize = mix(1.8, 2.7, aSeed) * (1.5 / zDist);

      vColor = aColor;
      vAlpha = 0.65 + 0.3 * ease;
    }
  `;

  const fsSource = `
    precision mediump float;
    varying vec3 vColor;
    varying float vAlpha;

    void main() {
      vec2 c = gl_PointCoord - vec2(0.5);
      float d = dot(c, c);
      if (d > 0.25) discard;
      float soft = 1.0 - smoothstep(0.05, 0.25, d);
      gl_FragColor = vec4(vColor, vAlpha * soft);
    }
  `;

  function compileShader(type, source) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, source);
    gl.compileShader(sh);
    return sh;
  }

  const program = gl.createProgram();
  gl.attachShader(program, compileShader(gl.VERTEX_SHADER, vsSource));
  gl.attachShader(program, compileShader(gl.FRAGMENT_SHADER, fsSource));
  gl.linkProgram(program);
  gl.useProgram(program);

  const data = buildBouquetData();

  function createAttribBuffer(arr, name, size) {
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
  }

  createAttribBuffer(data.starts, "aStart", 3);
  createAttribBuffer(data.targets, "aTarget", 3);
  createAttribBuffer(data.colors, "aColor", 3);
  createAttribBuffer(data.seeds, "aSeed", 1);

  const uAssemble = gl.getUniformLocation(program, "uAssemble");
  const uTime = gl.getUniformLocation(program, "uTime");
  const uRotY = gl.getUniformLocation(program, "uRotY");
  const uRotX = gl.getUniformLocation(program, "uRotX");
  const uAspect = gl.getUniformLocation(program, "uAspect");
  const uMouse = gl.getUniformLocation(program, "uMouse");

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.enable(gl.DEPTH_TEST);

  function resizeFlowerCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    canvas.width = Math.floor(rect.width * dpr);
    canvas.height = Math.floor(rect.height * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
  }

  window.addEventListener("resize", resizeFlowerCanvas);

  function renderFlower(now) {
    const stage6 = document.getElementById("stage-6");
    if (stage6 && stage6.classList.contains("active")) {
      if (canvas.width === 0) resizeFlowerCanvas();

      currentAssemble += (targetAssemble - currentAssemble) * 0.022;
      if (!isDragging) {
        rotY += 0.0035;
      }

      const elapsed = (now - startTime) * 0.001;
      const aspect = canvas.width / Math.max(1, canvas.height);

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      gl.uniform1f(uAssemble, currentAssemble);
      gl.uniform1f(uTime, elapsed);
      gl.uniform1f(uRotY, rotY);
      gl.uniform1f(uRotX, rotX);
      gl.uniform1f(uAspect, aspect);
      gl.uniform2f(uMouse, pointerNDC.x, pointerNDC.y);

      gl.drawArrays(gl.POINTS, 0, PARTICLE_COUNT);
    }
    requestAnimationFrame(renderFlower);
  }

  requestAnimationFrame(renderFlower);
})();
