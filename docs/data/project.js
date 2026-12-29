window.CVLab = window.CVLab || {};
window.CVLab.PROJECT = {
  name: 'SmartVision · 轻量级多模态视觉检测与图文搜图助手',
  tagline: '专为 NVIDIA 独显电脑打造的 30 天零基础端到端图像算法实战项目，一步步手写核心算子 → 微调 YOLO → 融合 CLIP → 导出 ONNX/INT8 量化部署。',
  dailyPlan: {
    total: '3 – 4 小时 / 天',
    coding: '2 – 2.5 小时（本地敲代码 + 跑实验）',
    interview: '1 – 1.5 小时（刷交互动图 + 口述复盘）'
  },
  weeks: [
    {
      id: 'week1',
      weekNum: 'Week 1',
      days: 'Day 1 – Day 7',
      title: '环境搭建 + 从零手撕 4 大视觉基石算子',
      goal: '跑通 NVIDIA 独显 PyTorch 环境，彻底告别黑盒调包，亲手用 NumPy 写出面试最高频的 4 个底层视觉算子并通过自动测试。',
      localDir: 'smartvision-project/week1_ops/',
      linkedQuestions: [
        { id: 'iou', label: '#01 IoU 变体' },
        { id: 'nms', label: '#02 NMS 抑制' },
        { id: 'conv2d', label: '#03 2D 卷积' },
        { id: 'bilinear', label: '#11 双线性插值' }
      ],
      tasks: [
        { id: 'w1-t1', day: 'Day 1', time: '2h', text: '安装 VS Code、Git、Miniconda，用 nvidia-smi 查 CUDA 版本并装好 GPU 版 PyTorch', file: 'smartvision-project/README.md' },
        { id: 'w1-t2', day: 'Day 2–3', time: '2.5h/天', text: '完成任务 1：手写 compute_iou（含 GIoU 进阶挑战），跑通全部自动断言测试', file: 'week1_ops/task01_iou.py' },
        { id: 'w1-t3', day: 'Day 4–5', time: '2.5h/天', text: '完成任务 2：手写向量化 NMS 与 Soft-NMS，在模拟遮挡框上对比效果', file: 'week1_ops/task02_nms.py' },
        { id: 'w1-t4', day: 'Day 6–7', time: '2.5h/天', text: '手写 2D 卷积与双线性插值，用 OpenCV/Matplotlib 画出边缘滤波前后对比图', file: 'week1_ops/ (第1周收官)' }
      ]
    },
    {
      id: 'week2',
      weekNum: 'Week 2',
      days: 'Day 8 – Day 14',
      title: '现代目标检测实战：YOLO 独显微调与 Bad Case 归因',
      goal: '在本地 NVIDIA 独显上微调轻量级 YOLO（v8/v11 nano），学会读懂 mAP、PR 曲线，并用真实数据做一轮“漏检/误检定位与优化”。',
      localDir: 'smartvision-project/week2_yolo/',
      linkedQuestions: [
        { id: 'detector', label: '#07 YOLO vs DETR' },
        { id: 'iou', label: '#01 IoU / CIoU' },
        { id: 'nms', label: '#02 NMS 调参' }
      ],
      tasks: [
        { id: 'w2-t1', day: 'Day 8–9', time: '2.5h/天', text: '准备轻量级公开检测数据集（如 COCO128 / 工业安全帽小数据集），跑通首次推理可视化', file: 'week2_yolo/' },
        { id: 'w2-t2', day: 'Day 10–11', time: '2.5h/天', text: '开启本地 GPU 训练微调，观察 Box Loss / Cls Loss / DFL Loss 收敛曲线', file: 'week2_yolo/' },
        { id: 'w2-t3', day: 'Day 12–14', time: '2.5h/天', text: '导出错题本（Bad Case）：分析小目标漏检/遮挡误检原因，通过数据增强与阈值调优拉高 mAP', file: 'week2_yolo/' }
      ]
    },
    {
      id: 'week3',
      weekNum: 'Week 3',
      days: 'Day 15 – Day 21',
      title: '2026 潮流加分：接入 CLIP 实现零样本图文搜图（OOD 兜底）',
      goal: '解决传统 YOLO“没训练过的类别就认不出来”的痛点！把检测出的裁剪框送进 CLIP，实现输入任意自然语言即可精准找目标。',
      localDir: 'smartvision-project/week3_clip/',
      linkedQuestions: [
        { id: 'vit', label: '#04 ViT 架构' },
        { id: 'clip', label: '#05 CLIP 对比学习' },
        { id: 'vlm', label: '#06 VLM 多模态' }
      ],
      tasks: [
        { id: 'w3-t1', day: 'Day 15–16', time: '2.5h/天', text: '在独显加载轻量 CLIP 模型，亲手算通图片向量与文本提示词（Prompt）的余弦相似度', file: 'week3_clip/' },
        { id: 'w3-t2', day: 'Day 17–19', time: '2.5h/天', text: '串联“YOLO 检出候选框 → 裁剪 Crop → CLIP 零样本打分”，实现用一句话搜图里特定物体', file: 'week3_clip/' },
        { id: 'w3-t3', day: 'Day 20–21', time: '2.5h/天', text: '做 Prompt Engineering 对比实验，记录不同提示词对零样本准确率的影响', file: 'week3_clip/' }
      ]
    },
    {
      id: 'week4',
      weekNum: 'Week 4',
      days: 'Day 22 – Day 30',
      title: '工程部署量化（ONNX / INT8）+ 简历 STAR 包装上线',
      goal: '把实验室模型变成工业级可落地产品：导出 ONNX、做 INT8 量化测速算 ROI 账，封装可视化 Demo 推送 GitHub，整理面试高频追问话术。',
      localDir: 'smartvision-project/week4_deploy/',
      linkedQuestions: [
        { id: 'quantization', label: '#09 INT8 量化' },
        { id: 'bf16', label: '#10 BF16 / 显存' },
        { id: 'sysdesign', label: '#12 端云协同 ROI' }
      ],
      tasks: [
        { id: 'w4-t1', day: 'Day 22–24', time: '2.5h/天', text: '将检测模型导出 ONNX 并用 ONNX Runtime 推理，对比 PyTorch 原生耗时（FPS 提升）', file: 'week4_deploy/' },
        { id: 'w4-t2', day: 'Day 25–27', time: '2.5h/天', text: '完成 PTQ INT8 量化实验，制作“FP32 vs FP16 vs INT8 体积/延迟/mAP 对比账单表”', file: 'week4_deploy/' },
        { id: 'w4-t3', day: 'Day 28–30', time: '2.5h/天', text: '打包简洁演示界面上传 GitHub，按 STAR 法则写完简历项目描述并进行全真模拟面试', file: 'smartvision-project/' }
      ]
    }
  ]
};
