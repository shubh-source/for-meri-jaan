import base64
import io
from pathlib import Path

from PIL import Image, ImageOps
import streamlit as st
import streamlit.components.v1 as components

# ---------------------------------------------------------
# Page Config & Pure Black Coded-Portrait Styling
# ---------------------------------------------------------
st.set_page_config(
    page_title="Coded Cutout Portrait ✨",
    page_icon="✨",
    layout="centered",
    initial_sidebar_state="collapsed",
)

CUSTOM_CSS = """
<style>
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,600;0,700;1,600&family=Dancing+Script:wght@600;700&family=Plus+Jakarta+Sans:wght@500;600&display=swap');

.stApp {
    background: #000000;
    color: #ffffff;
    font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
}

header[data-testid="stHeader"],
footer,
#MainMenu,
div[data-testid="stToolbar"] {
    display: none !important;
}

.block-container {
    padding-top: 0.85rem !important;
    padding-bottom: 1rem !important;
    padding-left: 0.65rem !important;
    padding-right: 0.65rem !important;
    max-width: 820px !important;
}

.coded-headline {
    text-align: center;
    font-family: 'Cormorant Garamond', Georgia, serif;
    font-size: clamp(1.65rem, 5.4vw, 2.5rem);
    font-weight: 600;
    letter-spacing: 0.01em;
    color: #fff5f7;
    margin: 0 0 2px 0;
    text-shadow: 0 2px 18px rgba(255, 160, 185, 0.18);
}

.coded-sub {
    text-align: center;
    font-family: 'Dancing Script', cursive;
    font-size: clamp(1.45rem, 4.5vw, 2.05rem);
    font-weight: 700;
    color: #ff9eb5;
    margin: 0 0 10px 0;
    text-shadow: 0 0 20px rgba(255, 133, 163, 0.35);
}

@media (max-width: 640px) {
    .block-container {
        padding-top: 0.55rem !important;
    }
}
</style>
"""
st.markdown(CUSTOM_CSS, unsafe_allow_html=True)


def image_to_png_data_uri(img: Image.Image, max_dim: int = 800) -> str:
    """Preserve RGBA transparency for cutout, resize cleanly, and encode as PNG data URI."""
    img = ImageOps.exif_transpose(img).convert("RGBA")
    img.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    b64 = base64.b64encode(buf.getvalue()).decode("ascii")
    return f"data:image/png;base64,{b64}"


def render_dot_matrix_component(data_uri: str) -> str:
    """Return a pure-black halftone/LED dot-matrix WebGL cutout component."""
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
          background: #000000;
          font-family: "Plus Jakarta Sans", system-ui, sans-serif;
          color: #ffffff;
          overflow: hidden;
        }}
        .wrap {{
          display: flex;
          flex-direction: column;
          align-items: center;
          width: 100%;
          height: 100%;
          background: #000000;
        }}
        .canvas-box {{
          position: relative;
          width: 100%;
          height: 495px;
          background: #000000;
          margin-bottom: 12px;
          overflow: hidden;
        }}
        #dotCanvas {{
          width: 100%;
          height: 100%;
          display: block;
          cursor: grab;
          touch-action: none;
        }}
        #dotCanvas:active {{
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
          padding: 9px 16px;
          border-radius: 999px;
          font-family: inherit;
          font-size: 0.84rem;
          font-weight: 600;
          cursor: pointer;
          -webkit-tap-highlight-color: transparent;
          transition: transform 0.16s ease, background 0.16s ease, border-color 0.16s ease;
        }}
        .btn-primary {{
          border: none;
          background: linear-gradient(135deg, #ff5c8a, #ff85a3);
          color: #ffffff;
          box-shadow: 0 6px 20px rgba(255, 92, 138, 0.32);
        }}
        .btn-primary:active {{
          transform: scale(0.96);
        }}
        .btn-ghost {{
          background: rgba(255, 255, 255, 0.08);
          border: 1px solid rgba(255, 255, 255, 0.2);
          color: #d4d4d8;
        }}
        .btn-ghost.active {{
          border-color: rgba(255, 158, 181, 0.65);
          background: rgba(255, 133, 163, 0.16);
          color: #fff5f7;
        }}
        .btn-ghost:active {{
          transform: scale(0.96);
        }}
        @media (max-width: 520px) {{
          .canvas-box {{
            height: 430px;
          }}
          .btn-primary, .btn-ghost {{
            padding: 8px 13px;
            font-size: 0.79rem;
          }}
        }}
      </style>
    </head>
    <body>
      <div class="wrap">
        <div class="canvas-box">
          <canvas id="dotCanvas"></canvas>
        </div>
        <div class="controls">
          <button class="btn-primary" id="assembleBtn">✨ Assemble</button>
          <button class="btn-ghost" id="scatterBtn">🌌 Scatter</button>
          <button class="btn-ghost active" id="shimmerBtn">💫 Pulse</button>
          <button class="btn-ghost" id="resetBtn">🎯 Center</button>
        </div>
      </div>

      <script>
        (() => {{
          const IMG_SRC = "{data_uri}";
          const canvas = document.getElementById("dotCanvas");
          const assembleBtn = document.getElementById("assembleBtn");
          const scatterBtn = document.getElementById("scatterBtn");
          const shimmerBtn = document.getElementById("shimmerBtn");
          const resetBtn = document.getElementById("resetBtn");
          if (!canvas) return;

          const isMobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) || window.innerWidth <= 768;

          let targetAssemble = 1.0;
          let currentAssemble = 0.0;
          let targetShimmer = 1.0;
          let currentShimmer = 1.0;

          let rotY = 0.0;
          let rotX = 0.02;
          let targetRotY = 0.0;
          let targetRotX = 0.02;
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
          let targetGaze = {{ x: 0, y: 0 }};
          let currentGaze = {{ x: 0, y: 0 }};
          const startTime = performance.now();

          assembleBtn.addEventListener("click", () => {{ targetAssemble = 1.0; }});
          scatterBtn.addEventListener("click", () => {{ targetAssemble = 0.0; }});
          shimmerBtn.addEventListener("click", () => {{
            targetShimmer = targetShimmer > 0.5 ? 0.0 : 1.0;
            shimmerBtn.classList.toggle("active", targetShimmer > 0.5);
          }});
          resetBtn.addEventListener("click", () => {{
            userHasDragged = false;
            targetRotY = 0.0;
            targetRotX = 0.02;
            targetZoom = 1.0;
            velY = 0;
            velX = 0;
          }});

          canvas.addEventListener("wheel", (e) => {{
            e.preventDefault();
            targetZoom = Math.max(0.75, Math.min(2.4, targetZoom - e.deltaY * 0.001));
          }}, {{ passive: false }});

          canvas.addEventListener("dblclick", () => {{
            targetAssemble = targetAssemble > 0.5 ? 0.0 : 1.0;
          }});

          canvas.addEventListener("pointerdown", (e) => {{
            if (e.pointerType === "touch") return;
            isDragging = true;
            userHasDragged = true;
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
            targetGaze.x = Math.max(-1.0, Math.min(1.0, (pointerNDC.x - 0.14) * 1.4));
            targetGaze.y = Math.max(-1.0, Math.min(1.0, (pointerNDC.y - 0.24) * 1.6));
            if (isDragging) {{
              const dx = e.clientX - lastX;
              const dy = e.clientY - lastY;
              velY = dx * 0.008;
              velX = dy * 0.006;
              targetRotY += velY;
              targetRotX = Math.max(-0.55, Math.min(0.55, targetRotX + velX));
              lastX = e.clientX;
              lastY = e.clientY;
            }}
          }});

          canvas.addEventListener("pointerleave", () => {{
            pointerNDC.x = -99;
            pointerNDC.y = -99;
            targetGaze.x = 0;
            targetGaze.y = 0;
          }});

          canvas.addEventListener("touchstart", (e) => {{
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
              targetGaze.x = Math.max(-1.0, Math.min(1.0, (pointerNDC.x - 0.14) * 1.4));
              targetGaze.y = Math.max(-1.0, Math.min(1.0, (pointerNDC.y - 0.24) * 1.6));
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
              targetGaze.x = Math.max(-1.0, Math.min(1.0, (pointerNDC.x - 0.14) * 1.4));
              targetGaze.y = Math.max(-1.0, Math.min(1.0, (pointerNDC.y - 0.24) * 1.6));
              const dx = t.clientX - lastX;
              const dy = t.clientY - lastY;
              velY = dx * 0.011;
              velX = dy * 0.008;
              targetRotY += velY;
              targetRotX = Math.max(-0.55, Math.min(0.55, targetRotX + velX));
              lastX = t.clientX;
              lastY = t.clientY;
            }} else if (e.touches.length === 2 && pinchStartDist > 0) {{
              e.preventDefault();
              const dx = e.touches[0].clientX - e.touches[1].clientX;
              const dy = e.touches[0].clientY - e.touches[1].clientY;
              const dist = Math.hypot(dx, dy);
              targetZoom = Math.max(0.75, Math.min(2.4, pinchStartZoom * (dist / pinchStartDist)));
            }}
          }}, {{ passive: false }});

          canvas.addEventListener("touchend", () => {{
            isDragging = false;
            pinchStartDist = 0;
            pointerNDC.x = -99;
            pointerNDC.y = -99;
            targetGaze.x = 0;
            targetGaze.y = 0;
          }});

          const gl = canvas.getContext("webgl", {{ alpha: true, antialias: true }});
          if (!gl) return;

          const vsSource = `
            attribute vec3 aStart;
            attribute vec3 aTarget;
            attribute vec3 aColor;
            attribute float aSeed;
            attribute float aDotWeight;
            attribute vec2 aUV;
            attribute float aEdge;

            uniform float uAssemble;
            uniform float uShimmer;
            uniform float uTime;
            uniform float uRotY;
            uniform float uRotX;
            uniform float uZoom;
            uniform float uAspect;
            uniform float uCellPx;
            uniform vec2 uMouse;

            varying vec3 vColor;
            varying float vAlpha;
            varying vec2 vUV;
            varying float vGlow;

            void main() {{
              float delay = aSeed * 0.32;
              float localT = clamp((uAssemble * 1.32 - delay) / 1.0, 0.0, 1.0);
              float ease = localT * localT * (3.0 - 2.0 * localT);

              float swirlAngle = (1.0 - ease) * (4.2 + aSeed * 6.0);
              vec3 basePos = mix(aStart, aTarget, ease);

              float cs = cos(swirlAngle * (1.0 - ease));
              float sn = sin(swirlAngle * (1.0 - ease));
              vec3 pos = vec3(
                basePos.x * cs - basePos.z * sn,
                basePos.y + sin(uTime * 1.2 + aSeed * 50.0) * ((1.0 - ease) * 0.07 + aEdge * 0.018),
                basePos.x * sn + basePos.z * cs
              );
              pos.x += cos(uTime * 0.9 + aSeed * 37.0) * aEdge * 0.016;

              float cy = cos(uRotY);
              float sy = sin(uRotY);
              vec3 r1 = vec3(pos.x * cy - pos.z * sy, pos.y, pos.x * sy + pos.z * cy);

              float cx = cos(uRotX);
              float sx = sin(uRotX);
              vec3 r2 = vec3(r1.x, r1.y * cx - r1.z * sx, r1.y * sx + r1.z * cx);

              float zDist = (2.1 / uZoom) + r2.z;
              vec2 proj = vec2(r2.x / (zDist * uAspect), r2.y / zDist) * 2.1;

              vec2 toMouse = proj - uMouse;
              float mDist = length(toMouse);
              float interactBoost = 0.0;
              if (mDist < 0.22 && mDist > 0.001) {{
                interactBoost = ((0.22 - mDist) / 0.22) * 0.28;
              }}

              gl_Position = vec4(proj, r2.z * 0.2, 1.0);

              float pulse = 0.5 + 0.5 * sin(uTime * 2.4 - aTarget.y * 4.5 + aTarget.x * 2.0);
              float sizeFactor = mix(0.45, 0.96, aDotWeight) * (1.0 + uShimmer * pulse * 0.07 + interactBoost * 0.25);
              gl_PointSize = max(1.2, uCellPx * (2.1 / zDist) * sizeFactor);

              vColor = min(vec3(1.0), aColor * (1.08 + uShimmer * pulse * 0.08 + interactBoost));
              vAlpha = (0.85 + 0.15 * ease) * (1.0 - aEdge * 0.55);
              vUV = aUV;
              vGlow = 1.08 + uShimmer * pulse * 0.08 + interactBoost;
            }}
          `;

          const fsSource = `
            precision mediump float;
            uniform sampler2D uTex;
            uniform vec2 uGaze;

            varying vec3 vColor;
            varying float vAlpha;
            varying vec2 vUV;
            varying float vGlow;

            float eyeMask(vec2 uv, vec2 center, vec2 radii) {{
              vec2 d = (uv - center) / radii;
              float dist = length(d);
              return 1.0 - smoothstep(0.35, 1.0, dist);
            }}

            void main() {{
              vec2 c = gl_PointCoord - vec2(0.5);
              float r = length(c);
              if (r > 0.48) discard;

              float m1 = eyeMask(vUV, vec2(0.5066, 0.3874), vec2(0.038, 0.032));
              float m2 = eyeMask(vUV, vec2(0.6685, 0.3399), vec2(0.031, 0.028));
              float m = max(m1, m2);

              vec3 col = vColor;
              if (m > 0.01) {{
                vec2 gazeOffset = vec2(uGaze.x * 0.013, -uGaze.y * 0.010);
                vec2 eyeUV = vUV - gazeOffset * m;
                vec3 texCol = texture2D(uTex, eyeUV).rgb;
                col = min(vec3(1.0), texCol * vGlow);
              }}

              float edge = 1.0 - smoothstep(0.32, 0.48, r);
              gl_FragColor = vec4(col, vAlpha * edge);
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
          const uShimmer = gl.getUniformLocation(program, "uShimmer");
          const uTime = gl.getUniformLocation(program, "uTime");
          const uRotY = gl.getUniformLocation(program, "uRotY");
          const uRotX = gl.getUniformLocation(program, "uRotX");
          const uZoom = gl.getUniformLocation(program, "uZoom");
          const uAspect = gl.getUniformLocation(program, "uAspect");
          const uCellPx = gl.getUniformLocation(program, "uCellPx");
          const uMouse = gl.getUniformLocation(program, "uMouse");
          const uGaze = gl.getUniformLocation(program, "uGaze");
          const uTex = gl.getUniformLocation(program, "uTex");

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

          let dotCount = 0;
          let finalWorldW = 1.2;
          let gridColsRef = 140;

          const img = new Image();
          img.onload = () => {{
            const off = document.createElement("canvas");
            off.width = img.width;
            off.height = img.height;
            const octx = off.getContext("2d");
            octx.drawImage(img, 0, 0);
            const pixels = octx.getImageData(0, 0, img.width, img.height).data;

            const imgAspect = img.width / Math.max(1, img.height);
            const worldH = 1.66;
            const worldW = worldH * imgAspect;
            const fitScale = worldW > 1.75 ? 1.75 / worldW : 1.0;
            const finalW = worldW * fitScale;
            const finalH = worldH * fitScale;
            finalWorldW = finalW;

            // Halftone / LED matrix grid resolution (clearly visible dot-matrix look!)
            const gridCols = isMobile ? 115 : 155;
            const gridRows = Math.max(1, Math.round(gridCols / imgAspect));
            gridColsRef = gridCols;

            const startsList = [];
            const targetsList = [];
            const colorsList = [];
            const seedsList = [];
            const weightsList = [];
            const uvsList = [];
            const edgesList = [];

            const tex = gl.createTexture();
            gl.bindTexture(gl.TEXTURE_2D, tex);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
            gl.activeTexture(gl.TEXTURE0);
            gl.uniform1i(uTex, 0);

            for (let row = 0; row < gridRows; row++) {{
              for (let col = 0; col < gridCols; col++) {{
                const u = (col + 0.5) / gridCols;
                const v = (row + 0.5) / gridRows;
                const px = Math.min(img.width - 1, Math.floor(u * img.width));
                const py = Math.min(img.height - 1, Math.floor(v * img.height));
                const idx = (py * img.width + px) * 4;

                const a = pixels[idx + 3] / 255;
                // Skip removed background completely
                if (a < 0.2) continue;

                // Measure proximity to straight frame borders (top, bottom, left, right) & cutout edge
                const borderDist = Math.min(u / 0.10, (1.0 - u) / 0.10, v / 0.09, (1.0 - v) / 0.12);
                const borderEdge = Math.max(0.0, 1.0 - Math.min(1.0, borderDist));
                const alphaEdge = a < 0.85 ? (0.85 - a) / 0.65 : 0.0;
                const edgeT = Math.min(1.0, Math.max(borderEdge, alphaEdge));

                // Thin out dots progressively at the edges so no straight line remains
                if (edgeT > 0.05 && Math.random() < edgeT * 0.72) continue;

                const r = pixels[idx] / 255;
                const g = pixels[idx + 1] / 255;
                const b = pixels[idx + 2] / 255;
                const lum = 0.299 * r + 0.587 * g + 0.114 * b;

                const sTheta = Math.random() * Math.PI * 2;
                const sPhi = Math.acos(2 * Math.random() - 1);
                const sRad = 1.0 + Math.random() * 2.0;
                startsList.push(
                  sRad * Math.sin(sPhi) * Math.cos(sTheta),
                  sRad * Math.cos(sPhi),
                  sRad * Math.sin(sPhi) * Math.sin(sTheta)
                );

                // Gently release edge dots outward so corners dissolve organically
                const release = edgeT * edgeT;
                targetsList.push(
                  (u - 0.5) * finalW + (Math.random() - 0.5) * release * 0.14,
                  (0.5 - v) * finalH + (Math.random() - 0.5) * release * 0.14,
                  (lum - 0.45) * 0.05 + (Math.random() - 0.5) * release * 0.09
                );

                // Keep dark hair subtly visible against black background
                const lift = Math.max(0.08, lum);
                colorsList.push(
                  Math.min(1.0, r * 1.08 + (lum < 0.18 ? 0.06 : 0)),
                  Math.min(1.0, g * 1.06 + (lum < 0.18 ? 0.04 : 0)),
                  Math.min(1.0, b * 1.06 + (lum < 0.18 ? 0.04 : 0))
                );

                seedsList.push(Math.random());
                weightsList.push(Math.pow(lift, 0.55) * (1.0 - edgeT * 0.35));
                uvsList.push(u, v);
                edgesList.push(edgeT);
              }}
            }}

            dotCount = seedsList.length;
            uploadAttrib(new Float32Array(startsList), "aStart", 3);
            uploadAttrib(new Float32Array(targetsList), "aTarget", 3);
            uploadAttrib(new Float32Array(colorsList), "aColor", 3);
            uploadAttrib(new Float32Array(seedsList), "aSeed", 1);
            uploadAttrib(new Float32Array(weightsList), "aDotWeight", 1);
            uploadAttrib(new Float32Array(uvsList), "aUV", 2);
            uploadAttrib(new Float32Array(edgesList), "aEdge", 1);
          }};
          img.src = IMG_SRC;

          function render(now) {{
            if (dotCount > 0) {{
              currentAssemble += (targetAssemble - currentAssemble) * 0.0085;
              currentShimmer += (targetShimmer - currentShimmer) * 0.08;
              zoom += (targetZoom - zoom) * 0.12;
              currentGaze.x += (targetGaze.x - currentGaze.x) * 0.16;
              currentGaze.y += (targetGaze.y - currentGaze.y) * 0.16;
              const elapsed = (now - startTime) * 0.001;

              if (!isDragging && !userHasDragged) {{
                targetRotY = Math.sin(elapsed * 0.45) * 0.14;
              }} else if (!isDragging) {{
                targetRotY += velY;
                targetRotX = Math.max(-0.55, Math.min(0.55, targetRotX + velX));
                velY *= 0.92;
                velX *= 0.92;
              }}

              rotY += (targetRotY - rotY) * 0.22;
              rotX += (targetRotX - rotX) * 0.22;
              const aspect = canvas.width / Math.max(1, canvas.height);
              const cellPx = (canvas.width * 0.5 * finalWorldW * 2.1) / (2.1 * aspect * gridColsRef);

              gl.clearColor(0, 0, 0, 1);
              gl.clear(gl.COLOR_BUFFER_BIT);

              gl.uniform1f(uAssemble, currentAssemble);
              gl.uniform1f(uShimmer, currentShimmer);
              gl.uniform1f(uTime, elapsed);
              gl.uniform1f(uRotY, rotY);
              gl.uniform1f(uRotX, rotX);
              gl.uniform1f(uZoom, zoom);
              gl.uniform1f(uAspect, aspect);
              gl.uniform1f(uCellPx, cellPx);
              gl.uniform2f(uMouse, pointerNDC.x, pointerNDC.y);
              gl.uniform2f(uGaze, currentGaze.x, currentGaze.y);

              gl.drawArrays(gl.POINTS, 0, dotCount);
            }}
            requestAnimationFrame(render);
          }}

          requestAnimationFrame(render);
        }})();
      </script>
    </body>
    </html>
    """


st.markdown(
    """
    <h1 class="coded-headline">Sorry if I messed up something.</h1>
    <p class="coded-sub">dear shuhu</p>
    """,
    unsafe_allow_html=True,
)

cutout_path = Path(__file__).parent / "portrait2_cutout.png"
if not cutout_path.exists():
    st.error("Could not find `portrait2_cutout.png` in this folder.")
    st.stop()

pil_img = Image.open(cutout_path)
data_uri = image_to_png_data_uri(pil_img)
components.html(render_dot_matrix_component(data_uri), height=560, scrolling=False)
