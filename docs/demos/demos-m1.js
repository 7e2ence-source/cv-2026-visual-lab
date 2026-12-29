(function () {
  window.CVLab = window.CVLab || {};

  // 高清 Canvas 辅助函数（适配 Retina / 高分屏）
  function setupCanvas(canvas, logicalW, logicalH) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = logicalW * dpr;
    canvas.height = logicalH * dpr;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  }

  function getCanvasPoint(canvas, evt, logicalW, logicalH) {
    const rect = canvas.getBoundingClientRect();
    const clientX = evt.touches ? evt.touches[0].clientX : evt.clientX;
    const clientY = evt.touches ? evt.touches[0].clientY : evt.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * logicalW,
      y: ((clientY - rect.top) / rect.height) * logicalH
    };
  }

  /* ============================================================
     DEMO 1: IoU / GIoU / DIoU / CIoU 交互式拖动演示（极简浅色风格）
  ============================================================ */
  function initIoUDemo(container) {
    const W = 540, H = 310;
    container.innerHTML = `
      <div class="canvas-wrap">
        <canvas id="canvas-iou" style="cursor: grab;"></canvas>
      </div>
      <div class="live-readout">
        <div class="readout-box"><span class="readout-label">标准 IoU</span><span class="readout-val" id="val-iou">0.00</span></div>
        <div class="readout-box"><span class="readout-label">GIoU (闭包惩罚)</span><span class="readout-val" id="val-giou">0.00</span></div>
        <div class="readout-box"><span class="readout-label">DIoU (中心距)</span><span class="readout-val" id="val-diou">0.00</span></div>
        <div class="readout-box"><span class="readout-label">CIoU (+长宽比)</span><span class="readout-val" id="val-ciou">0.00</span></div>
      </div>
      <div class="demo-controls">
        <div class="control-row">
          <label>预测框 B 宽度：<strong id="iou-bw-lbl">150</strong>px
            <input type="range" id="iou-bw" min="60" max="240" value="150" />
          </label>
          <label>预测框 B 高度：<strong id="iou-bh-lbl">120</strong>px
            <input type="range" id="iou-bh" min="50" max="200" value="120" />
          </label>
        </div>
        <div class="control-row">
          <span>快捷场景：</span>
          <div class="btn-group">
            <button class="mini-btn" data-preset="overlap">正常重叠</button>
            <button class="mini-btn" data-preset="disjoint">完全不相交（看梯度消失）</button>
            <button class="mini-btn" data-preset="contain">包含关系（看 GIoU 退化）</button>
            <button class="mini-btn" data-preset="aspect">细长框（看 CIoU 惩罚）</button>
          </div>
        </div>
      </div>
    `;

    const canvas = container.querySelector('#canvas-iou');
    const ctx = setupCanvas(canvas, W, H);
    const boxA = { x: 110, y: 85, w: 150, h: 120 };
    const boxB = { x: 195, y: 115, w: 150, h: 120 };

    let dragging = false;
    let offsetX = 0, offsetY = 0;

    const bwSlider = container.querySelector('#iou-bw');
    const bhSlider = container.querySelector('#iou-bh');

    function calcMetrics(a, b) {
      const ax1 = a.x, ay1 = a.y, ax2 = a.x + a.w, ay2 = a.y + a.h;
      const bx1 = b.x, by1 = b.y, bx2 = b.x + b.w, by2 = b.y + b.h;

      const ix1 = Math.max(ax1, bx1), iy1 = Math.max(ay1, by1);
      const ix2 = Math.min(ax2, bx2), iy2 = Math.min(ay2, by2);
      const iw = Math.max(0, ix2 - ix1), ih = Math.max(0, iy2 - iy1);
      const inter = iw * ih;
      const areaA = a.w * a.h;
      const areaB = b.w * b.h;
      const union = areaA + areaB - inter + 1e-7;
      const iou = inter / union;

      const cx1 = Math.min(ax1, bx1), cy1 = Math.min(ay1, by1);
      const cx2 = Math.max(ax2, bx2), cy2 = Math.max(ay2, by2);
      const areaC = (cx2 - cx1) * (cy2 - cy1) + 1e-7;
      const giou = iou - (areaC - union) / areaC;

      const acx = ax1 + a.w / 2, acy = ay1 + a.h / 2;
      const bcx = bx1 + b.w / 2, bcy = by1 + b.h / 2;
      const rho2 = (acx - bcx) ** 2 + (acy - bcy) ** 2;
      const c2 = (cx2 - cx1) ** 2 + (cy2 - cy1) ** 2 + 1e-7;
      const diou = iou - rho2 / c2;

      const v = (4 / (Math.PI ** 2)) * (Math.atan(a.w / a.h) - Math.atan(b.w / b.h)) ** 2;
      const alpha = v / (1 - iou + v + 1e-7);
      const ciou = diou - alpha * v;

      return { iou, giou, diou, ciou, ix1, iy1, iw, ih, cx1, cy1, cx2, cy2, acx, acy, bcx, bcy };
    }

    function render() {
      ctx.clearRect(0, 0, W, H);
      ctx.strokeStyle = '#eef2f6';
      ctx.lineWidth = 1;
      for (let x = 0; x <= W; x += 30) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 0; y <= H; y += 30) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

      const m = calcMetrics(boxA, boxB);

      // 最小外接闭包框 C
      ctx.save();
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(m.cx1, m.cy1, m.cx2 - m.cx1, m.cy2 - m.cy1);
      ctx.fillStyle = '#b45309';
      ctx.font = '600 11px JetBrains Mono, monospace';
      ctx.fillText('最小闭包框 C', m.cx1 + 6, Math.max(14, m.cy1 - 6));
      ctx.restore();

      // 真实框 A
      ctx.fillStyle = 'rgba(14, 165, 233, 0.12)';
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 2;
      ctx.fillRect(boxA.x, boxA.y, boxA.w, boxA.h);
      ctx.strokeRect(boxA.x, boxA.y, boxA.w, boxA.h);
      ctx.fillStyle = '#0369a1';
      ctx.font = '600 12px Inter, sans-serif';
      ctx.fillText('真实框 A (固定)', boxA.x + 8, boxA.y + 18);

      // 预测框 B
      ctx.fillStyle = 'rgba(79, 70, 229, 0.12)';
      ctx.strokeStyle = '#4f46e5';
      ctx.lineWidth = 2.2;
      ctx.fillRect(boxB.x, boxB.y, boxB.w, boxB.h);
      ctx.strokeRect(boxB.x, boxB.y, boxB.w, boxB.h);
      ctx.fillStyle = '#4338ca';
      ctx.fillText('预测框 B (可拖动)', boxB.x + 8, boxB.y + 18);

      // 交集区域
      if (m.iw > 0 && m.ih > 0) {
        ctx.fillStyle = 'rgba(13, 148, 136, 0.22)';
        ctx.fillRect(m.ix1, m.iy1, m.iw, m.ih);
        ctx.strokeStyle = '#0d9488';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(m.ix1, m.iy1, m.iw, m.ih);
      }

      // 中心点连线 d
      ctx.save();
      ctx.strokeStyle = '#e11d48';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(m.acx, m.acy);
      ctx.lineTo(m.bcx, m.bcy);
      ctx.stroke();
      [[m.acx, m.acy, '#0284c7'], [m.bcx, m.bcy, '#4f46e5']].forEach(([cx, cy, col]) => {
        ctx.beginPath(); ctx.arc(cx, cy, 4.5, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill();
      });
      ctx.fillStyle = '#be123c';
      ctx.font = '600 11px JetBrains Mono, monospace';
      ctx.fillText('中心距 d', (m.acx + m.bcx) / 2 + 6, (m.acy + m.bcy) / 2 - 4);
      ctx.restore();

      const setVal = (id, v) => {
        const el = container.querySelector(id);
        el.textContent = v.toFixed(3);
        el.style.color = v > 0.5 ? '#0d9488' : v > 0 ? '#4f46e5' : '#e11d48';
      };
      setVal('#val-iou', m.iou);
      setVal('#val-giou', m.giou);
      setVal('#val-diou', m.diou);
      setVal('#val-ciou', m.ciou);
    }

    function startDrag(e) {
      const p = getCanvasPoint(canvas, e, W, H);
      if (p.x >= boxB.x && p.x <= boxB.x + boxB.w && p.y >= boxB.y && p.y <= boxB.y + boxB.h) {
        dragging = true;
        offsetX = p.x - boxB.x;
        offsetY = p.y - boxB.y;
        canvas.style.cursor = 'grabbing';
      }
    }
    function moveDrag(e) {
      if (!dragging) return;
      e.preventDefault();
      const p = getCanvasPoint(canvas, e, W, H);
      boxB.x = Math.max(8, Math.min(W - boxB.w - 8, p.x - offsetX));
      boxB.y = Math.max(8, Math.min(H - boxB.h - 8, p.y - offsetY));
      render();
    }
    function endDrag() {
      dragging = false;
      canvas.style.cursor = 'grab';
    }

    canvas.addEventListener('mousedown', startDrag);
    window.addEventListener('mousemove', moveDrag);
    window.addEventListener('mouseup', endDrag);
    canvas.addEventListener('touchstart', startDrag, { passive: false });
    window.addEventListener('touchmove', moveDrag, { passive: false });
    window.addEventListener('touchend', endDrag);

    bwSlider.addEventListener('input', () => {
      boxB.w = Number(bwSlider.value);
      container.querySelector('#iou-bw-lbl').textContent = boxB.w;
      boxB.x = Math.min(boxB.x, W - boxB.w - 8);
      render();
    });
    bhSlider.addEventListener('input', () => {
      boxB.h = Number(bhSlider.value);
      container.querySelector('#iou-bh-lbl').textContent = boxB.h;
      boxB.y = Math.min(boxB.y, H - boxB.h - 8);
      render();
    });

    container.querySelectorAll('[data-preset]').forEach(btn => {
      btn.addEventListener('click', () => {
        const p = btn.dataset.preset;
        if (p === 'overlap') Object.assign(boxB, { x: 195, y: 115, w: 150, h: 120 });
        if (p === 'disjoint') Object.assign(boxB, { x: 345, y: 140, w: 130, h: 105 });
        if (p === 'contain') Object.assign(boxB, { x: 145, y: 110, w: 75, h: 65 });
        if (p === 'aspect') Object.assign(boxB, { x: 150, y: 55, w: 70, h: 185 });
        bwSlider.value = boxB.w; bhSlider.value = boxB.h;
        container.querySelector('#iou-bw-lbl').textContent = boxB.w;
        container.querySelector('#iou-bh-lbl').textContent = boxB.h;
        render();
      });
    });

    render();
  }

  /* ============================================================
     DEMO 2: NMS vs Soft-NMS 交互式遮挡抑制演示
  ============================================================ */
  function initNMSDemo(container) {
    const W = 540, H = 300;
    container.innerHTML = `
      <div class="canvas-wrap">
        <canvas id="canvas-nms"></canvas>
      </div>
      <div class="live-readout">
        <div class="readout-box"><span class="readout-label">保留框数</span><span class="readout-val" id="nms-kept">0</span></div>
        <div class="readout-box"><span class="readout-label">被抑制框数</span><span class="readout-val" id="nms-drop">0</span></div>
        <div class="readout-box"><span class="readout-label">遮挡目标 2 状态</span><span class="readout-val" id="nms-t2" style="font-size:13px;">存活</span></div>
      </div>
      <div class="demo-controls">
        <div class="control-row">
          <label>IoU 抑制阈值：<strong id="nms-th-lbl">0.40</strong>
            <input type="range" id="nms-th" min="0.15" max="0.85" step="0.05" value="0.40" />
          </label>
          <div class="btn-group">
            <button class="mini-btn active" data-mode="hard">Hard-NMS (标准一刀切)</button>
            <button class="mini-btn" data-mode="soft">Soft-NMS (高斯衰减)</button>
          </div>
        </div>
        <div class="control-row" style="font-size:12px; color:#6b7280;">
          <span>提示：目标 1(主框 0.94) 与 遮挡目标 2(主框 0.81) 的 IoU ≈ 0.44。试着把阈值调低到 0.40 以下对比两种模式！</span>
        </div>
      </div>
    `;

    const canvas = container.querySelector('#canvas-nms');
    const ctx = setupCanvas(canvas, W, H);

    const rawBoxes = [
      { id: 'T1-主框', target: 1, x: 115, y: 48, w: 155, h: 205, score: 0.94 },
      { id: 'T1-偏移A', target: 1, x: 102, y: 58, w: 152, h: 198, score: 0.86 },
      { id: 'T1-偏移B', target: 1, x: 128, y: 40, w: 148, h: 202, score: 0.73 },
      { id: 'T2-主框(遮挡)', target: 2, x: 172, y: 56, w: 155, h: 205, score: 0.81 },
      { id: 'T2-偏移A', target: 2, x: 186, y: 66, w: 150, h: 196, score: 0.68 },
      { id: '误检框', target: 0, x: 375, y: 110, w: 110, h: 115, score: 0.28 }
    ];

    let mode = 'hard';
    let thresh = 0.40;
    const scoreCutoff = 0.35;

    function boxIoU(a, b) {
      const ix1 = Math.max(a.x, b.x), iy1 = Math.max(a.y, b.y);
      const ix2 = Math.min(a.x + a.w, b.x + b.w), iy2 = Math.min(a.y + a.h, b.y + b.h);
      const inter = Math.max(0, ix2 - ix1) * Math.max(0, iy2 - iy1);
      return inter / (a.w * a.h + b.w * b.h - inter + 1e-7);
    }

    function runNMS() {
      const list = rawBoxes.map(b => ({ ...b, curScore: b.score, status: 'pending', note: '' }));
      const kept = [];

      if (mode === 'hard') {
        list.sort((a, b) => b.curScore - a.curScore);
        for (const b of list) {
          if (b.curScore < scoreCutoff) { b.status = 'dropped'; b.note = '低分过滤'; continue; }
          let killed = false;
          for (const k of kept) {
            const iou = boxIoU(b, k);
            if (iou > thresh) {
              killed = true;
              b.status = 'dropped';
              b.note = `IoU=${iou.toFixed(2)}>${thresh.toFixed(2)}`;
              break;
            }
          }
          if (!killed) { b.status = 'kept'; kept.push(b); }
        }
      } else {
        const sigma = 0.45;
        const pool = [...list];
        while (pool.length > 0) {
          pool.sort((a, b) => b.curScore - a.curScore);
          const top = pool.shift();
          if (top.curScore < scoreCutoff) {
            top.status = 'dropped';
            top.note = `衰减后=${top.curScore.toFixed(2)}<${scoreCutoff}`;
            continue;
          }
          top.status = 'kept';
          kept.push(top);
          for (const other of pool) {
            const iou = boxIoU(top, other);
            if (iou > 0.05) {
              other.curScore = other.curScore * Math.exp(-(iou * iou) / sigma);
            }
          }
        }
      }
      return list;
    }

    function drawSilhouette(cx, cy, color, label) {
      ctx.save();
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(cx, cy - 58, 20, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(cx - 26, cy - 32, 52, 76);
      ctx.fillRect(cx - 22, cy + 44, 17, 50);
      ctx.fillRect(cx + 5, cy + 44, 17, 50);
      ctx.fillStyle = '#64748b';
      ctx.font = '11px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, cx, cy + 114);
      ctx.restore();
    }

    function render() {
      ctx.clearRect(0, 0, W, H);
      drawSilhouette(192, 152, 'rgba(13, 148, 136, 0.14)', '真实目标 1');
      drawSilhouette(250, 160, 'rgba(79, 70, 229, 0.14)', '真实目标 2 (被遮挡)');

      const res = runNMS();
      const dropped = res.filter(b => b.status === 'dropped');
      const kept = res.filter(b => b.status === 'kept');

      dropped.forEach(b => {
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(225, 29, 72, 0.45)';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(b.x, b.y, b.w, b.h);
        ctx.fillStyle = '#be123c';
        ctx.font = '10.5px JetBrains Mono, monospace';
        ctx.fillText(`✕ ${b.id} (${b.note})`, b.x + 4, b.y + b.h - 6);
        ctx.restore();
      });

      kept.forEach(b => {
        const col = b.target === 1 ? '#0d9488' : '#4f46e5';
        ctx.save();
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.4;
        ctx.fillStyle = b.target === 1 ? 'rgba(13,148,136,0.08)' : 'rgba(79,70,229,0.08)';
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.strokeRect(b.x, b.y, b.w, b.h);
        const tag = `✓ ${b.id}: ${b.curScore.toFixed(2)}`;
        ctx.font = '600 11px JetBrains Mono, monospace';
        const tw = ctx.measureText(tag).width + 12;
        ctx.fillStyle = col;
        ctx.fillRect(b.x, b.y - 20, tw, 20);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(tag, b.x + 6, b.y - 6);
        ctx.restore();
      });

      container.querySelector('#nms-kept').textContent = kept.length;
      container.querySelector('#nms-drop').textContent = dropped.length;
      const t2 = res.find(b => b.id.startsWith('T2-主框'));
      const t2El = container.querySelector('#nms-t2');
      if (t2.status === 'kept') {
        t2El.textContent = `✓ 成功保留 (${t2.curScore.toFixed(2)})`;
        t2El.style.color = '#0d9488';
      } else {
        t2El.textContent = '✕ 被误杀漏检！';
        t2El.style.color = '#e11d48';
      }
    }

    const thSlider = container.querySelector('#nms-th');
    thSlider.addEventListener('input', () => {
      thresh = Number(thSlider.value);
      container.querySelector('#nms-th-lbl').textContent = thresh.toFixed(2);
      render();
    });

    container.querySelectorAll('[data-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        container.querySelectorAll('[data-mode]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        mode = btn.dataset.mode;
        thSlider.disabled = mode === 'soft';
        render();
      });
    });

    render();
  }

  /* ============================================================
     DEMO 3: 2D 卷积、Stride、Padding、Dilation 交互演示
  ============================================================ */
  function initConvDemo(container) {
    const W = 540, H = 290;
    container.innerHTML = `
      <div class="canvas-wrap">
        <canvas id="canvas-conv"></canvas>
      </div>
      <div class="live-readout">
        <div class="readout-box"><span class="readout-label">输出尺寸 H_out × W_out</span><span class="readout-val" id="conv-size">4 × 4</span></div>
        <div class="readout-box"><span class="readout-label">有效感受野</span><span class="readout-val" id="conv-rf">3 × 3</span></div>
        <div class="readout-box"><span class="readout-label">当前点积结果</span><span class="readout-val" id="conv-dot">0</span></div>
      </div>
      <div class="demo-controls">
        <div class="control-row">
          <div class="btn-group">
            <button class="mini-btn active" id="conv-play">⏸ 暂停滑动</button>
            <button class="mini-btn" id="conv-step">单步 →</button>
          </div>
          <div class="btn-group">
            <button class="mini-btn active" data-k="edge">竖直边缘核</button>
            <button class="mini-btn" data-k="sharp">锐化核</button>
          </div>
        </div>
        <div class="control-row">
          <label>Stride (步长):
            <select id="conv-s" class="mini-btn"><option value="1" selected>1</option><option value="2">2</option></select>
          </label>
          <label>Padding (填充):
            <select id="conv-p" class="mini-btn"><option value="0" selected>0</option><option value="1">1</option></select>
          </label>
          <label>Dilation (空洞):
            <select id="conv-d" class="mini-btn"><option value="1" selected>1</option><option value="2">2</option></select>
          </label>
        </div>
      </div>
    `;

    const canvas = container.querySelector('#canvas-conv');
    const ctx = setupCanvas(canvas, W, H);

    const baseImg = [
      [1, 1, 2, 8, 9, 8],
      [1, 2, 2, 9, 8, 9],
      [2, 1, 2, 8, 9, 8],
      [1, 2, 1, 9, 8, 9],
      [2, 1, 2, 8, 9, 8],
      [1, 1, 2, 8, 8, 9]
    ];

    const kernels = {
      edge: [[-1, 0, 1], [-1, 0, 1], [-1, 0, 1]],
      sharp: [[0, -1, 0], [-1, 5, -1], [0, -1, 0]]
    };

    let stride = 1, padding = 0, dilation = 1, kernelKey = 'edge';
    let stepIdx = 0, playing = true;

    function getPadded() {
      const H_in = 6, P = padding;
      const size = H_in + 2 * P;
      return Array.from({ length: size }, (_, r) =>
        Array.from({ length: size }, (_, c) => {
          const sr = r - P, sc = c - P;
          if (sr < 0 || sc < 0 || sr >= H_in || sc >= H_in) return { val: 0, pad: true };
          return { val: baseImg[sr][sc], pad: false };
        })
      );
    }

    function computeAll() {
      const grid = getPadded();
      const N = grid.length;
      const effK = dilation * 2 + 1;
      const outSize = Math.max(1, Math.floor((N - effK) / stride) + 1);
      const ker = kernels[kernelKey];
      const out = [];
      for (let oi = 0; oi < outSize; oi++) {
        const row = [];
        for (let oj = 0; oj < outSize; oj++) {
          let sum = 0;
          for (let ki = 0; ki < 3; ki++) {
            for (let kj = 0; kj < 3; kj++) {
              const rr = oi * stride + ki * dilation;
              const cc = oj * stride + kj * dilation;
              sum += grid[rr][cc].val * ker[ki][kj];
            }
          }
          row.push(sum);
        }
        out.push(row);
      }
      return { grid, N, effK, outSize, out, ker };
    }

    function render() {
      ctx.clearRect(0, 0, W, H);
      const { grid, N, effK, outSize, out, ker } = computeAll();
      const totalSteps = outSize * outSize;
      stepIdx = stepIdx % totalSteps;
      const curR = Math.floor(stepIdx / outSize);
      const curC = stepIdx % outSize;

      const cellIn = Math.min(30, Math.floor(215 / N));
      const startX = 24, startY = 44;
      ctx.fillStyle = '#334155';
      ctx.font = '600 12px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`输入矩阵 (${N}×${N}${padding ? ', 含Padding=0' : ''})`, startX, 26);

      const sampled = new Map();
      for (let ki = 0; ki < 3; ki++) {
        for (let kj = 0; kj < 3; kj++) {
          sampled.set(`${curR * stride + ki * dilation},${curC * stride + kj * dilation}`, ker[ki][kj]);
        }
      }

      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          const x = startX + c * cellIn, y = startY + r * cellIn;
          const cell = grid[r][c];
          const isHit = sampled.has(`${r},${c}`);

          ctx.fillStyle = cell.pad
            ? '#f1f5f9'
            : `rgba(79, 70, 229, ${0.04 + (cell.val / 10) * 0.18})`;
          ctx.fillRect(x, y, cellIn - 2, cellIn - 2);

          if (isHit) {
            ctx.strokeStyle = '#d97706';
            ctx.lineWidth = 2;
            ctx.strokeRect(x + 1, y + 1, cellIn - 4, cellIn - 4);
          } else {
            ctx.strokeStyle = '#e2e8f0';
            ctx.lineWidth = 1;
            ctx.strokeRect(x, y, cellIn - 2, cellIn - 2);
          }

          ctx.fillStyle = cell.pad ? '#94a3b8' : '#1e293b';
          ctx.font = '600 11px JetBrains Mono, monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(cell.val), x + (cellIn - 2) / 2, y + (cellIn - 2) / 2);
        }
      }

      // 中间 3x3 卷积核
      const midX = startX + N * cellIn + 18;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#b45309';
      ctx.font = '600 11px Inter, sans-serif';
      ctx.fillText('3×3 卷积核', midX, 66);
      const kCell = 24;
      for (let ki = 0; ki < 3; ki++) {
        for (let kj = 0; kj < 3; kj++) {
          const kx = midX + kj * kCell, ky = 78 + ki * kCell;
          ctx.fillStyle = '#fffbeb';
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 1;
          ctx.fillRect(kx, ky, kCell - 2, kCell - 2);
          ctx.strokeRect(kx, ky, kCell - 2, kCell - 2);
          ctx.fillStyle = '#92400e';
          ctx.font = '600 11px JetBrains Mono, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(String(ker[ki][kj]), kx + (kCell - 2) / 2, ky + (kCell - 2) / 2);
        }
      }
      ctx.fillStyle = '#64748b';
      ctx.font = '16px sans-serif';
      ctx.fillText('→', midX + 36, 174);

      // 右侧输出特征图
      const outX = midX + 88;
      const cellOut = Math.min(34, Math.floor(170 / outSize));
      ctx.textAlign = 'left';
      ctx.fillStyle = '#0d9488';
      ctx.font = '600 12px Inter, sans-serif';
      ctx.fillText(`输出特征图 (${outSize}×${outSize})`, outX, 26);

      for (let r = 0; r < outSize; r++) {
        for (let c = 0; c < outSize; c++) {
          const x = outX + c * cellOut, y = startY + r * cellOut;
          const val = out[r][c];
          const idx = r * outSize + c;
          const active = r === curR && c === curC;
          const filled = idx <= stepIdx;

          if (active) {
            ctx.fillStyle = '#0d9488';
            ctx.strokeStyle = '#0f766e';
            ctx.lineWidth = 2;
          } else if (filled) {
            const intensity = Math.min(0.28, Math.abs(val) / 55);
            ctx.fillStyle = val >= 0 ? `rgba(79,70,229,${0.06 + intensity})` : `rgba(225,29,72,${0.06 + intensity})`;
            ctx.strokeStyle = '#cbd5e1';
            ctx.lineWidth = 1;
          } else {
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = '#e2e8f0';
            ctx.lineWidth = 1;
          }
          ctx.fillRect(x, y, cellOut - 2, cellOut - 2);
          ctx.strokeRect(x, y, cellOut - 2, cellOut - 2);

          if (filled) {
            ctx.fillStyle = active ? '#ffffff' : '#1e293b';
            ctx.font = '600 11px JetBrains Mono, monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(val), x + (cellOut - 2) / 2, y + (cellOut - 2) / 2);
          }
        }
      }

      container.querySelector('#conv-size').textContent = `${outSize} × ${outSize}`;
      container.querySelector('#conv-rf').textContent = `${effK} × ${effK}`;
      container.querySelector('#conv-dot').textContent = String(out[curR][curC]);
    }

    const timer = setInterval(() => {
      if (playing) { stepIdx++; render(); }
    }, 850);

    const playBtn = container.querySelector('#conv-play');
    playBtn.addEventListener('click', () => {
      playing = !playing;
      playBtn.textContent = playing ? '⏸ 暂停滑动' : '▶ 自动滑动';
      playBtn.classList.toggle('active', playing);
    });
    container.querySelector('#conv-step').addEventListener('click', () => {
      playing = false;
      playBtn.textContent = '▶ 自动滑动';
      playBtn.classList.remove('active');
      stepIdx++;
      render();
    });

    container.querySelector('#conv-s').addEventListener('change', e => { stride = Number(e.target.value); stepIdx = 0; render(); });
    container.querySelector('#conv-p').addEventListener('change', e => { padding = Number(e.target.value); stepIdx = 0; render(); });
    container.querySelector('#conv-d').addEventListener('change', e => { dilation = Number(e.target.value); stepIdx = 0; render(); });
    container.querySelectorAll('[data-k]').forEach(btn => {
      btn.addEventListener('click', () => {
        container.querySelectorAll('[data-k]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        kernelKey = btn.dataset.k;
        render();
      });
    });

    render();
    return () => clearInterval(timer);
  }

  /* ============================================================
     DEMO 4: ViT 全局自注意力 vs CNN 局部感受野交互对比
  ============================================================ */
  function initViTDemo(container) {
    const W = 540, H = 285;
    container.innerHTML = `
      <div class="canvas-wrap">
        <canvas id="canvas-vit" style="cursor: pointer;"></canvas>
      </div>
      <div class="live-readout">
        <div class="readout-box"><span class="readout-label">CNN 第1层可见 Patch</span><span class="readout-val" id="vit-cnn-cnt">9 / 36</span></div>
        <div class="readout-box"><span class="readout-label">ViT 第1层可见 Patch</span><span class="readout-val" style="color:#0d9488;">36 / 36 (全局)</span></div>
        <div class="readout-box"><span class="readout-label">当前选中语义</span><span class="readout-val" id="vit-sem" style="font-size:13px;">目标物体 (猫)</span></div>
      </div>
      <div class="demo-controls">
        <div class="control-row">
          <label>ViT 注意力聚焦度 (1/τ)：<strong id="vit-temp-lbl">3.0</strong>
            <input type="range" id="vit-temp" min="0.5" max="6.0" step="0.5" value="3.0" />
          </label>
          <span style="font-size:12px;">点击左右任意方格切换查询 Patch</span>
        </div>
      </div>
    `;

    const canvas = container.querySelector('#canvas-vit');
    const ctx = setupCanvas(canvas, W, H);

    const scene = [
      [0, 1, 0, 0, 0, 0],
      [1, 1, 1, 0, 0, 0],
      [0, 1, 1, 1, 0, 1],
      [0, 1, 1, 1, 1, 1],
      [0, 1, 0, 1, 0, 0],
      [0, 0, 0, 0, 0, 0]
    ];
    let selR = 1, selC = 1;
    let sharpness = 3.0;

    const G = 6, cell = 34;
    const leftX = 28, rightX = 304, topY = 48;

    function computeViTWeights(sr, sc) {
      const selVal = scene[sr][sc];
      const logits = [];
      for (let r = 0; r < G; r++) {
        for (let c = 0; c < G; c++) {
          const sameSem = scene[r][c] === selVal ? 1.0 : 0.15;
          const dist = Math.hypot(r - sr, c - sc);
          logits.push((sameSem * 1.4 - dist * 0.06) * sharpness);
        }
      }
      const maxL = Math.max(...logits);
      const exps = logits.map(v => Math.exp(v - maxL));
      const sum = exps.reduce((a, b) => a + b, 0);
      return exps.map(v => v / sum);
    }

    function render() {
      ctx.clearRect(0, 0, W, H);
      ctx.font = '600 12.5px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#0369a1';
      ctx.fillText('CNN 第 1 层（仅 3×3 局部邻域）', leftX, 28);
      ctx.fillStyle = '#4f46e5';
      ctx.fillText('ViT 第 1 层（全局 Self-Attention）', rightX, 28);

      let cnnVisible = 0;
      for (let r = 0; r < G; r++) {
        for (let c = 0; c < G; c++) {
          const x = leftX + c * cell, y = topY + r * cell;
          const inLocal = Math.abs(r - selR) <= 1 && Math.abs(c - selC) <= 1;
          if (inLocal) cnnVisible++;
          const isCat = scene[r][c] === 1;

          ctx.fillStyle = isCat ? '#fef3c7' : '#f1f5f9';
          ctx.fillRect(x, y, cell - 2, cell - 2);

          if (inLocal) {
            ctx.fillStyle = 'rgba(2, 132, 199, 0.18)';
            ctx.fillRect(x, y, cell - 2, cell - 2);
            ctx.strokeStyle = (r === selR && c === selC) ? '#111827' : '#0284c7';
            ctx.lineWidth = (r === selR && c === selC) ? 2.4 : 1.5;
          } else {
            ctx.strokeStyle = '#e2e8f0';
            ctx.lineWidth = 1;
          }
          ctx.strokeRect(x, y, cell - 2, cell - 2);

          if (isCat) {
            ctx.fillStyle = '#92400e';
            ctx.font = '600 10.5px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('猫', x + (cell - 2) / 2, y + (cell - 2) / 2 + 4);
          }
        }
      }

      const weights = computeViTWeights(selR, selC);
      const maxW = Math.max(...weights);
      for (let r = 0; r < G; r++) {
        for (let c = 0; c < G; c++) {
          const x = rightX + c * cell, y = topY + r * cell;
          const w = weights[r * G + c];
          const norm = w / maxW;
          const isCat = scene[r][c] === 1;

          ctx.fillStyle = isCat ? '#fef3c7' : '#f1f5f9';
          ctx.fillRect(x, y, cell - 2, cell - 2);

          ctx.fillStyle = `rgba(79, 70, 229, ${0.04 + norm * 0.48})`;
          ctx.fillRect(x, y, cell - 2, cell - 2);

          ctx.strokeStyle = (r === selR && c === selC) ? '#111827' : `rgba(79, 70, 229, ${0.18 + norm * 0.5})`;
          ctx.lineWidth = (r === selR && c === selC) ? 2.4 : 1;
          ctx.strokeRect(x, y, cell - 2, cell - 2);

          if (isCat) {
            ctx.fillStyle = norm > 0.65 ? '#ffffff' : '#92400e';
            ctx.font = '600 10.5px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('猫', x + (cell - 2) / 2, y + (cell - 2) / 2 + 4);
          }
        }
      }

      const qx = rightX + selC * cell + cell / 2;
      const qy = topY + selR * cell + cell / 2;
      for (let r = 0; r < G; r++) {
        for (let c = 0; c < G; c++) {
          if (r === selR && c === selC) continue;
          const norm = weights[r * G + c] / maxW;
          if (norm > 0.35) {
            const tx = rightX + c * cell + cell / 2;
            const ty = topY + r * cell + cell / 2;
            ctx.save();
            ctx.strokeStyle = `rgba(13, 148, 136, ${norm * 0.85})`;
            ctx.lineWidth = 0.9 + norm * 1.8;
            ctx.beginPath();
            ctx.moveTo(qx, qy);
            ctx.quadraticCurveTo((qx + tx) / 2, (qy + ty) / 2 - 14, tx, ty);
            ctx.stroke();
            ctx.restore();
          }
        }
      }

      ctx.textAlign = 'left';
      ctx.fillStyle = '#64748b';
      ctx.font = '11px Inter, sans-serif';
      ctx.fillText('注：黄色“猫”字格子构成目标，点击任意格子查看跨越整图的语义关联', leftX, H - 14);

      container.querySelector('#vit-cnn-cnt').textContent = `${cnnVisible} / 36`;
      container.querySelector('#vit-sem').textContent = scene[selR][selC] === 1 ? '目标物体 (猫)' : '背景草地';
    }

    canvas.addEventListener('click', e => {
      const p = getCanvasPoint(canvas, e, W, H);
      const tryGrid = baseX => {
        const c = Math.floor((p.x - baseX) / cell);
        const r = Math.floor((p.y - topY) / cell);
        if (r >= 0 && r < G && c >= 0 && c < G) { selR = r; selC = c; render(); return true; }
        return false;
      };
      if (!tryGrid(leftX)) tryGrid(rightX);
    });

    const tempSlider = container.querySelector('#vit-temp');
    tempSlider.addEventListener('input', () => {
      sharpness = Number(tempSlider.value);
      container.querySelector('#vit-temp-lbl').textContent = sharpness.toFixed(1);
      render();
    });

    render();
  }

  window.CVLab.DEMOS = {
    iou: initIoUDemo,
    nms: initNMSDemo,
    conv2d: initConvDemo,
    vit: initViTDemo
  };
})();
