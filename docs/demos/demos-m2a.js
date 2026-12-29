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

  /* ============================================================
     DEMO 5: CLIP 对比学习 & InfoNCE 相似度矩阵
  ============================================================ */
  function initCLIPDemo(container) {
    const W = 540, H = 295;
    container.innerHTML = `
      <div class="canvas-wrap">
        <canvas id="canvas-clip"></canvas>
      </div>
      <div class="live-readout">
        <div class="readout-box"><span class="readout-label">正样本平均概率</span><span class="readout-val" id="clip-pos">0.00</span></div>
        <div class="readout-box"><span class="readout-label">InfoNCE Loss</span><span class="readout-val" id="clip-loss">0.00</span></div>
        <div class="readout-box"><span class="readout-label">伪负样本冲突</span><span class="readout-val" id="clip-fn" style="font-size:13px;">关闭</span></div>
      </div>
      <div class="demo-controls">
        <div class="control-row">
          <label>温度系数 τ：<strong id="clip-tau-lbl">0.15</strong>
            <input type="range" id="clip-tau" min="0.05" max="0.80" step="0.05" value="0.15" />
          </label>
          <button class="mini-btn" id="clip-fn-btn">开启：同 Batch 混入相似图（伪负样本）</button>
        </div>
      </div>
    `;

    const canvas = container.querySelector('#canvas-clip');
    const ctx = setupCanvas(canvas, W, H);

    const imgLabels = ['图1: 橘猫', '图2: 柯基', '图3: 跑车', '图4: 橘猫(侧面)'];
    const txtLabelsNormal = ['文1: 橘猫', '文2: 柯基', '文3: 跑车', '文4: 帆船'];
    const txtLabelsFN = ['文1: 橘猫', '文2: 柯基', '文3: 跑车', '文4: 侧脸橘猫'];

    // 基础余弦相似度矩阵
    const baseSimNormal = [
      [0.86, 0.24, 0.10, 0.12],
      [0.25, 0.88, 0.14, 0.15],
      [0.11, 0.13, 0.90, 0.22],
      [0.14, 0.16, 0.21, 0.85]
    ];
    const baseSimFN = [
      [0.86, 0.24, 0.10, 0.78], // 图1(橘猫) 与 文4(侧脸橘猫) 高度相似，却被当成负样本！
      [0.25, 0.88, 0.14, 0.22],
      [0.11, 0.13, 0.90, 0.12],
      [0.79, 0.23, 0.11, 0.85]  // 图4(侧脸橘猫) 与 文1(橘猫) 也被强行推远！
    ];

    let tau = 0.15;
    let hasFN = false;

    function softmaxRow(row, t) {
      const scaled = row.map(v => v / t);
      const maxV = Math.max(...scaled);
      const exps = scaled.map(v => Math.exp(v - maxV));
      const sum = exps.reduce((a, b) => a + b, 0);
      return exps.map(v => v / sum);
    }

    function render() {
      ctx.clearRect(0, 0, W, H);
      const sim = hasFN ? baseSimFN : baseSimNormal;
      const tLabels = hasFN ? txtLabelsFN : txtLabelsNormal;
      const iLabels = hasFN ? imgLabels : ['图1: 橘猫', '图2: 柯基', '图3: 跑车', '图4: 帆船'];

      const probs = sim.map(row => softmaxRow(row, tau));
      let posSum = 0, lossSum = 0;
      for (let i = 0; i < 4; i++) {
        posSum += probs[i][i];
        lossSum += -Math.log(Math.max(1e-7, probs[i][i]));
      }
      const avgPos = posSum / 4;
      const avgLoss = lossSum / 4;

      // 绘制 4x4 矩阵
      const startX = 112, startY = 58, cell = 52;
      ctx.font = '600 11.5px Inter, sans-serif';
      ctx.fillStyle = '#4f46e5';
      ctx.textAlign = 'center';
      ctx.fillText('Text Encoder 文本特征 →', startX + 2 * cell, 22);

      for (let j = 0; j < 4; j++) {
        ctx.fillStyle = '#334155';
        ctx.font = '500 10.5px Inter, sans-serif';
        ctx.fillText(tLabels[j], startX + j * cell + cell / 2, 44);
      }

      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = '#334155';
        ctx.textAlign = 'right';
        ctx.font = '500 11px Inter, sans-serif';
        ctx.fillText(iLabels[i], startX - 10, startY + i * cell + cell / 2 + 4);

        for (let j = 0; j < 4; j++) {
          const x = startX + j * cell, y = startY + i * cell;
          const p = probs[i][j];
          const isDiag = i === j;
          const isConflict = hasFN && ((i === 0 && j === 3) || (i === 3 && j === 0));

          if (isDiag) {
            ctx.fillStyle = `rgba(13, 148, 136, ${0.12 + p * 0.72})`;
          } else if (isConflict) {
            ctx.fillStyle = `rgba(225, 29, 72, ${0.14 + p * 0.65})`;
          } else {
            ctx.fillStyle = `rgba(79, 70, 229, ${0.04 + p * 0.45})`;
          }
          ctx.fillRect(x, y, cell - 4, cell - 4);
          ctx.strokeStyle = isConflict ? '#e11d48' : isDiag ? '#0d9488' : '#e2e8f0';
          ctx.lineWidth = (isDiag || isConflict) ? 1.8 : 1;
          ctx.strokeRect(x, y, cell - 4, cell - 4);

          ctx.textAlign = 'center';
          ctx.fillStyle = p > 0.55 ? '#ffffff' : '#1e293b';
          ctx.font = '600 12px JetBrains Mono, monospace';
          ctx.fillText((p * 100).toFixed(0) + '%', x + (cell - 4) / 2, y + (cell - 4) / 2 + 4);
        }
      }

      // 右侧图例与解释框
      const rx = 342;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#111827';
      ctx.font = '600 12px Inter, sans-serif';
      ctx.fillText('实时观察要点', rx, 72);

      const tips = hasFN
        ? [
            '• 红框处为“伪负样本”！',
            '• 图1与图4都是橘猫，相似度',
            '  高达 0.78，但 Loss 强行把',
            '  它们当成负样本推远。',
            '• 结果：正样本概率暴跌，',
            '  Loss 升高，语义空间撕裂。'
          ]
        : [
            '• 绿框对角线为匹配图文对。',
            '• 调小 τ (如 0.05)：概率向',
            '  对角线锐化，更关注难负样本。',
            '• 调大 τ (如 0.80)：分布变平',
            '  缓，区分度大幅下降。',
            '• 可点击下方模拟伪负样本！'
          ];
      ctx.fillStyle = hasFN ? '#be123c' : '#4b5563';
      ctx.font = '11.5px Inter, sans-serif';
      tips.forEach((line, idx) => ctx.fillText(line, rx, 98 + idx * 22));

      container.querySelector('#clip-pos').textContent = (avgPos * 100).toFixed(1) + '%';
      container.querySelector('#clip-pos').style.color = avgPos > 0.7 ? '#0d9488' : '#e11d48';
      container.querySelector('#clip-loss').textContent = avgLoss.toFixed(3);
      const fnEl = container.querySelector('#clip-fn');
      fnEl.textContent = hasFN ? '⚠ 存在冲突' : '正常去重';
      fnEl.style.color = hasFN ? '#e11d48' : '#0d9488';
    }

    const tauSlider = container.querySelector('#clip-tau');
    tauSlider.addEventListener('input', () => {
      tau = Number(tauSlider.value);
      container.querySelector('#clip-tau-lbl').textContent = tau.toFixed(2);
      render();
    });

    const fnBtn = container.querySelector('#clip-fn-btn');
    fnBtn.addEventListener('click', () => {
      hasFN = !hasFN;
      fnBtn.classList.toggle('active', hasFN);
      fnBtn.textContent = hasFN ? '关闭伪负样本干扰' : '开启：同 Batch 混入相似图（伪负样本）';
      render();
    });

    render();
  }

  /* ============================================================
     DEMO 6: VLM 动态分辨率与 Visual Token 显存/延迟爆炸演示
  ============================================================ */
  function initVLMDemo(container) {
    const W = 540, H = 275;
    container.innerHTML = `
      <div class="canvas-wrap">
        <canvas id="canvas-vlm"></canvas>
      </div>
      <div class="live-readout">
        <div class="readout-box"><span class="readout-label">Visual Token 数</span><span class="readout-val" id="vlm-tok">256</span></div>
        <div class="readout-box"><span class="readout-label">LLM Attention 相对开销</span><span class="readout-val" id="vlm-cost">1.0×</span></div>
        <div class="readout-box"><span class="readout-label">预估首字延迟 TTFT</span><span class="readout-val" id="vlm-ttft">45 ms</span></div>
      </div>
      <div class="demo-controls">
        <div class="control-row">
          <label>输入分辨率：<strong id="vlm-res-lbl">448 × 448</strong>
            <input type="range" id="vlm-res" min="224" max="1120" step="224" value="448" />
          </label>
          <div class="btn-group">
            <button class="mini-btn active" data-comp="1">无压缩 (原始 Patch)</button>
            <button class="mini-btn" data-comp="4">2×2 Token 合并 (省75%)</button>
          </div>
        </div>
      </div>
    `;

    const canvas = container.querySelector('#canvas-vlm');
    const ctx = setupCanvas(canvas, W, H);
    let res = 448;
    let compress = 1;

    function render() {
      ctx.clearRect(0, 0, W, H);
      const patchSize = 14;
      const tilesPerSide = res / 224;
      const rawTokens = Math.round((res / patchSize) * (res / patchSize));
      const tokens = Math.round(rawTokens / compress);
      const baseTokens = 256; // 224x224, patch 14 => 16x16 = 256
      const attnMult = (tokens / baseTokens) ** 2;
      const ttft = Math.round(18 + tokens * 0.09 + attnMult * 3.2);

      // 左侧：动态切片网格示意图
      const boxMax = 175;
      const drawSize = 55 + (tilesPerSide - 1) * 30;
      const gx = 28 + (boxMax - drawSize) / 2;
      const gy = 54 + (boxMax - drawSize) / 2;

      ctx.fillStyle = '#334155';
      ctx.font = '600 12px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`输入图像动态切片 (${tilesPerSide}×${tilesPerSide} Tiles)`, 24, 28);

      const tilePx = drawSize / tilesPerSide;
      for (let r = 0; r < tilesPerSide; r++) {
        for (let c = 0; c < tilesPerSide; c++) {
          ctx.fillStyle = 'rgba(79, 70, 229, 0.1)';
          ctx.strokeStyle = '#4f46e5';
          ctx.lineWidth = 1.4;
          ctx.fillRect(gx + c * tilePx, gy + r * tilePx, tilePx - 2, tilePx - 2);
          ctx.strokeRect(gx + c * tilePx, gy + r * tilePx, tilePx - 2, tilePx - 2);
        }
      }
      ctx.fillStyle = '#64748b';
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${res}×${res}px (Patch=14)`, 28 + boxMax / 2, 250);

      // 右侧：架构流程 + 柱状对比
      const rx = 244;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#111827';
      ctx.font = '600 12px Inter, sans-serif';
      ctx.fillText('VLM 视觉 Token 进入 LLM 的开销对比', rx, 28);

      // 流程胶囊
      const stages = ['ViT 编码器', compress > 1 ? '2×2 Merger' : '线性 Projector', 'LLM 自注意力'];
      stages.forEach((s, i) => {
        const sx = rx + i * 94;
        ctx.fillStyle = i === 1 && compress > 1 ? '#f0fdfa' : '#f1f5f9';
        ctx.strokeStyle = i === 1 && compress > 1 ? '#0d9488' : '#cbd5e1';
        ctx.lineWidth = 1.2;
        ctx.fillRect(sx, 44, 84, 30);
        ctx.strokeRect(sx, 44, 84, 30);
        ctx.fillStyle = '#1e293b';
        ctx.font = '600 10.5px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(s, sx + 42, 63);
        if (i < 2) {
          ctx.fillStyle = '#94a3b8';
          ctx.fillText('→', sx + 89, 63);
        }
      });

      // 两个直观进度条：Token 数量 & 显存/算力压力
      const drawBar = (y, label, valText, ratio, col) => {
        ctx.textAlign = 'left';
        ctx.fillStyle = '#4b5563';
        ctx.font = '11.5px Inter, sans-serif';
        ctx.fillText(label, rx, y);
        ctx.textAlign = 'right';
        ctx.fillStyle = col;
        ctx.font = '600 11.5px JetBrains Mono, monospace';
        ctx.fillText(valText, W - 22, y);

        ctx.fillStyle = '#e5e7eb';
        ctx.fillRect(rx, y + 8, W - 22 - rx, 14);
        ctx.fillStyle = col;
        ctx.fillRect(rx, y + 8, Math.max(4, Math.min(1, ratio) * (W - 22 - rx)), 14);
      };

      const tokRatio = tokens / 6400;
      const costRatio = Math.min(1, Math.log10(attnMult + 1) / 2.8);
      drawBar(110, '送入 LLM 的 Visual Token 数量', `${tokens} tokens`, tokRatio, tokens > 2000 ? '#e11d48' : '#4f46e5');
      drawBar(166, 'Self-Attention O(N²) 算力压力', `${attnMult.toFixed(1)}×`, costRatio, attnMult > 20 ? '#e11d48' : '#0d9488');

      ctx.textAlign = 'left';
      ctx.fillStyle = '#6b7280';
      ctx.font = '11px Inter, sans-serif';
      ctx.fillText(
        compress > 1
          ? '✓ 2×2 Pixel Shuffle 把相邻 4 个 Patch 拼成 1 个 Token，Attention 计算量直降 16 倍！'
          : '提示：把分辨率拉到 1120×1120，再点击“2×2 Token 合并”感受巨大差距。',
        rx, 232
      );

      container.querySelector('#vlm-tok').textContent = String(tokens);
      container.querySelector('#vlm-cost').textContent = attnMult.toFixed(1) + '×';
      container.querySelector('#vlm-cost').style.color = attnMult > 20 ? '#e11d48' : '#0d9488';
      container.querySelector('#vlm-ttft').textContent = ttft + ' ms';
    }

    const resSlider = container.querySelector('#vlm-res');
    resSlider.addEventListener('input', () => {
      res = Number(resSlider.value);
      container.querySelector('#vlm-res-lbl').textContent = `${res} × ${res}`;
      render();
    });
    container.querySelectorAll('[data-comp]').forEach(btn => {
      btn.addEventListener('click', () => {
        container.querySelectorAll('[data-comp]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        compress = Number(btn.dataset.comp);
        render();
      });
    });

    render();
  }

  /* ============================================================
     DEMO 7: 目标检测演进（Anchor-based vs Anchor-free vs DETR）
  ============================================================ */
  function initDetectorDemo(container) {
    const W = 540, H = 275;
    container.innerHTML = `
      <div class="canvas-wrap">
        <canvas id="canvas-det"></canvas>
      </div>
      <div class="live-readout">
        <div class="readout-box"><span class="readout-label">候选框数量</span><span class="readout-val" id="det-cand">27 个密铺锚框</span></div>
        <div class="readout-box"><span class="readout-label">是否需要 NMS</span><span class="readout-val" id="det-nms">必须 (易误杀)</span></div>
        <div class="readout-box"><span class="readout-label">匹配机制</span><span class="readout-val" id="det-match" style="font-size:12.5px;">IoU 阈值硬匹配</span></div>
      </div>
      <div class="demo-controls">
        <div class="control-row">
          <span>切换检测范式：</span>
          <div class="btn-group">
            <button class="mini-btn active" data-paradigm="anchor">1. 传统 Anchor-based</button>
            <button class="mini-btn" data-paradigm="free">2. YOLO Anchor-free</button>
            <button class="mini-btn" data-paradigm="detr">3. DETR 匈牙利匹配</button>
          </div>
        </div>
      </div>
    `;

    const canvas = container.querySelector('#canvas-det');
    const ctx = setupCanvas(canvas, W, H);
    let paradigm = 'anchor';

    const objs = [
      { label: '目标 A: 汽车', x: 95, y: 118, w: 150, h: 92, cx: 170, cy: 164 },
      { label: '目标 B: 行人', x: 330, y: 74, w: 72, h: 148, cx: 366, cy: 148 }
    ];

    function render() {
      ctx.clearRect(0, 0, W, H);
      // 绘制背景真实目标
      objs.forEach(o => {
        ctx.fillStyle = 'rgba(13, 148, 136, 0.1)';
        ctx.strokeStyle = '#0d9488';
        ctx.lineWidth = 2;
        ctx.fillRect(o.x, o.y, o.w, o.h);
        ctx.strokeRect(o.x, o.y, o.w, o.h);
        ctx.fillStyle = '#0f766e';
        ctx.font = '600 11.5px Inter, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(o.label, o.x + 6, o.y - 6);
      });

      if (paradigm === 'anchor') {
        // 密铺多尺度锚框
        const anchors = [[60, 60], [120, 70], [55, 115]];
        for (let gx = 120; gx <= 420; gx += 120) {
          for (let gy = 100; gy <= 190; gy += 70) {
            anchors.forEach(([aw, ah]) => {
              ctx.strokeStyle = 'rgba(79, 70, 229, 0.28)';
              ctx.lineWidth = 1;
              ctx.setLineDash([3, 3]);
              ctx.strokeRect(gx - aw / 2, gy - ah / 2, aw, ah);
            });
          }
        }
        ctx.setLineDash([]);
        ctx.fillStyle = '#4338ca';
        ctx.font = '11.5px Inter, sans-serif';
        ctx.fillText('在每个网格密铺多种预设宽高比 Anchor，产生大量冗余框，必须靠 NMS 去重', 20, 256);

        container.querySelector('#det-cand').textContent = '上万个密铺锚框';
        container.querySelector('#det-nms').textContent = '必须 (有延迟)';
        container.querySelector('#det-nms').style.color = '#e11d48';
        container.querySelector('#det-match').textContent = '静态 Anchor IoU';
      } else if (paradigm === 'free') {
        // Anchor-free：中心点直接向四边回归 l, t, r, b
        objs.forEach(o => {
          ctx.beginPath(); ctx.arc(o.cx, o.cy, 5.5, 0, Math.PI * 2);
          ctx.fillStyle = '#4f46e5'; ctx.fill();
          ctx.strokeStyle = '#4f46e5'; ctx.lineWidth = 1.8;
          // 4条射线
          [[o.x, o.cy, 'l'], [o.x + o.w, o.cy, 'r'], [o.cx, o.y, 't'], [o.cx, o.y + o.h, 'b']].forEach(([tx, ty, lbl]) => {
            ctx.beginPath(); ctx.moveTo(o.cx, o.cy); ctx.lineTo(tx, ty); ctx.stroke();
            ctx.fillStyle = '#4338ca'; ctx.font = '600 11px JetBrains Mono, monospace';
            ctx.fillText(lbl, (o.cx + tx) / 2 + 4, (o.cy + ty) / 2 - 3);
          });
        });
        ctx.fillStyle = '#4338ca';
        ctx.font = '11.5px Inter, sans-serif';
        ctx.fillText('抛弃预设锚框！直接从目标中心点回归到四条边的距离 (l, t, r, b)，并用解耦头分开算分类和框', 20, 256);

        container.querySelector('#det-cand').textContent = '无预设锚框';
        container.querySelector('#det-nms').textContent = 'YOLOv10/11 可省';
        container.querySelector('#det-nms').style.color = '#d97706';
        container.querySelector('#det-match').textContent = 'TAL 动态分配';
      } else {
        // DETR: 顶部 4 个 Object Queries 与真实目标做一对一匈牙利匹配
        const queries = [
          { name: 'Query 1', x: 90, match: 0 },
          { name: 'Query 2', x: 205, match: -1 },
          { name: 'Query 3', x: 320, match: 1 },
          { name: 'Query 4', x: 435, match: -1 }
        ];
        queries.forEach(q => {
          const matched = q.match >= 0;
          ctx.fillStyle = matched ? '#eef2ff' : '#f1f5f9';
          ctx.strokeStyle = matched ? '#4f46e5' : '#cbd5e1';
          ctx.lineWidth = 1.5;
          ctx.fillRect(q.x - 38, 16, 76, 26);
          ctx.strokeRect(q.x - 38, 16, 76, 26);
          ctx.fillStyle = matched ? '#4338ca' : '#64748b';
          ctx.font = '600 11px JetBrains Mono, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(q.name, q.x, 33);

          if (matched) {
            const target = objs[q.match];
            ctx.strokeStyle = '#4f46e5';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(q.x, 42);
            ctx.quadraticCurveTo(q.x, 82, target.cx, target.y);
            ctx.stroke();
          } else {
            ctx.fillStyle = '#94a3b8';
            ctx.font = '10px Inter, sans-serif';
            ctx.fillText('∅ 背景', q.x, 56);
          }
        });
        ctx.textAlign = 'left';
        ctx.fillStyle = '#0d9488';
        ctx.font = '11.5px Inter, sans-serif';
        ctx.fillText('匈牙利算法强制“一对一”分配：每个真实物体只绑定 1 个 Query，天然无重复框，彻底告别 NMS！', 20, 256);

        container.querySelector('#det-cand').textContent = '100~300 Queries';
        container.querySelector('#det-nms').textContent = '✓ 完全不需要';
        container.querySelector('#det-nms').style.color = '#0d9488';
        container.querySelector('#det-match').textContent = '一对一匈牙利匹配';
      }
    }

    container.querySelectorAll('[data-paradigm]').forEach(btn => {
      btn.addEventListener('click', () => {
        container.querySelectorAll('[data-paradigm]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        paradigm = btn.dataset.paradigm;
        render();
      });
    });

    render();
  }

  /* ============================================================
     DEMO 8: Diffusion 加噪去噪 & DDPM vs Flow Matching 轨迹对比
  ============================================================ */
  function initDiffusionDemo(container) {
    const W = 540, H = 280;
    container.innerHTML = `
      <div class="canvas-wrap">
        <canvas id="canvas-diff"></canvas>
      </div>
      <div class="live-readout">
        <div class="readout-box"><span class="readout-label">当前时间步 t</span><span class="readout-val" id="diff-t-val">0 / 1000</span></div>
        <div class="readout-box"><span class="readout-label">信噪比状态</span><span class="readout-val" id="diff-snr" style="font-size:13px;">清晰原图 x₀</span></div>
        <div class="readout-box"><span class="readout-label">典型采样步数</span><span class="readout-val" id="diff-steps">50 步 (弯路)</span></div>
      </div>
      <div class="demo-controls">
        <div class="control-row">
          <label>拖动时间步 t (0清晰 ↔ 1000纯噪)：<strong id="diff-t-lbl">300</strong>
            <input type="range" id="diff-t" min="0" max="1000" step="20" value="300" />
          </label>
          <button class="mini-btn" id="diff-anim">▶ 播放反向去噪</button>
        </div>
        <div class="control-row">
          <span>采样路径对比：</span>
          <div class="btn-group">
            <button class="mini-btn active" data-flow="ddpm">DDPM 弯曲轨迹（步数多）</button>
            <button class="mini-btn" data-flow="fm">Flow Matching 直线路径（极速生成）</button>
          </div>
        </div>
      </div>
    `;

    const canvas = container.querySelector('#canvas-diff');
    const ctx = setupCanvas(canvas, W, H);
    let t = 300;
    let flowMode = 'ddpm';
    let animating = false;
    let animTimer = null;

    // 固定随机种子噪声矩阵（16x16），确保拖动流畅不闪烁
    const G = 16;
    const cleanImg = [];
    const noiseGrid = [];
    let seed = 42;
    const rand = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
    for (let r = 0; r < G; r++) {
      for (let c = 0; c < G; c++) {
        const d = Math.hypot(r - 7.5, c - 7.5);
        const isRing = d < 5.6 && d > 2.4;
        const isEye = (r === 6 && (c === 6 || c === 9));
        cleanImg.push(isRing ? 0.88 : isEye ? 0.95 : 0.08);
        noiseGrid.push(rand());
      }
    }

    function render() {
      ctx.clearRect(0, 0, W, H);
      const alpha = t / 1000;

      // 左侧：16x16 图像加噪/去噪画布
      const cell = 11.5, gx = 28, gy = 48;
      ctx.fillStyle = '#334155';
      ctx.font = '600 12px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('图像潜空间状态 x_t', gx, 28);

      for (let r = 0; r < G; r++) {
        for (let c = 0; c < G; c++) {
          const idx = r * G + c;
          const v = (1 - alpha) * cleanImg[idx] + alpha * noiseGrid[idx];
          const shade = Math.round(248 - v * 195);
          ctx.fillStyle = `rgb(${shade}, ${Math.round(shade * 0.98)}, ${Math.min(255, shade + 24)})`;
          ctx.fillRect(gx + c * cell, gy + r * cell, cell - 0.8, cell - 0.8);
        }
      }
      ctx.strokeStyle = '#cbd5e1';
      ctx.strokeRect(gx, gy, G * cell, G * cell);
      ctx.fillStyle = '#64748b';
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.fillText(alpha < 0.05 ? 'x₀ 清晰图像' : alpha > 0.95 ? 'x_T 纯高斯噪声' : `去噪进度 ${Math.round((1 - alpha) * 100)}%`, gx, 250);

      // 右侧：概率路径对比图
      const px = 258, py = 54, pw = 250, ph = 175;
      ctx.fillStyle = '#334155';
      ctx.font = '600 12px Inter, sans-serif';
      ctx.fillText(flowMode === 'fm' ? 'Flow Matching：笔直速度场 (4~8步)' : '传统 DDPM：弯曲扩散轨迹 (50步)', px, 28);

      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#e2e8f0';
      ctx.fillRect(px, py, pw, ph);
      ctx.strokeRect(px, py, pw, ph);

      const x0 = { x: px + 34, y: py + ph - 34 };
      const xT = { x: px + pw - 34, y: py + 34 };

      // 画参考弯路与直线
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x0.x, x0.y);
      ctx.bezierCurveTo(px + 60, py + 24, px + pw - 20, py + ph - 40, xT.x, xT.y);
      ctx.strokeStyle = flowMode === 'ddpm' ? '#4f46e5' : '#cbd5e1';
      ctx.lineWidth = flowMode === 'ddpm' ? 2.6 : 1.2;
      if (flowMode !== 'ddpm') ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x0.x, x0.y);
      ctx.lineTo(xT.x, xT.y);
      ctx.strokeStyle = flowMode === 'fm' ? '#0d9488' : '#cbd5e1';
      ctx.lineWidth = flowMode === 'fm' ? 2.6 : 1.2;
      if (flowMode !== 'fm') ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.restore();

      // 计算当前点位置
      let curX, curY;
      if (flowMode === 'fm') {
        curX = x0.x + (xT.x - x0.x) * alpha;
        curY = x0.y + (xT.y - x0.y) * alpha;
      } else {
        const u = alpha, inv = 1 - u;
        const c1x = px + 60, c1y = py + 24, c2x = px + pw - 20, c2y = py + ph - 40;
        curX = inv ** 3 * x0.x + 3 * inv ** 2 * u * c1x + 3 * inv * u ** 2 * c2x + u ** 3 * xT.x;
        curY = inv ** 3 * x0.y + 3 * inv ** 2 * u * c1y + 3 * inv * u ** 2 * c2y + u ** 3 * xT.y;
      }

      // 端点标注
      [[x0.x, x0.y, 'x₀ 图像', '#0d9488'], [xT.x, xT.y, 'x_T 噪声', '#e11d48']].forEach(([cx, cy, lbl, col]) => {
        ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill();
        ctx.fillStyle = col; ctx.font = '600 11px Inter, sans-serif';
        ctx.fillText(lbl, cx - 18, cy + 18);
      });

      // 当前采样点
      ctx.beginPath(); ctx.arc(curX, curY, 7, 0, Math.PI * 2);
      ctx.fillStyle = '#111827'; ctx.fill();
      ctx.beginPath(); ctx.arc(curX, curY, 3, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff'; ctx.fill();

      container.querySelector('#diff-t-val').textContent = `${t} / 1000`;
      container.querySelector('#diff-t-lbl').textContent = String(t);
      container.querySelector('#diff-snr').textContent = t === 0 ? '清晰原图 x₀' : t === 1000 ? '纯高斯噪声 x_T' : '混合态 x_t';
      container.querySelector('#diff-steps').textContent = flowMode === 'fm' ? '4–8 步 (直线极速)' : '50 步 (弯路微步)';
    }

    const slider = container.querySelector('#diff-t');
    slider.addEventListener('input', () => {
      t = Number(slider.value);
      render();
    });

    const animBtn = container.querySelector('#diff-anim');
    animBtn.addEventListener('click', () => {
      if (animating) {
        clearInterval(animTimer);
        animating = false;
        animBtn.textContent = '▶ 播放反向去噪';
        return;
      }
      t = 1000;
      slider.value = 1000;
      animating = true;
      animBtn.textContent = '⏸ 停止';
      animTimer = setInterval(() => {
        t = Math.max(0, t - (flowMode === 'fm' ? 100 : 40));
        slider.value = t;
        render();
        if (t <= 0) {
          clearInterval(animTimer);
          animating = false;
          animBtn.textContent = '▶ 播放反向去噪';
        }
      }, 140);
    });

    container.querySelectorAll('[data-flow]').forEach(btn => {
      btn.addEventListener('click', () => {
        container.querySelectorAll('[data-flow]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        flowMode = btn.dataset.flow;
        render();
      });
    });

    render();
    return () => { if (animTimer) clearInterval(animTimer); };
  }

  Object.assign(window.CVLab.DEMOS, {
    clip: initCLIPDemo,
    vlm: initVLMDemo,
    detector: initDetectorDemo,
    diffusion: initDiffusionDemo
  });
})();
