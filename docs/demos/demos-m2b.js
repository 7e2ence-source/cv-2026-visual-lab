(function () {
  window.CVLab = window.CVLab || {};
  window.CVLab.DEMOS = window.CVLab.DEMOS || {};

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
     DEMO 9: 模型量化（INT8 / INT4、离群值与截断阈值 Clip）
  ============================================================ */
  function initQuantDemo(container) {
    const W = 540, H = 275;
    container.innerHTML = `
      <div class="canvas-wrap">
        <canvas id="canvas-quant"></canvas>
      </div>
      <div class="live-readout">
        <div class="readout-box"><span class="readout-label">量化步长 Scale</span><span class="readout-val" id="q-scale">0.00</span></div>
        <div class="readout-box"><span class="readout-label">均方误差 MSE</span><span class="readout-val" id="q-mse">0.000</span></div>
        <div class="readout-box"><span class="readout-label">显存压缩倍率</span><span class="readout-val" id="q-comp" style="color:#0d9488;">4× (INT8)</span></div>
      </div>
      <div class="demo-controls">
        <div class="control-row">
          <label>截断阈值 Clip：<strong id="q-clip-lbl">3.0</strong>
            <input type="range" id="q-clip" min="1.5" max="10.0" step="0.5" value="3.0" />
          </label>
          <div class="btn-group">
            <button class="mini-btn active" data-bits="8">INT8 (255格)</button>
            <button class="mini-btn" data-bits="4">INT4 (15格)</button>
          </div>
        </div>
        <div class="control-row">
          <button class="mini-btn" id="q-outlier">注入离群值 Outlier (= 9.5)</button>
          <span style="font-size:12px;">观察：不截断离群值时，INT4 几乎把所有正常权重都压成了 0！</span>
        </div>
      </div>
    `;

    const canvas = container.querySelector('#canvas-quant');
    const ctx = setupCanvas(canvas, W, H);

    // 模拟正常钟形权重分布（-2.5 ~ +2.5）
    const baseWeights = [];
    for (let i = 0; i < 60; i++) {
      const u = (i / 59) * 2 - 1;
      const w = Math.sin(u * Math.PI * 0.5) * 2.2 * Math.exp(-u * u * 0.6);
      baseWeights.push(w);
    }

    let bits = 8;
    let clip = 3.0;
    let hasOutlier = false;

    function render() {
      ctx.clearRect(0, 0, W, H);
      const weights = hasOutlier ? [...baseWeights, 9.5] : baseWeights;
      const qMax = (1 << (bits - 1)) - 1; // 127 or 7
      const effMax = Math.max(clip, hasOutlier && clip >= 9.5 ? 9.5 : clip);
      const scale = effMax / qMax;

      let mseSum = 0;
      const quantVals = weights.map(w => {
        const clamped = Math.max(-effMax, Math.min(effMax, w));
        const q = Math.round(clamped / scale);
        const deq = q * scale;
        mseSum += (w - deq) ** 2;
        return deq;
      });
      const mse = mseSum / weights.length;

      // 坐标轴范围 -10 ~ +10
      const padL = 32, padR = 24, axisY = 215, topY = 42;
      const mapX = v => padL + ((v + 10) / 20) * (W - padL - padR);

      ctx.fillStyle = '#334155';
      ctx.font = '600 12px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`对称量化刻度网格（${bits}-bit，共 ${qMax * 2 + 1} 个离散档位）`, padL, 24);

      // 绘制量化刻度竖线（INT4 画全，INT8 抽样画）
      const stepDraw = bits === 4 ? 1 : 8;
      for (let q = -qMax; q <= qMax; q += stepDraw) {
        const x = mapX(q * scale);
        ctx.strokeStyle = bits === 4 ? 'rgba(79,70,229,0.22)' : 'rgba(79,70,229,0.12)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x, topY); ctx.lineTo(x, axisY); ctx.stroke();
      }

      // 截断边界线 ±Clip
      [-effMax, effMax].forEach(c => {
        const x = mapX(c);
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(x, topY); ctx.lineTo(x, axisY); ctx.stroke();
        ctx.restore();
      });

      // 绘制原始权重分布（蓝灰柱）与反量化后分布（青色圆点）
      const bins = 28;
      const counts = new Array(bins).fill(0);
      weights.forEach(w => {
        const idx = Math.max(0, Math.min(bins - 1, Math.floor(((w + 10) / 20) * bins)));
        counts[idx]++;
      });
      const maxC = Math.max(...counts, 1);
      const binW = (W - padL - padR) / bins;

      counts.forEach((cnt, idx) => {
        if (!cnt) return;
        const h = (cnt / maxC) * 135;
        const x = padL + idx * binW;
        const isOut = idx >= bins - 2 && hasOutlier;
        ctx.fillStyle = isOut ? 'rgba(225, 29, 72, 0.72)' : 'rgba(79, 70, 229, 0.28)';
        ctx.fillRect(x + 1, axisY - h, binW - 2, h);
      });

      // 标出离散量化落点
      const uniqueDeq = [...new Set(quantVals.map(v => v.toFixed(2)))].map(Number);
      uniqueDeq.forEach(v => {
        const x = mapX(v);
        ctx.beginPath(); ctx.arc(x, axisY, 3.8, 0, Math.PI * 2);
        ctx.fillStyle = '#0d9488'; ctx.fill();
      });

      // 底部轴线与刻度
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(padL, axisY); ctx.lineTo(W - padR, axisY); ctx.stroke();
      ctx.fillStyle = '#64748b';
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      [-10, -5, 0, 5, 10].forEach(v => ctx.fillText(String(v), mapX(v), axisY + 18));

      ctx.textAlign = 'left';
      ctx.fillStyle = hasOutlier && clip >= 9 ? '#be123c' : '#4b5563';
      ctx.font = '11.5px Inter, sans-serif';
      ctx.fillText(
        hasOutlier && clip >= 9
          ? '⚠ 离群值 9.5 拉大了整个量程，导致中间正常权重挤在极少刻度里，精度暴跌！'
          : '提示：绿色圆点是量化后的离散落点；开启离群值并拉大 Clip 到 9.5 看灾难效果。',
        padL, 260
      );

      container.querySelector('#q-scale').textContent = scale.toFixed(4);
      const mseEl = container.querySelector('#q-mse');
      mseEl.textContent = mse.toFixed(4);
      mseEl.style.color = mse > 0.35 ? '#e11d48' : '#0d9488';
      container.querySelector('#q-comp').textContent = bits === 8 ? '4× (INT8)' : '8× (INT4)';
    }

    const clipSlider = container.querySelector('#q-clip');
    clipSlider.addEventListener('input', () => {
      clip = Number(clipSlider.value);
      container.querySelector('#q-clip-lbl').textContent = clip.toFixed(1);
      render();
    });

    container.querySelectorAll('[data-bits]').forEach(btn => {
      btn.addEventListener('click', () => {
        container.querySelectorAll('[data-bits]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        bits = Number(btn.dataset.bits);
        render();
      });
    });

    const outBtn = container.querySelector('#q-outlier');
    outBtn.addEventListener('click', () => {
      hasOutlier = !hasOutlier;
      outBtn.classList.toggle('active', hasOutlier);
      if (hasOutlier) {
        clip = 9.5;
        clipSlider.value = 9.5;
        container.querySelector('#q-clip-lbl').textContent = '9.5';
        outBtn.textContent = '移除离群值 Outlier';
      } else {
        clip = 3.0;
        clipSlider.value = 3.0;
        container.querySelector('#q-clip-lbl').textContent = '3.0';
        outBtn.textContent = '注入离群值 Outlier (= 9.5)';
      }
      render();
    });

    render();
  }

  /* ============================================================
     DEMO 10: 混合精度 FP32 vs FP16 vs BF16 位宽与溢出实验
  ============================================================ */
  function initBF16Demo(container) {
    const W = 540, H = 275;
    container.innerHTML = `
      <div class="canvas-wrap">
        <canvas id="canvas-bf16"></canvas>
      </div>
      <div class="live-readout">
        <div class="readout-box"><span class="readout-label">测试数值</span><span class="readout-val" id="bf-val">1.0e+0</span></div>
        <div class="readout-box"><span class="readout-label">FP16 状态</span><span class="readout-val" id="bf-fp16" style="font-size:13px;">正常</span></div>
        <div class="readout-box"><span class="readout-label">BF16 状态</span><span class="readout-val" id="bf-bf16" style="font-size:13px;">正常</span></div>
      </div>
      <div class="demo-controls">
        <div class="control-row">
          <label>拖动数值数量级 (10^x)：<strong id="bf-exp-lbl">10^0</strong>
            <input type="range" id="bf-exp" min="-8" max="6" step="0.5" value="0" />
          </label>
          <div class="btn-group">
            <button class="mini-btn" data-jump="5.5">超大激活 (上溢测试)</button>
            <button class="mini-btn" data-jump="-6.5">极小梯度 (下溢测试)</button>
          </div>
        </div>
      </div>
    `;

    const canvas = container.querySelector('#canvas-bf16');
    const ctx = setupCanvas(canvas, W, H);
    let exp = 0;

    const formats = [
      { name: 'FP32 (32位基准)', sign: 1, e: 8, m: 23, range: '1e-38 ~ 3.4e+38' },
      { name: 'FP16 (传统半精度)', sign: 1, e: 5, m: 10, range: '6.1e-5 ~ 65,504' },
      { name: 'BF16 (2026 大模型首选)', sign: 1, e: 8, m: 7, range: '1e-38 ~ 3.4e+38' }
    ];

    function render() {
      ctx.clearRect(0, 0, W, H);
      const val = Math.pow(10, exp);
      const fp16Overflow = val > 65504;
      const fp16Underflow = val < 6.1e-5;

      ctx.textAlign = 'left';
      ctx.fillStyle = '#334155';
      ctx.font = '600 12px Inter, sans-serif';
      ctx.fillText('位宽结构对比：符号位(灰) · 指数位决定范围(紫) · 尾数位决定小数精度(青)', 20, 24);

      formats.forEach((f, idx) => {
        const y = 46 + idx * 66;
        ctx.fillStyle = '#111827';
        ctx.font = '600 12px Inter, sans-serif';
        ctx.fillText(f.name, 20, y + 12);
        ctx.fillStyle = '#6b7280';
        ctx.font = '11px JetBrains Mono, monospace';
        ctx.textAlign = 'right';
        ctx.fillText(`范围: ${f.range}`, W - 20, y + 12);
        ctx.textAlign = 'left';

        const bitW = 14.8, barY = y + 20, barH = 22;
        let x = 20;
        const drawBits = (count, col, lbl) => {
          const w = count * bitW;
          ctx.fillStyle = col;
          ctx.fillRect(x, barY, w - 2, barH);
          ctx.fillStyle = '#ffffff';
          ctx.font = '600 10.5px JetBrains Mono, monospace';
          ctx.textAlign = 'center';
          if (w > 22) ctx.fillText(lbl, x + (w - 2) / 2, barY + 15);
          x += w;
        };

        drawBits(f.sign, '#64748b', 'S');
        drawBits(f.e, '#4f46e5', `指数 ${f.e}b`);
        drawBits(f.m, '#0d9488', `尾数 ${f.m}b`);
        ctx.textAlign = 'left';
      });

      // 底部结论提示
      ctx.fillStyle = (fp16Overflow || fp16Underflow) ? '#be123c' : '#0f766e';
      ctx.font = '600 11.5px Inter, sans-serif';
      const msg = fp16Overflow
        ? '💥 FP16 发生上溢 (变成 Inf/NaN，训练直接崩掉)！BF16 拥有和 FP32 一样的 8 位指数，稳如泰山！'
        : fp16Underflow
          ? '⚠ FP16 发生下溢 (极小梯度直接被截断为 0，参数学不动)！BF16 依然能精确表示！'
          : '✓ 当前数值在安全区间内。试着点击“上溢测试”或“下溢测试”看 FP16 崩溃瞬间！';
      ctx.fillText(msg, 20, 258);

      container.querySelector('#bf-val').textContent = val.toExponential(1);
      container.querySelector('#bf-exp-lbl').textContent = `10^${exp}`;
      const f16El = container.querySelector('#bf-fp16');
      if (fp16Overflow) { f16El.textContent = '💥 上溢 (Inf/NaN)'; f16El.style.color = '#e11d48'; }
      else if (fp16Underflow) { f16El.textContent = '⚠ 下溢 (归零)'; f16El.style.color = '#d97706'; }
      else { f16El.textContent = '✓ 正常表示'; f16El.style.color = '#0d9488'; }

      const b16El = container.querySelector('#bf-bf16');
      b16El.textContent = '✓ 稳健表示';
      b16El.style.color = '#0d9488';
    }

    const slider = container.querySelector('#bf-exp');
    slider.addEventListener('input', () => { exp = Number(slider.value); render(); });
    container.querySelectorAll('[data-jump]').forEach(btn => {
      btn.addEventListener('click', () => {
        exp = Number(btn.dataset.jump);
        slider.value = exp;
        render();
      });
    });

    render();
  }

  /* ============================================================
     DEMO 11: 双线性插值 / RoI Align 可拖动浮点采样点演示
  ============================================================ */
  function initBilinearDemo(container) {
    const W = 540, H = 285;
    container.innerHTML = `
      <div class="canvas-wrap">
        <canvas id="canvas-bi" style="cursor: grab;"></canvas>
      </div>
      <div class="live-readout">
        <div class="readout-box"><span class="readout-label">浮点坐标 (x, y)</span><span class="readout-val" id="bi-xy">(0.35, 0.40)</span></div>
        <div class="readout-box"><span class="readout-label">双线性插值 (RoI Align)</span><span class="readout-val" id="bi-val" style="color:#0d9488;">0.0</span></div>
        <div class="readout-box"><span class="readout-label">最近邻取整 (RoI Pooling)</span><span class="readout-val" id="bi-nn" style="color:#e11d48;">0.0</span></div>
      </div>
      <div class="demo-controls">
        <div class="control-row" style="font-size:12px;">
          <span>直接拖动方框里的黑色采样点 P：<strong>对角矩形面积 = 该角像素的权重</strong>（离哪个角越近，它对角的矩形就越大！）。</span>
        </div>
      </div>
    `;

    const canvas = container.querySelector('#canvas-bi');
    const ctx = setupCanvas(canvas, W, H);

    // 四个整数像素角点的值
    const q11 = 20, q21 = 100, q12 = 60, q22 = 220;
    const bx = 56, by = 46, size = 190;
    let ux = 0.35, uy = 0.40;
    let dragging = false;

    function render() {
      ctx.clearRect(0, 0, W, H);
      const px = bx + ux * size;
      const py = by + uy * size;

      // 4 个权重：注意是“对角面积”！
      const w11 = (1 - ux) * (1 - uy);
      const w21 = ux * (1 - uy);
      const w12 = (1 - ux) * uy;
      const w22 = ux * uy;
      const bilinear = w11 * q11 + w21 * q21 + w12 * q12 + w22 * q22;
      const nn = (ux < 0.5 ? (uy < 0.5 ? q11 : q12) : (uy < 0.5 ? q21 : q22));

      // 填充 4 块子矩形
      ctx.fillStyle = 'rgba(79, 70, 229, 0.10)'; ctx.fillRect(bx, by, px - bx, py - by);
      ctx.fillStyle = 'rgba(13, 148, 136, 0.12)'; ctx.fillRect(px, by, bx + size - px, py - by);
      ctx.fillStyle = 'rgba(217, 119, 6, 0.12)'; ctx.fillRect(bx, py, px - bx, by + size - py);
      ctx.fillStyle = 'rgba(225, 29, 72, 0.12)'; ctx.fillRect(px, py, bx + size - px, by + size - py);

      ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.5;
      ctx.strokeRect(bx, by, size, size);

      // 十字虚线
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = '#475569';
      ctx.beginPath(); ctx.moveTo(px, by); ctx.lineTo(px, by + size); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(bx, py); ctx.lineTo(bx + size, py); ctx.stroke();
      ctx.restore();

      // 四个角点圆与像素值
      const corners = [
        [bx, by, `Q11=${q11}`, -10, -10],
        [bx + size, by, `Q21=${q21}`, 10, -10],
        [bx, by + size, `Q12=${q12}`, -10, 18],
        [bx + size, by + size, `Q22=${q22}`, 10, 18]
      ];
      corners.forEach(([cx, cy, lbl, dx, dy]) => {
        ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2);
        ctx.fillStyle = '#4f46e5'; ctx.fill();
        ctx.fillStyle = '#1e293b'; ctx.font = '600 11px JetBrains Mono, monospace';
        ctx.textAlign = dx < 0 ? 'left' : 'right';
        ctx.fillText(lbl, cx + (dx < 0 ? -4 : 4), cy + dy);
      });

      // 可拖动采样点 P
      ctx.beginPath(); ctx.arc(px, py, 8, 0, Math.PI * 2);
      ctx.fillStyle = '#111827'; ctx.fill();
      ctx.beginPath(); ctx.arc(px, py, 3, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff'; ctx.fill();

      // 右侧实时权重拆解条
      const rx = 286;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#111827';
      ctx.font = '600 12.5px Inter, sans-serif';
      ctx.fillText('4 个相邻像素权重实时拆解', rx, 56);

      const rows = [
        ['w11 (左上 Q11)', w11, q11, '#e11d48'],
        ['w21 (右上 Q21)', w21, q21, '#d97706'],
        ['w12 (左下 Q12)', w12, q12, '#0d9488'],
        ['w22 (右下 Q22)', w22, q22, '#4f46e5']
      ];
      rows.forEach(([lbl, w, val, col], idx) => {
        const ry = 84 + idx * 42;
        ctx.fillStyle = '#4b5563'; ctx.font = '11.5px Inter, sans-serif';
        ctx.fillText(`${lbl}  × ${val}`, rx, ry);
        ctx.textAlign = 'right';
        ctx.fillStyle = col; ctx.font = '600 11.5px JetBrains Mono, monospace';
        ctx.fillText((w * 100).toFixed(1) + '%', W - 22, ry);
        ctx.textAlign = 'left';

        ctx.fillStyle = '#e5e7eb'; ctx.fillRect(rx, ry + 7, W - 22 - rx, 10);
        ctx.fillStyle = col; ctx.fillRect(rx, ry + 7, w * (W - 22 - rx), 10);
      });

      ctx.fillStyle = '#64748b'; ctx.font = '11px Inter, sans-serif';
      ctx.fillText(`加权和 = ${bilinear.toFixed(1)}（平滑连续，无量化错位）`, rx, 256);

      container.querySelector('#bi-xy').textContent = `(${ux.toFixed(2)}, ${uy.toFixed(2)})`;
      container.querySelector('#bi-val').textContent = bilinear.toFixed(1);
      container.querySelector('#bi-nn').textContent = `${nn.toFixed(1)} (误差 ${Math.abs(nn - bilinear).toFixed(1)})`;
    }

    function updatePos(e) {
      const p = getCanvasPoint(canvas, e, W, H);
      ux = Math.max(0.02, Math.min(0.98, (p.x - bx) / size));
      uy = Math.max(0.02, Math.min(0.98, (p.y - by) / size));
      render();
    }

    canvas.addEventListener('mousedown', e => { dragging = true; canvas.style.cursor = 'grabbing'; updatePos(e); });
    window.addEventListener('mousemove', e => { if (dragging) { e.preventDefault(); updatePos(e); } });
    window.addEventListener('mouseup', () => { dragging = false; canvas.style.cursor = 'grab'; });
    canvas.addEventListener('touchstart', e => { dragging = true; updatePos(e); }, { passive: false });
    window.addEventListener('touchmove', e => { if (dragging) { e.preventDefault(); updatePos(e); } }, { passive: false });
    window.addEventListener('touchend', () => { dragging = false; });

    render();
  }

  /* ============================================================
     DEMO 12: 端云协同视觉系统设计（YOLO + VLM 路由与 ROI 算账）
  ============================================================ */
  function initSysDesignDemo(container) {
    const W = 540, H = 265;
    container.innerHTML = `
      <div class="canvas-wrap">
        <canvas id="canvas-sys"></canvas>
      </div>
      <div class="live-readout">
        <div class="readout-box"><span class="readout-label">平均端到端延迟</span><span class="readout-val" id="sys-lat">0 ms</span></div>
        <div class="readout-box"><span class="readout-label">未知缺陷拦截率</span><span class="readout-val" id="sys-acc" style="color:#0d9488;">0%</span></div>
        <div class="readout-box"><span class="readout-label">日均 10 万帧云成本</span><span class="readout-val" id="sys-cost">¥0</span></div>
      </div>
      <div class="demo-controls">
        <div class="control-row">
          <label>端侧置信度路由阈值（低于此值送云端 VLM）：<strong id="sys-th-lbl">0.75</strong>
            <input type="range" id="sys-th" min="0.30" max="0.98" step="0.02" value="0.75" />
          </label>
        </div>
      </div>
    `;

    const canvas = container.querySelector('#canvas-sys');
    const ctx = setupCanvas(canvas, W, H);
    let thresh = 0.75;

    // 模拟 100 帧产线图片：85 帧常规样本（高置信），15 帧疑难/OOD 未知缺陷（中低置信）
    const frames = [];
    for (let i = 0; i < 100; i++) {
      const isHard = i % 7 === 0;
      const conf = isHard ? 0.35 + ((i * 19) % 45) / 100 : 0.72 + ((i * 13) % 27) / 100;
      frames.push({ conf: Math.min(0.99, conf), isHard });
    }

    function render() {
      ctx.clearRect(0, 0, W, H);
      let cloudCnt = 0, hardTotal = 0, hardCaught = 0;
      frames.forEach(f => {
        const goCloud = f.conf < thresh;
        if (goCloud) cloudCnt++;
        if (f.isHard) {
          hardTotal++;
          if (goCloud || f.conf > 0.78) hardCaught++;
        }
      });

      const edgeRatio = (100 - cloudCnt) / 100;
      const cloudRatio = cloudCnt / 100;
      const avgLat = edgeRatio * 4 + cloudRatio * 450; // 端侧 YOLO 4ms, 云端 VLM 450ms
      const catchRate = (hardCaught / hardTotal) * 100;
      const dailyCost = Math.round(100000 * cloudRatio * 0.012); // 假设每帧云端 VLM ¥0.012

      // 架构分流图
      const drawNode = (x, y, w, h, title, sub, col, bg) => {
        ctx.fillStyle = bg; ctx.strokeStyle = col; ctx.lineWidth = 1.6;
        ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h);
        ctx.fillStyle = '#111827'; ctx.font = '600 12px Inter, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(title, x + w / 2, y + 22);
        ctx.fillStyle = col; ctx.font = '600 11px JetBrains Mono, monospace';
        ctx.fillText(sub, x + w / 2, y + 40);
      };

      drawNode(20, 96, 118, 56, '产线实时视频流', '100,000 帧/天', '#475569', '#f8fafc');
      drawNode(176, 96, 128, 56, '端侧轻量 YOLO', 'INT8 · 4ms · ¥0', '#4f46e5', '#eef2ff');
      drawNode(358, 36, 158, 56, '直接放行/报警', `${100 - cloudCnt}% 常规帧本地闭环`, '#0d9488', '#f0fdfa');
      drawNode(358, 156, 158, 56, '云端 VLM 复核', `${cloudCnt}% 疑难/OOD 帧`, '#d97706', '#fffbeb');

      // 连接箭头与流量粗细
      const arrow = (x1, y1, x2, y2, lw, col, lbl) => {
        ctx.strokeStyle = col; ctx.lineWidth = lw;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        if (lbl) {
          ctx.fillStyle = col; ctx.font = '600 10.5px JetBrains Mono, monospace'; ctx.textAlign = 'center';
          ctx.fillText(lbl, (x1 + x2) / 2, (y1 + y2) / 2 - 6);
        }
      };

      arrow(138, 124, 176, 124, 2.5, '#64748b');
      arrow(304, 112, 358, 64, 1.5 + edgeRatio * 4, '#0d9488', `≥${thresh.toFixed(2)}`);
      arrow(304, 136, 358, 184, 1.5 + cloudRatio * 4, '#d97706', `<${thresh.toFixed(2)}`);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#4b5563';
      ctx.font = '11.5px Inter, sans-serif';
      ctx.fillText(
        cloudCnt > 50
          ? '⚠ 阈值设太高！超过一半帧涌向云端 VLM，延迟飙升且每日 API 费用暴涨！'
          : cloudCnt < 10
            ? '⚠ 阈值设太低！几乎全靠本地小模型硬扛，未知 OOD 缺陷容易漏检！'
            : '✓ 黄金平衡区：80% 左右常规帧端侧 4ms 免费解决，仅疑难帧走云端 VLM + 数据回流微调！',
        20, 244
      );

      container.querySelector('#sys-lat').textContent = `${avgLat.toFixed(0)} ms`;
      container.querySelector('#sys-acc').textContent = `${catchRate.toFixed(0)}%`;
      const costEl = container.querySelector('#sys-cost');
      costEl.textContent = `¥${dailyCost.toLocaleString()}/天`;
      costEl.style.color = dailyCost > 450 ? '#e11d48' : '#0d9488';
    }

    const slider = container.querySelector('#sys-th');
    slider.addEventListener('input', () => {
      thresh = Number(slider.value);
      container.querySelector('#sys-th-lbl').textContent = thresh.toFixed(2);
      render();
    });

    render();
  }

  Object.assign(window.CVLab.DEMOS, {
    quantization: initQuantDemo,
    bf16: initBF16Demo,
    bilinear: initBilinearDemo,
    sysdesign: initSysDesignDemo
  });
})();
