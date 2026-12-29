# 30 天图像算法工程师通关计划 · 断点存档（PROGRESS）

> 本文件用于防止 Token 耗尽或切换会话时断档/失忆。每次新对话只需先阅读此文件即可无缝续接。

## 用户画像与配置
- **硬件**：NVIDIA 独显 Windows 电脑
- **基础**：具备 Python 基础，零图像算法经验，希望手把手教学、明确列出免费软件清单
- **每日学习时间**：3 – 4 小时/天（2–2.5h 实战项目 + 1–1.5h 刷面试网页与手撕代码）
- **沟通规则**：遇到任何不确定之处直接向用户提问确认，不做主观假设

---

## 里程碑进度总览

- [x] **Milestone 1：面试可视化网站骨架 + Top 4 必考题（含交互动图）**（2026-12-29 完成，已改版为极简浅色风格并修复本地双击加载）
  - `docs/index.html`：极简浅色高级风 GitHub Pages 入口页，支持直接双击打开与 GitHub Pages 部署
  - `docs/styles.css`：浅灰白极简卡片与留白排版，去除深蓝背景与光晕
  - `docs/data/questions.js`：2026 年底调研 Top 12 题单（Top 1–4 完整内容 + Top 5–12 路线图预览）
  - `docs/demos/demos-m1.js`：4 个浅色高对比度 HTML5 Canvas 交互动图（IoU 拖动框、NMS/Soft-NMS 遮挡对比、Conv2D 滑动卷积、ViT vs CNN 全局注意力）
  - `docs/app.js`：前端交互控制器（Tab 切换、代码复制、`localStorage` 进度存档，改为常规脚本加载彻底避免本地 `file://` CORS 拦截）

- [x] **Milestone 2：补齐面试网站 Top 5 – 12 潮流高频题（含 8 个交互动图）**（2026-12-29 完成，网站全部 12 题解锁）
  - `docs/demos/demos-m2a.js`：#05 CLIP 对比学习矩阵、#06 VLM 动态分辨率 Token 爆炸、#07 YOLO vs DETR 范式演进、#08 Diffusion / Flow Matching 去噪与路径
  - `docs/demos/demos-m2b.js`：#09 INT8/INT4 量化与离群值、#10 FP16 vs BF16 位宽溢出实验、#11 双线性插值可拖动采样点、#12 端云协同 YOLO+VLM 路由 ROI 算账
  - `docs/data/questions.js` & `docs/index.html`：全部 12 题完整内容、手撕代码与交互动图挂载完毕

- [x] **Milestone 3：网页顶栏「30天实战项目」视图 + 本地《SmartVision》脚手架与第 1 周任务**（2026-12-29 完成）
  - 网页端新增顶栏切换（`高频面试题 (12)` | `30天实战项目`），新增 `docs/data/project.js`，支持 4 周任务本地打卡与一键跳转对应面试题动图
  - 本地新建 `smartvision-project/README.md`（NVIDIA 独显环境安装指南）
  - 本地新建 `smartvision-project/week1_ops/task01_iou.py` 与 `task02_nms.py`（带中文注释与自动断言测试的动手练习）

- [ ] **Milestone 4 – 6：项目第 2 – 4 周**
  - 第 2 周：YOLO 微调与 mAP / Bad Case 分析
  - 第 3 周：接入 CLIP 实现零样本图文搜图（OOD 兜底）
  - 第 4 周：ONNX 导出 + INT8 量化测速 + GitHub 展示与 STAR 面试话术

---

## GitHub Pages 一键发布说明
1. 将当前工作区初始化为 Git 仓库并推送到 GitHub。
2. 在 GitHub 仓库页面点击 **Settings → Pages → Build and deployment → Source: Deploy from a branch**。
3. Branch 选择 `main`，文件夹选择 `/docs`，点击 Save，等待 1–2 分钟即可获得在线网址。
