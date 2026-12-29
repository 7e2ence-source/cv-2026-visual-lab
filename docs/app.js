(function () {
  const QUESTIONS = (window.CVLab && window.CVLab.QUESTIONS) || [];
  const DEMO_MOUNT = (window.CVLab && window.CVLab.DEMOS) || {};
  const PROJECT = (window.CVLab && window.CVLab.PROJECT) || null;

  const STORAGE_KEY = 'cv2026_mastered_ids';
  const TASK_STORAGE_KEY = 'cv2026_project_tasks';
  let activeTier = 'all';
  let searchTerm = '';
  let masteredSet = new Set();
  let taskDoneSet = new Set();

  try {
    masteredSet = new Set(JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'));
    taskDoneSet = new Set(JSON.parse(localStorage.getItem(TASK_STORAGE_KEY) || '[]'));
  } catch {
    masteredSet = new Set();
    taskDoneSet = new Set();
  }

  const cleanups = [];
  const quickIndexEl = document.getElementById('quickIndex');
  const containerEl = document.getElementById('questionsContainer');
  const masteredCountEl = document.getElementById('masteredCount');
  const totalUnlockedEl = document.getElementById('totalUnlocked');
  const searchInput = document.getElementById('searchInput');
  const viewInterviewEl = document.getElementById('viewInterview');
  const viewProjectEl = document.getElementById('viewProject');
  const projectContainerEl = document.getElementById('projectContainer');

  function saveMastered() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...masteredSet]));
    } catch {
      // 忽略本地无痕模式存储限制
    }
    updateProgressUI();
  }

  function updateProgressUI() {
    const unlockedIds = QUESTIONS.filter(q => q.unlocked).map(q => q.id);
    const doneCount = unlockedIds.filter(id => masteredSet.has(id)).length;
    masteredCountEl.textContent = doneCount;
    totalUnlockedEl.textContent = unlockedIds.length;
  }

  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function getFilteredQuestions() {
    return QUESTIONS.filter(q => {
      const matchTier = activeTier === 'all' || q.tier === activeTier;
      const kw = searchTerm.trim().toLowerCase();
      const matchText = !kw ||
        q.title.toLowerCase().includes(kw) ||
        q.subtitle.toLowerCase().includes(kw) ||
        q.tierLabel.toLowerCase().includes(kw);
      return matchTier && matchText;
    });
  }

  function renderQuickIndex(list) {
    quickIndexEl.innerHTML = list.map(q => `
      <a class="index-chip ${q.unlocked ? '' : 'locked'}" href="#q-${q.id}">
        <span class="rank-num">#${String(q.rank).padStart(2, '0')}</span>
        <span>${q.title.split('（')[0]}</span>
      </a>
    `).join('');
  }

  function renderQuestions() {
    while (cleanups.length) {
      const fn = cleanups.pop();
      if (typeof fn === 'function') fn();
    }

    const list = getFilteredQuestions();
    renderQuickIndex(list);

    if (list.length === 0) {
      containerEl.innerHTML = `<div class="q-card" style="padding:36px;text-align:center;color:#6b7280;">没有找到匹配的面试题，换个关键词试试？</div>`;
      return;
    }

    containerEl.innerHTML = list.map(q => {
      const rankStr = `#${String(q.rank).padStart(2, '0')}`;
      const isMastered = masteredSet.has(q.id);

      if (!q.unlocked) {
        return `
          <article class="q-card locked-card" id="q-${q.id}">
            <div class="q-header">
              <div>
                <div class="q-meta">
                  <span class="rank-badge">${rankStr}</span>
                  <span class="tier-badge ${q.tier}">${q.tierLabel}</span>
                  <span class="freq-meter">
                    面试热度 ${q.frequency}%
                    <span class="freq-bar"><span class="freq-fill" style="width:${q.frequency}%"></span></span>
                  </span>
                </div>
                <h2 class="q-title">${q.title}</h2>
                <p class="q-subtitle">${q.subtitle}</p>
              </div>
              <span class="locked-pill">Milestone 2 即将上线</span>
            </div>
            <div class="locked-body">
              <p class="locked-desc">🎬 ${q.previewDesc}</p>
            </div>
          </article>
        `;
      }

      return `
        <article class="q-card ${isMastered ? 'mastered' : ''}" id="q-${q.id}" data-qid="${q.id}">
          <div class="q-header">
            <div>
              <div class="q-meta">
                <span class="rank-badge">${rankStr}</span>
                <span class="tier-badge ${q.tier}">${q.tierLabel}</span>
                <span class="freq-meter">
                  面试热度 ${q.frequency}%
                  <span class="freq-bar"><span class="freq-fill" style="width:${q.frequency}%"></span></span>
                </span>
              </div>
              <h2 class="q-title">${q.title}</h2>
              <p class="q-subtitle">${q.subtitle}</p>
            </div>
            <button class="master-btn ${isMastered ? 'active' : ''}" data-master="${q.id}">
              ${isMastered ? '✓ 已掌握' : '○ 标记已掌握'}
            </button>
          </div>

          <div class="q-body">
            <div class="demo-pane">
              <div class="demo-pane-header">
                <span class="demo-tag">交互动态演示</span>
                <span class="demo-hint">${q.demoHint}</span>
              </div>
              <div class="demo-mount" id="demo-${q.id}"></div>
            </div>

            <div class="explain-pane">
              <div class="explain-tabs" role="tablist">
                <button class="explain-tab active" data-tab="intuition">小白直觉</button>
                <button class="explain-tab" data-tab="answer">标准答法</button>
                <button class="explain-tab" data-tab="traps">2026 追问</button>
                <button class="explain-tab" data-tab="code">手撕代码</button>
              </div>
              <div class="explain-content" id="content-${q.id}">
                ${q.intuition}
              </div>
            </div>
          </div>
        </article>
      `;
    }).join('');

    list.filter(q => q.unlocked).forEach(q => {
      const mountEl = document.getElementById(`demo-${q.id}`);
      if (mountEl && DEMO_MOUNT[q.id]) {
        const cleanup = DEMO_MOUNT[q.id](mountEl);
        if (cleanup) cleanups.push(cleanup);
      }

      const cardEl = document.getElementById(`q-${q.id}`);
      const contentEl = document.getElementById(`content-${q.id}`);

      cardEl.querySelectorAll('.explain-tab').forEach(tabBtn => {
        tabBtn.addEventListener('click', () => {
          cardEl.querySelectorAll('.explain-tab').forEach(b => b.classList.remove('active'));
          tabBtn.classList.add('active');
          const tab = tabBtn.dataset.tab;
          if (tab === 'code') {
            contentEl.innerHTML = `
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                <h4 style="margin:0;">Python / PyTorch 面试手撕模板</h4>
                <button class="mini-btn copy-btn">复制代码</button>
              </div>
              <pre class="code-block"><code>${escapeHtml(q.code)}</code></pre>
            `;
            contentEl.querySelector('.copy-btn').addEventListener('click', async e => {
              try {
                await navigator.clipboard.writeText(q.code);
                e.target.textContent = '✓ 已复制';
                setTimeout(() => (e.target.textContent = '复制代码'), 1500);
              } catch {
                e.target.textContent = '请手动复制';
              }
            });
          } else {
            contentEl.innerHTML = q[tab];
          }
        });
      });

      const masterBtn = cardEl.querySelector(`[data-master="${q.id}"]`);
      masterBtn.addEventListener('click', () => {
        if (masteredSet.has(q.id)) {
          masteredSet.delete(q.id);
          masterBtn.classList.remove('active');
          masterBtn.textContent = '○ 标记已掌握';
          cardEl.classList.remove('mastered');
        } else {
          masteredSet.add(q.id);
          masterBtn.classList.add('active');
          masterBtn.textContent = '✓ 已掌握';
          cardEl.classList.add('mastered');
        }
        saveMastered();
      });
    });

    updateProgressUI();
  }

  document.querySelectorAll('.tier-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tier-tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeTier = btn.dataset.tier;
      renderQuestions();
    });
  });

  searchInput.addEventListener('input', e => {
    searchTerm = e.target.value;
    renderQuestions();
  });

  function switchView(viewName, scrollToQId) {
    document.querySelectorAll('.nav-switch-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.view === viewName);
    });
    if (viewName === 'project') {
      viewInterviewEl.classList.add('hidden');
      viewProjectEl.classList.remove('hidden');
      renderProject();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      viewProjectEl.classList.add('hidden');
      viewInterviewEl.classList.remove('hidden');
      if (scrollToQId) {
        activeTier = 'all';
        searchTerm = '';
        searchInput.value = '';
        document.querySelectorAll('.tier-tab').forEach(b => b.classList.toggle('active', b.dataset.tier === 'all'));
        renderQuestions();
        setTimeout(() => {
          const target = document.getElementById(`q-${scrollToQId}`);
          if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 60);
      }
    }
  }

  function renderProject() {
    if (!PROJECT || !projectContainerEl) return;
    const allTasks = PROJECT.weeks.flatMap(w => w.tasks);
    const doneTasks = allTasks.filter(t => taskDoneSet.has(t.id)).length;
    const pct = Math.round((doneTasks / allTasks.length) * 100);

    projectContainerEl.innerHTML = `
      <section class="proj-hero">
        <div class="hero-badge" style="margin-bottom:8px;">
          <span class="pulse-dot"></span>
          <span>边做项目边刷题 · NVIDIA 独显本地实战</span>
        </div>
        <h1>${PROJECT.name}</h1>
        <p>${PROJECT.tagline}</p>

        <div class="hero-metrics" style="max-width:100%;margin-bottom:18px;">
          <div class="metric-card">
            <div class="metric-value">${PROJECT.dailyPlan.total}</div>
            <div class="metric-label">每日总投入（共 30 天）</div>
          </div>
          <div class="metric-card">
            <div class="metric-value" style="font-size:15px;">${PROJECT.dailyPlan.coding}</div>
            <div class="metric-label">动手实战配比</div>
          </div>
          <div class="metric-card">
            <div class="metric-value" style="font-size:15px;">${PROJECT.dailyPlan.interview}</div>
            <div class="metric-label">面试复盘配比</div>
          </div>
        </div>

        <div style="display:flex;justify-content:space-between;font-size:13px;color:#4b5563;">
          <span>项目总通关进度（勾选下方任务自动保存）</span>
          <strong style="color:#0d9488;">${doneTasks} / ${allTasks.length} (${pct}%)</strong>
        </div>
        <div class="proj-progress-bar">
          <div class="proj-progress-fill" style="width:${pct}%"></div>
        </div>
      </section>

      ${PROJECT.weeks.map(w => `
        <section class="week-card">
          <div class="week-head">
            <div>
              <div class="q-meta">
                <span class="rank-badge">${w.weekNum}</span>
                <span class="tier-badge tier2">${w.days}</span>
                <span style="font-size:12px;color:#6b7280;">本地目录：<code>${w.localDir}</code></span>
              </div>
              <h2 class="week-title">${w.title}</h2>
              <p class="week-goal">${w.goal}</p>
            </div>
            <div class="week-links">
              <span style="font-size:12px;color:#6b7280;">关联面试动图：</span>
              ${w.linkedQuestions.map(lq => `<button class="link-q-btn" data-jump-q="${lq.id}">${lq.label} ↗</button>`).join('')}
            </div>
          </div>
          <ul class="task-list">
            ${w.tasks.map(t => {
              const checked = taskDoneSet.has(t.id);
              return `
                <li>
                  <label class="task-item ${checked ? 'done' : ''}">
                    <input type="checkbox" data-task-id="${t.id}" ${checked ? 'checked' : ''} />
                    <div class="task-main">
                      <div class="task-meta-line">
                        <span class="task-day">${t.day}</span>
                        <span>预计 ${t.time}</span>
                        <span>文件：<code>${t.file}</code></span>
                      </div>
                      <div class="task-text">${t.text}</div>
                    </div>
                  </label>
                </li>
              `;
            }).join('')}
          </ul>
        </section>
      `).join('')}
    `;

    projectContainerEl.querySelectorAll('[data-task-id]').forEach(cb => {
      cb.addEventListener('change', () => {
        const id = cb.dataset.taskId;
        if (cb.checked) taskDoneSet.add(id);
        else taskDoneSet.delete(id);
        try {
          localStorage.setItem(TASK_STORAGE_KEY, JSON.stringify([...taskDoneSet]));
        } catch {}
        renderProject();
      });
    });

    projectContainerEl.querySelectorAll('[data-jump-q]').forEach(btn => {
      btn.addEventListener('click', () => {
        switchView('interview', btn.dataset.jumpQ);
      });
    });
  }

  document.querySelectorAll('.nav-switch-btn').forEach(btn => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  renderQuestions();
})();
