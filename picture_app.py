import base64
import io
from pathlib import Path

from PIL import Image, ImageOps
import streamlit as st
import streamlit.components.v1 as components

# ---------------------------------------------------------
# Page Config & Mobile-First Romantic Styling
# ---------------------------------------------------------
st.set_page_config(
    page_title="A Portrait Woven For Shuhu ✨",
    page_icon="✨",
    layout="centered",
    initial_sidebar_state="collapsed",
)

CUSTOM_CSS = """
<style>
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@600;700&family=Dancing+Script:wght@700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');

.stApp {
    background: radial-gradient(circle at 18% 15%, #3d1330 0%, #210b1c 48%, #0f060d 100%);
    color: #fff5f8;
    font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
}

header[data-testid="stHeader"],
footer,
#MainMenu,
div[data-testid="stToolbar"] {
    display: none !important;
}

.block-container {
    padding-top: 0.9rem !important;
    padding-bottom: 1.2rem !important;
    padding-left: 0.65rem !important;
    padding-right: 0.65rem !important;
    max-width: 840px !important;
}

.hero-badge {
    display: inline-block;
    padding: 5px 15px;
    border-radius: 999px;
    background: rgba(255, 77, 121, 0.16);
    border: 1px solid rgba(255, 133, 163, 0.38);
    color: #ff9ab3;
    font-size: 0.8rem;
    font-weight: 600;
    letter-spacing: 0.03em;
    margin-bottom: 6px;
}

.hero-title {
    font-family: 'Cormorant Garamond', Georgia, serif;
    font-size: clamp(1.95rem, 6.2vw, 3.1rem);
    font-weight: 700;
    line-height: 1.08;
    text-align: center;
    margin: 0 0 6px 0;
    color: #fff5f8;
    text-shadow: 0 4px 24px rgba(255, 77, 121, 0.25);
}

.script-accent {
    font-family: 'Dancing Script', cursive;
    color: #ff85a3;
}

.hero-sub {
    text-align: center;
    color: #e4bcc9;
    font-size: 0.9rem;
    margin: 0 auto 8px auto;
    max-width: 520px;
    line-height: 1.45;
}

.love-note {
    text-align: center;
    color: rgba(255, 214, 226, 0.78);
    font-family: 'Cormorant Garamond', Georgia, serif;
    font-style: italic;
    font-size: 1.05rem;
    margin-top: 4px;
    margin-bottom: 10px;
}

@media (max-width: 640px) {
    .block-container {
        padding-top: 0.55rem !important;
    }
    .hero-sub {
        font-size: 0.84rem;
    }
}
</style>
"""
st.markdown(CUSTOM_CSS, unsafe_allow_html=True)


def image_to_data_uri(img: Image.Image, max_dim: int = 800) -> str:
    """Fix EXIF orientation, resize for crisp & fast WebGL sampling, and encode as JPEG."""
    img = ImageOps.exif_transpose(img).convert("RGB")
    img.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)
    buf = io.BytesIO()
    img.save(buf, format="JPEG", quality=92)
    b64 = base64.b64encode(buf.getvalue()).decode("ascii")
    return f"data:image/jpeg;base64,{b64}"


def render_particle_component(data_uri: str) -> str:
    """Return a mobile-first WebGL particle portrait HTML component with ambient aura, pinch-zoom & shimmer."""
    return f"""
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
      <link
        href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700&display=swap"
        rel="stylesheet"
      />
      <style>
        * {{
          box-sizing: border-box;
          margin: 0;
          padding: 0;
        }}
        html, body {{
          width: 100%;
          height: 100%;
          background: transparent;
          font-family: "Plus Jakarta Sans", system-ui, sans-serif;
          color: #fff5f8;
          overflow: hidden;
        }}
        .wrap {{
          display: flex;
          flex-direction: column;
          align-items: center;
          width: 100%;
          height: 100%;
        }}
        .canvas-box {{
          position: relative;
          width: 100%;
          height: 470px;
          border-radius: 22px;
          background:
            radial-gradient(circle at 50% 45%, rgba(255, 77, 121, 0.12), rgba(15, 6, 13, 0.55) 75%);
          border: 1px solid rgba(255, 133, 163, 0.22);
          box-shadow: 0 20px 50px rgba(0, 0, 0, 0.45), inset 0 0 40px rgba(255, 77, 121, 0.08);
          margin-bottom: 14px;
          overflow: hidden;
        }}
        .hint-pill {{
          position: absolute;
          bottom: 10px;
          left: 50%;
          transform: translateX(-50%);
          padding: 4px 12px;
          border-radius: 999px;
          background: rgba(15, 6, 13, 0.62);
          border: 1px solid rgba(255, 133, 163, 0.25);
          color: rgba(255, 224, 234, 0.85);
          font-size: 0.74rem;
          pointer-events: none;
          backdrop-filter: blur(8px);
          white-space: nowrap;
          transition: opacity 0.5s ease;
        }}
        .hint-pill.hidden {{
          opacity: 0;
        }}
        #picCanvas {{
          width: 100%;
          height: 100%;
          display: block;
          cursor: grab;
          touch-action: none;
        }}
        #picCanvas:active {{
          cursor: grabbing;
        }}
        .controls {{
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          gap: 8px;
          padding: 0 4px;
        }}
        .btn-primary, .btn-ghost {{
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          padding: 10px 16px;
          border-radius: 999px;
          font-family: inherit;
          font-size: 0.86rem;
          font-weight: 600;
          cursor: pointer;
          -webkit-tap-highlight-color: transparent;
          transition: transform 0.16s ease, box-shadow 0.16s ease, background 0.16s ease, border-color 0.16s ease;
        }}
        .btn-primary {{
          border: none;
          background: linear-gradient(135deg, #ff4d79, #ff7597);
          color: #fff;
          box-shadow: 0 8px 22px rgba(255, 77, 121, 0.42);
        }}
        .btn-primary:active {{
          transform: scale(0.96);
        }}
        .btn-ghost {{
          background: rgba(255, 255, 255, 0.07);
          border: 1px solid rgba(255, 255, 255, 0.2);
          color: #dfb9c6;
        }}
        .btn-ghost.active {{
          border-color: rgba(255, 133, 163, 0.65);
          background: rgba(255, 77, 121, 0.2);
          color: #fff5f8;
        }}
        .btn-ghost:active {{
          transform: scale(0.96);
        }}
        @media (max-width: 520px) {{
          .canvas-box {{
            height: 410px;
          }}
          .btn-primary, .btn-ghost {{
            padding: 9px 13px;
            font-size: 0.8rem;
          }}
        }}
      </style>
    </head>
    <body>
      <div class="wrap">
        <div class="canvas-box">
          <canvas id="picCanvas"></canvas>
          <div class="hint-pill" id="hintPill">✨ Drag to rotate • Pinch to zoom • Double-tap to scatter</div>
        </div>
        <div class="controls">
          <button class="btn-primary" id="assembleBtn">✨ Assemble</button>
          <button class="btn-ghost" id="scatterBtn">🌌 Scatter</button>
          <button class="btn-ghost active" id="depthBtn">🧊 3D Relief</button>
          <button class="btn-ghost active" id="shimmerBtn">💫 Shimmer</button>
          <button class="btn-ghost" id="resetBtn">🎯 Center</button>
        </div>
      </div>

      <script>
        (() => {{
          const IMG_SRC = "{data_uri}";
          const canvas = document.getElementById("picCanvas");
          const hintPill = document.getElementById("hintPill");
          const assembleBtn = document.getElementById("assembleBtn");
          const scatterBtn = document.getElementById("scatterBtn");
          const depthBtn = document.getElementById("depthBtn");
          const shimmerBtn = document.getElementById("shimmerBtn");
          const resetBtn = document.getElementById("resetBtn");
          if (!canvas) return;

          const isMobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) || window.innerWidth <= 768;
          const PORTRAIT_COUNT = isMobile ? 210000 : 680000;
          const HALO_COUNT = isMobile ? 4500 : 12000;
          const TOTAL_COUNT = PORTRAIT_COUNT + HALO_COUNT;

          let targetAssemble = 1.0;
          let currentAssemble = 0.0;
          let targetDepth = 1.0;
          let currentDepth = 1.0;
          let targetShimmer = 1.0;
          let currentShimmer = 1.0;

          let rotY = 0.0;
          let rotX = 0.03;
          let targetRotY = 0.0;
          let targetRotX = 0.03;
          let velY = 0.0;
          let velX = 0.0;
          let zoom = 1.0;
          let targetZoom = 1.0;

          let isDragging = false;
          let userHasDragged = false;
          let lastX = 0;
          let lastY = 0;
          let pinchStartDist = 0;
          let pinchStartZoom = 1.0;
          let lastTapTime = 0;
          let pointerNDC = {{ x: -99, y: -99 }};
          const startTime = performance.now();

          function hideHint() {{
            if (hintPill && !hintPill.classList.contains("hidden")) {{
              hintPill.classList.add("hidden");
            }}
          }}

          assembleBtn.addEventListener("click", () => {{
            targetAssemble = 1.0;
            hideHint();
          }});

          scatterBtn.addEventListener("click", () => {{
            targetAssemble = 0.0;
            hideHint();
          }});

          depthBtn.addEventListener("click", () => {{
            targetDepth = targetDepth > 0.5 ? 0.0 : 1.0;
            depthBtn.classList.toggle("active", targetDepth > 0.5);
          }});

          shimmerBtn.addEventListener("click", () => {{
            targetShimmer = targetShimmer > 0.5 ? 0.0 : 1.0;
            shimmerBtn.classList.toggle("active", targetShimmer > 0.5);
          }});

          resetBtn.addEventListener("click", () => {{
            userHasDragged = false;
            targetRotY = 0.0;
            targetRotX = 0.03;
            targetZoom = 1.0;
            velY = 0;
            velX = 0;
          }});

          canvas.addEventListener("wheel", (e) => {{
            e.preventDefault();
            targetZoom = Math.max(0.7, Math.min(2.2, targetZoom - e.deltaY * 0.001));
            hideHint();
          }}, {{ passive: false }});

          canvas.addEventListener("dblclick", () => {{
            targetAssemble = targetAssemble > 0.5 ? 0.0 : 1.0;
            hideHint();
          }});

          canvas.addEventListener("pointerdown", (e) => {{
            if (e.pointerType === "touch") return;
            isDragging = true;
            userHasDragged = true;
            hideHint();
            velY = 0;
            velX = 0;
            lastX = e.clientX;
            lastY = e.clientY;
            if (canvas.setPointerCapture) {{
              try {{ canvas.setPointerCapture(e.pointerId); }} catch {{}}
            }}
          }});

          window.addEventListener("pointerup", (e) => {{
            if (e.pointerType === "touch") return;
            isDragging = false;
          }});

          canvas.addEventListener("pointermove", (e) => {{
            if (e.pointerType === "touch") return;
            const rect = canvas.getBoundingClientRect();
            pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
            pointerNDC.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
            if (isDragging) {{
              const dx = e.clientX - lastX;
              const dy = e.clientY - lastY;
              velY = dx * 0.008;
              velX = dy * 0.006;
              targetRotY += velY;
              targetRotX = Math.max(-0.7, Math.min(0.7, targetRotX + velX));
              lastX = e.clientX;
              lastY = e.clientY;
            }}
          }});

          canvas.addEventListener("pointerleave", () => {{
            pointerNDC.x = -99;
            pointerNDC.y = -99;
          }});

          canvas.addEventListener("touchstart", (e) => {{
            hideHint();
            if (e.touches.length === 1) {{
              e.preventDefault();
              const now = performance.now();
              if (now - lastTapTime < 280) {{
                targetAssemble = targetAssemble > 0.5 ? 0.0 : 1.0;
              }}
              lastTapTime = now;

              const t = e.touches[0];
              const rect = canvas.getBoundingClientRect();
              pointerNDC.x = ((t.clientX - rect.left) / rect.width) * 2 - 1;
              pointerNDC.y = -(((t.clientY - rect.top) / rect.height) * 2 - 1);
              isDragging = true;
              userHasDragged = true;
              velY = 0;
              velX = 0;
              lastX = t.clientX;
              lastY = t.clientY;
            }} else if (e.touches.length === 2) {{
              e.preventDefault();
              isDragging = false;
              const dx = e.touches[0].clientX - e.touches[1].clientX;
              const dy = e.touches[0].clientY - e.touches[1].clientY;
              pinchStartDist = Math.hypot(dx, dy);
              pinchStartZoom = targetZoom;
            }}
          }}, {{ passive: false }});

          canvas.addEventListener("touchmove", (e) => {{
            if (e.touches.length === 1 && isDragging) {{
              e.preventDefault();
              const t = e.touches[0];
              const rect = canvas.getBoundingClientRect();
              pointerNDC.x = ((t.clientX - rect.left) / rect.width) * 2 - 1;
              pointerNDC.y = -(((t.clientY - rect.top) / rect.height) * 2 - 1);
              const dx = t.clientX - lastX;
              const dy = t.clientY - lastY;
              velY = dx * 0.011;
              velX = dy * 0.008;
              targetRotY += velY;
              targetRotX = Math.max(-0.7, Math.min(0.7, targetRotX + velX));
              lastX = t.clientX;
              lastY = t.clientY;
            }} else if (e.touches.length === 2 && pinchStartDist > 0) {{
              e.preventDefault();
              const dx = e.touches[0].clientX - e.touches[1].clientX;
              const dy = e.touches[0].clientY - e.touches[1].clientY;
              const dist = Math.hypot(dx, dy);
              targetZoom = Math.max(0.7, Math.min(2.2, pinchStartZoom * (dist / pinchStartDist)));
            }}
          }}, {{ passive: false }});

          canvas.addEventListener("touchend", () => {{
            isDragging = false;
            pinchStartDist = 0;
            pointerNDC.x = -99;
            pointerNDC.y = -99;
          }});

          const gl = canvas.getContext("webgl", {{ alpha: true, antialias: true }});
          if (!gl) return;

          const vsSource = `
            attribute vec3 aStart;
            attribute vec3 aTarget;
            attribute vec3 aColor;
            attribute float aSeed;
            attribute float aIsHalo;

            uniform float uAssemble;
            uniform float uDepth;
            uniform float uShimmer;
            uniform float uTime;
            uniform float uRotY;
            uniform float uRotX;
            uniform float uZoom;
            uniform float uAspect;
            uniform float uPointScale;
            uniform vec2 uMouse;

            varying vec3 vColor;
            varying float vAlpha;

            void main() {{
              float delay = aSeed * 0.34;
              float localT = clamp((uAssemble * 1.34 - delay) / 1.0, 0.0, 1.0);
              float ease = localT * localT * (3.0 - 2.0 * localT);

              float swirlAngle = (1.0 - ease) * (4.5 + aSeed * 6.5);
              vec3 targetPos = vec3(aTarget.x, aTarget.y, aTarget.z * uDepth);
              vec3 basePos = mix(aStart, targetPos, ease);

              if (aIsHalo > 0.5) {{
                // Gentle orbital drift for ambient stardust fireflies
                float orbit = uTime * (0.18 + aSeed * 0.25);
                float co = cos(orbit);
                float so = sin(orbit);
                basePos.xz = vec2(basePos.x * co - basePos.z * so, basePos.x * so + basePos.z * co);
                basePos.y += sin(uTime * 0.9 + aSeed * 40.0) * 0.06;
              }}

              float cs = cos(swirlAngle * (1.0 - ease));
              float sn = sin(swirlAngle * (1.0 - ease));
              vec3 pos = vec3(
                basePos.x * cs - basePos.z * sn,
                basePos.y + sin(uTime * 1.2 + aSeed * 50.0) * (0.002 + (1.0 - ease) * 0.08),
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

              float zDist = (2.15 / uZoom) + r2.z;
              vec2 proj = vec2(r2.x / (zDist * uAspect), r2.y / zDist) * 2.15;

              vec2 toMouse = proj - uMouse;
              float mDist = length(toMouse);
              float interactBoost = 0.0;
              if (mDist < 0.24 && mDist > 0.001) {{
                float force = (0.24 - mDist) / 0.24;
                if (aIsHalo > 0.5) {{
                  proj -= normalize(toMouse) * force * 0.06;
                }}
                interactBoost = force * 0.25;
              }}

              gl_Position = vec4(proj, r2.z * 0.22, 1.0);

              float twinkle = 0.5 + 0.5 * sin(uTime * 2.6 + aSeed * 62.8 + aTarget.x * 3.0);
              float sizeBoost = 1.0 + uShimmer * twinkle * 0.22 + interactBoost * 0.5;
              float baseSize = aIsHalo > 0.5 ? mix(1.6, 3.2, aSeed) : mix(1.45, 2.25, aSeed);
              gl_PointSize = baseSize * sizeBoost * uPointScale * (1.6 / zDist);

              vec3 shimmerCol = aColor * (1.0 + uShimmer * twinkle * 0.14 + interactBoost);
              vColor = min(vec3(1.0), shimmerCol);
              vAlpha = aIsHalo > 0.5
                ? (0.25 + 0.55 * twinkle)
                : (0.76 + 0.22 * ease);
            }}
          `;

          const fsSource = `
            precision mediump float;
            varying vec3 vColor;
            varying float vAlpha;

            void main() {{
              vec2 c = gl_PointCoord - vec2(0.5);
              float d = dot(c, c);
              if (d > 0.25) discard;
              float soft = 1.0 - smoothstep(0.05, 0.25, d);
              gl_FragColor = vec4(vColor, vAlpha * soft);
            }}
          `;

          function compileShader(type, source) {{
            const sh = gl.createShader(type);
            gl.shaderSource(sh, source);
            gl.compileShader(sh);
            return sh;
          }}

          const program = gl.createProgram();
          gl.attachShader(program, compileShader(gl.VERTEX_SHADER, vsSource));
          gl.attachShader(program, compileShader(gl.FRAGMENT_SHADER, fsSource));
          gl.linkProgram(program);
          gl.useProgram(program);

          function uploadAttrib(arr, name, size) {{
            const buf = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, buf);
            gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
            const loc = gl.getAttribLocation(program, name);
            gl.enableVertexAttribArray(loc);
            gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
          }}

          const uAssemble = gl.getUniformLocation(program, "uAssemble");
          const uDepth = gl.getUniformLocation(program, "uDepth");
          const uShimmer = gl.getUniformLocation(program, "uShimmer");
          const uTime = gl.getUniformLocation(program, "uTime");
          const uRotY = gl.getUniformLocation(program, "uRotY");
          const uRotX = gl.getUniformLocation(program, "uRotX");
          const uZoom = gl.getUniformLocation(program, "uZoom");
          const uAspect = gl.getUniformLocation(program, "uAspect");
          const uPointScale = gl.getUniformLocation(program, "uPointScale");
          const uMouse = gl.getUniformLocation(program, "uMouse");

          // Disable depth test so soft-edged particles blend like a luminous painting
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
          gl.disable(gl.DEPTH_TEST);

          function resizeCanvas() {{
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            const rect = canvas.getBoundingClientRect();
            if (rect.width === 0 || rect.height === 0) return;
            canvas.width = Math.floor(rect.width * dpr);
            canvas.height = Math.floor(rect.height * dpr);
            gl.viewport(0, 0, canvas.width, canvas.height);
          }}

          window.addEventListener("resize", resizeCanvas);
          resizeCanvas();

          let ready = false;
          const img = new Image();
          img.onload = () => {{
            const starts = new Float32Array(TOTAL_COUNT * 3);
            const targets = new Float32Array(TOTAL_COUNT * 3);
            const colors = new Float32Array(TOTAL_COUNT * 3);
            const seeds = new Float32Array(TOTAL_COUNT);
            const isHalo = new Float32Array(TOTAL_COUNT);

            const off = document.createElement("canvas");
            off.width = img.width;
            off.height = img.height;
            const octx = off.getContext("2d");
            octx.drawImage(img, 0, 0);
            const pixels = octx.getImageData(0, 0, img.width, img.height).data;

            const imgAspect = img.width / Math.max(1, img.height);
            const worldH = 1.54;
            const worldW = worldH * imgAspect;
            const fitScale = worldW > 1.78 ? 1.78 / worldW : 1.0;
            const finalW = worldW * fitScale;
            const finalH = worldH * fitScale;

            const gridCols = Math.ceil(Math.sqrt(PORTRAIT_COUNT * imgAspect));
            const gridRows = Math.ceil(PORTRAIT_COUNT / gridCols);

            for (let i = 0; i < TOTAL_COUNT; i++) {{
              const sTheta = Math.random() * Math.PI * 2;
              const sPhi = Math.acos(2 * Math.random() - 1);
              const sRad = 1.0 + Math.random() * 2.1;
              starts[i * 3] = sRad * Math.sin(sPhi) * Math.cos(sTheta);
              starts[i * 3 + 1] = sRad * Math.cos(sPhi);
              starts[i * 3 + 2] = sRad * Math.sin(sPhi) * Math.sin(sTheta);
              seeds[i] = Math.random();

              if (i < PORTRAIT_COUNT) {{
                isHalo[i] = 0.0;
                const col = i % gridCols;
                const row = Math.floor(i / gridCols);
                const u = Math.min(0.9999, Math.max(0.0, (col + Math.random()) / gridCols));
                const v = Math.min(0.9999, Math.max(0.0, (row + Math.random()) / gridRows));

                const px = Math.min(img.width - 1, Math.floor(u * img.width));
                const py = Math.min(img.height - 1, Math.floor(v * img.height));
                const idx = (py * img.width + px) * 4;

                const r = pixels[idx] / 255;
                const g = pixels[idx + 1] / 255;
                const b = pixels[idx + 2] / 255;
                const lum = 0.299 * r + 0.587 * g + 0.114 * b;

                targets[i * 3] = (u - 0.5) * finalW;
                targets[i * 3 + 1] = (0.5 - v) * finalH;
                targets[i * 3 + 2] = (lum - 0.45) * 0.06 + (Math.random() - 0.5) * 0.006;

                colors[i * 3] = Math.min(1.0, r * 1.06);
                colors[i * 3 + 1] = Math.min(1.0, g * 1.04);
                colors[i * 3 + 2] = Math.min(1.0, b * 1.04);
              }} else {{
                // Floating ambient stardust & rose/gold fireflies around the portrait
                isHalo[i] = 1.0;
                const ang = Math.random() * Math.PI * 2;
                const rad = 0.72 + Math.random() * 0.85;
                targets[i * 3] = Math.cos(ang) * rad;
                targets[i * 3 + 1] = (Math.random() - 0.5) * 1.9;
                targets[i * 3 + 2] = Math.sin(ang) * rad * 0.65;

                const isGold = Math.random() > 0.55;
                colors[i * 3] = 1.0;
                colors[i * 3 + 1] = isGold ? 0.82 : 0.48;
                colors[i * 3 + 2] = isGold ? 0.45 : 0.68;
              }}
            }}

            uploadAttrib(starts, "aStart", 3);
            uploadAttrib(targets, "aTarget", 3);
            uploadAttrib(colors, "aColor", 3);
            uploadAttrib(seeds, "aSeed", 1);
            uploadAttrib(isHalo, "aIsHalo", 1);
            ready = true;
          }};
          img.src = IMG_SRC;

          function render(now) {{
            if (ready) {{
              currentAssemble += (targetAssemble - currentAssemble) * 0.024;
              currentDepth += (targetDepth - currentDepth) * 0.08;
              currentShimmer += (targetShimmer - currentShimmer) * 0.08;
              zoom += (targetZoom - zoom) * 0.12;
              const elapsed = (now - startTime) * 0.001;

              if (!isDragging && !userHasDragged) {{
                targetRotY = Math.sin(elapsed * 0.45) * 0.16;
              }} else if (!isDragging) {{
                targetRotY += velY;
                targetRotX = Math.max(-0.7, Math.min(0.7, targetRotX + velX));
                velY *= 0.92;
                velX *= 0.92;
              }}

              rotY += (targetRotY - rotY) * 0.22;
              rotX += (targetRotX - rotX) * 0.22;
              const aspect = canvas.width / Math.max(1, canvas.height);
              const dpr = Math.min(window.devicePixelRatio || 1, 2);
              const pointScale = (isMobile ? 1.32 : 1.0) * Math.sqrt(dpr);

              gl.clearColor(0, 0, 0, 0);
              gl.clear(gl.COLOR_BUFFER_BIT);

              gl.uniform1f(uAssemble, currentAssemble);
              gl.uniform1f(uDepth, currentDepth);
              gl.uniform1f(uShimmer, currentShimmer);
              gl.uniform1f(uTime, elapsed);
              gl.uniform1f(uRotY, rotY);
              gl.uniform1f(uRotX, rotX);
              gl.uniform1f(uZoom, zoom);
              gl.uniform1f(uAspect, aspect);
              gl.uniform1f(uPointScale, pointScale);
              gl.uniform2f(uMouse, pointerNDC.x, pointerNDC.y);

              gl.drawArrays(gl.POINTS, 0, TOTAL_COUNT);
            }}
            requestAnimationFrame(render);
          }}

          requestAnimationFrame(render);
        }})();
      </script>
    </body>
    </html>
    """


# ---------------------------------------------------------
# Header, Particle Canvas & Photo Uploader
# ---------------------------------------------------------
st.markdown(
    """
    <div style="text-align:center;">
      <div class="hero-badge">✨ Woven From Stardust</div>
      <h1 class="hero-title">A Portrait Woven For <span class="script-accent">Shuhu</span></h1>
      <p class="hero-sub">Every tiny star found its place to draw you ❤️</p>
    </div>
    """,
    unsafe_allow_html=True,
)

default_path = Path(__file__).parent / "portrait.jpg"
uploaded = None

if default_path.exists():
    pil_img = Image.open(default_path)
else:
    pil_img = None

with st.expander("🖼️ Try another photo", expanded=pil_img is None):
    uploaded = st.file_uploader("Upload an image", type=["jpg", "jpeg", "png", "webp"], label_visibility="collapsed")

if uploaded is not None:
    pil_img = Image.open(uploaded)
elif pil_img is None:
    st.error("Could not find `portrait.jpg` in this folder. Please upload an image above.")
    st.stop()

data_uri = image_to_data_uri(pil_img)
components.html(render_particle_component(data_uri), height=565, scrolling=False)
