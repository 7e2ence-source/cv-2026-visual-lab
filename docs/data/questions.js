window.CVLab = window.CVLab || {};
window.CVLab.QUESTIONS = [
  {
    id: 'iou',
    rank: 1,
    tier: 'tier1',
    tierLabel: 'Tier 1 · 必考基石',
    frequency: 98,
    unlocked: true,
    title: 'IoU 及其变体（IoU / GIoU / DIoU / CIoU）',
    subtitle: '目标检测与分割的“通用尺子”：为什么只看重叠面积会学不动？',
    demoHint: '拖动紫色预测框 B，或调节框尺寸，实时观察 4 个指标变化',
    intuition: `
      <h4>小白秒懂：怎么给模型画的框打分？</h4>
      <p>想象标准答案（真实框 A）是一个画在纸上的长方形，模型猜了一个框（预测框 B）。<strong>IoU（交并比）</strong>就是：<em>两个框重叠的面积 ÷ 两个框合起来的总面积</em>。完全重合是 <code>1.0</code>，完全不挨着是 <code>0.0</code>。</p>
      <div class="callout">
        <strong>动手试一试左侧动图：</strong>把预测框 B 拖离真实框 A，让它们完全不重叠！你会发现 <code>IoU</code> 直接变成 <code>0.00</code>，不管你拖得离 A 多远还是多近，IoU 都是 0——模型收不到“往哪边挪更近”的信号（梯度消失）。
      </div>
      <ul>
        <li><strong>GIoU</strong>：找一个刚好包住 A 和 B 的最小大框（黄色虚线框 C），把空白区域扣分，不重叠也能指明方向。</li>
        <li><strong>DIoU</strong>：直接连一条红线算两个框<strong>中心点的距离</strong>，拉近中心最快！</li>
        <li><strong>CIoU</strong>：在 DIoU 基础上再加一项<strong>长宽比惩罚</strong>，防止框太胖或太瘦。</li>
      </ul>
    `,
    answer: `
      <h4>面试标准答法（结构化 4 点）</h4>
      <ul>
        <li><strong>1. 标准 IoU 公式与缺陷</strong>：<code>IoU = (A ∩ B) / (A ∪ B)</code>。两大缺陷：① 两框不相交时 IoU=0，Loss 恒为 1 导致梯度为 0；② 相同 IoU 无法区分对齐方式（如大框包小框 vs 边角相交）。</li>
        <li><strong>2. GIoU（Generalized IoU）</strong>：引入最小闭包区域 C，<code>GIoU = IoU - |C \ (A ∪ B)| / |C|</code>。解决了不相交无梯度问题，但当两框存在<strong>包含关系</strong>时退化为普通 IoU。</li>
        <li><strong>3. DIoU（Distance IoU）</strong>：直接最小化两框中心点欧氏距离与闭包对角线的比值：<code>DIoU = IoU - ρ²(b, b_gt) / c²</code>，收敛更快，且可直接用于 DIoU-NMS。</li>
        <li><strong>4. CIoU（Complete IoU）</strong>：在 DIoU 基础上增加长宽比一致性惩罚项 <code>αv</code>，同时覆盖了重叠面积、中心点距离、长宽比三大几何要素，是现代 YOLO 系列的默认回归基准。</li>
      </ul>
    `,
    traps: `
      <h4>2026 面试官高频追问陷阱</h4>
      <div class="callout callout-warn">
        <strong>追问 1：</strong>既然有了 CIoU，为什么 YOLOv8/v11 还要配合 DFL（Distribution Focal Loss）一起用？
      </div>
      <p><strong>答：</strong>CIoU 衡量的是整体框的几何重叠，但真实物体的边界往往有模糊/遮挡（如半遮挡的车辆）。DFL 把边框坐标建模成一个离散概率分布，让网络对模糊边界学出更稳健的期望位置，两者互补。</p>
      <div class="callout callout-warn">
        <strong>追问 2：</strong>做小目标检测（比如航拍/工业微小缺陷）时，IoU Loss 有什么痛点？
      </div>
      <p><strong>答：</strong>小目标像素极少，偏移 1–2 个像素就会导致 IoU 剧烈暴跌，正负样本分配极不稳定。实战中常用 <strong>NWD（Normalized Wasserstein Distance）</strong> 或 <strong>MPDIoU / Wise-IoU</strong> 来缓解小目标对位置扰动的过度敏感。</p>
    `,
    code: `import numpy as np

def compute_iou(box_a, box_b):
    """box 格式: [x1, y1, x2, y2]"""
    # 1. 计算交集左上角与右下角
    inter_x1 = max(box_a[0], box_b[0])
    inter_y1 = max(box_a[1], box_b[1])
    inter_x2 = min(box_a[2], box_b[2])
    inter_y2 = min(box_a[3], box_b[3])

    # 2. 计算交集面积（不相交时截断为 0）
    inter_w = max(0.0, inter_x2 - inter_x1)
    inter_h = max(0.0, inter_y2 - inter_y1)
    inter_area = inter_w * inter_h

    # 3. 计算各自面积与并集面积
    area_a = max(0.0, box_a[2] - box_a[0]) * max(0.0, box_a[3] - box_a[1])
    area_b = max(0.0, box_b[2] - box_b[0]) * max(0.0, box_b[3] - box_b[1])
    union_area = area_a + area_b - inter_area + 1e-7

    return inter_area / union_area`
  },
  {
    id: 'nms',
    rank: 2,
    tier: 'tier1',
    tierLabel: 'Tier 1 · 必考基石',
    frequency: 96,
    unlocked: true,
    title: 'NMS 与 Soft-NMS（非极大值抑制 · 手撕 Top 1）',
    subtitle: '为什么一个物体会被画十几个框？遮挡场景下如何避免“误杀”？',
    demoHint: '拖动 IoU 阈值滑块，并切换 Hard-NMS / Soft-NMS，观察右边被遮挡行人的框是否存活',
    intuition: `
      <h4>小白秒懂：在一堆重复的候选框里“优胜劣汰”</h4>
      <p>目标检测模型看一张图时，会在同一个物体周围同时猜出 5、6 个位置差不多的框。<strong>NMS 的任务就是去重</strong>：先挑分数最高的框当“老大”保留，然后把跟老大重叠太厉害（IoU 超过阈值）的其他框全部删掉，接着在剩下的框里再挑下一个老大。</p>
      <div class="callout">
        <strong>动手试一试左侧动图：</strong>图里有两个靠得很近的人（目标 1 和 目标 2）。在 <strong>Hard-NMS</strong> 下，如果你把 IoU 阈值拉低到 <code>0.40</code> 以下，目标 2 的真实框因为和目标 1 重叠度达到 <code>0.44</code>，会被直接一刀切误杀！切换到 <strong>Soft-NMS</strong>，它的分数只是适度衰减，依然能被保留下来。
      </div>
    `,
    answer: `
      <h4>面试标准答法（流程 + 优缺点 + 演进）</h4>
      <ul>
        <li><strong>1. 标准 Hard-NMS 流程</strong>：① 按置信度从高到低排序；② 取最高分框加入输出列表；③ 计算其余框与它的 IoU，大于阈值 <code>T</code> 的直接删除；④ 重复步骤 ②③ 直到候选列表为空。</li>
        <li><strong>2. 核心痛点</strong>：① <strong>密集遮挡场景易漏检</strong>（两个真实目标重叠度高，分数略低的会被一刀切删掉）；② 阈值 <code>T</code> 极其敏感，调高出重框、调低会漏检；③ 分类置信度高不代表定位框最准。</li>
        <li><strong>3. 改进方案</strong>：
          <ul>
            <li><strong>Soft-NMS</strong>：不直接清零，而是按高斯衰减 <code>s_i = s_i · exp(-IoU² / σ)</code> 降低分数。</li>
            <li><strong>DIoU-NMS</strong>：用 DIoU 替代 IoU 判断抑制，中心点离得远的两个重叠框更不容易互相误杀。</li>
            <li><strong>2026 趋势（NMS-Free）</strong>：YOLOv10/v11 一对一双标签分配、DETR 匈牙利匹配，直接从训练端消除 NMS 后处理延迟。</li>
          </ul>
        </li>
      </ul>
    `,
    traps: `
      <h4>2026 面试官高频追问陷阱</h4>
      <div class="callout callout-warn">
        <strong>追问 1：</strong>手写 NMS 时，多类别检测（比如同时检人和车）怎么处理？
      </div>
      <p><strong>答：</strong>不能把不同类别的框混在一起做 NMS（否则人和骑着的自行车会互相删掉）。工程上最优雅的技巧是 <strong>Class Offset（类别偏移）</strong>：给每个框坐标加上 <code>class_id * max_wh</code>，把不同类别挪到互不相交的虚拟空间，只需调用一次向量化 NMS 即可完成全类别去重！</p>
      <div class="callout callout-warn">
        <strong>追问 2：</strong>NMS 的时间复杂度是多少？端侧部署时为什么经常成为瓶颈？
      </div>
      <p><strong>答：</strong>最坏情况 <code>O(N²)</code>。在端侧 NPU 上，模型推理本身可能只要 3ms，但 NMS 涉及排序和动态分支，很多 NPU 不支持，需要把几千个候选框拷回 CPU 算，造成严重的 CPU-NPU 通信与串行瓶颈——所以实战中一定要先用 <code>score_threshold</code> 过滤掉绝大部分低分框，或采用 NMS-Free 架构。</p>
    `,
    code: `import numpy as np

def nms(boxes, scores, iou_thresh=0.5):
    """
    boxes:  (N, 4) [x1, y1, x2, y2]
    scores: (N,)
    """
    x1, y1, x2, y2 = boxes[:, 0], boxes[:, 1], boxes[:, 2], boxes[:, 3]
    areas = (x2 - x1) * (y2 - y1)
    order = scores.argsort()[::-1]  # 按置信度降序

    keep = []
    while order.size > 0:
        i = order[0]
        keep.append(i)
        if order.size == 1:
            break

        # 向量化计算当前最高分框与剩余框的 IoU
        xx1 = np.maximum(x1[i], x1[order[1:]])
        yy1 = np.maximum(y1[i], y1[order[1:]])
        xx2 = np.minimum(x2[i], x2[order[1:]])
        yy2 = np.minimum(y2[i], y2[order[1:]])

        inter = np.maximum(0.0, xx2 - xx1) * np.maximum(0.0, yy2 - yy1)
        iou = inter / (areas[i] + areas[order[1:]] - inter + 1e-7)

        # 仅保留 IoU <= 阈值的框
        inds = np.where(iou <= iou_thresh)[0]
        order = order[inds + 1]

    return keep`
  },
  {
    id: 'conv2d',
    rank: 3,
    tier: 'tier1',
    tierLabel: 'Tier 1 · 必考基石',
    frequency: 93,
    unlocked: true,
    title: '2D 卷积、步长、填充与空洞卷积（Conv2D）',
    subtitle: '图像特征提取的发动机：调 Stride / Padding / Dilation 会发生什么？',
    demoHint: '拖动滑动步数或点击播放，自由切换 Stride / Padding / Dilation 看特征图尺寸和点积结果',
    intuition: `
      <h4>小白秒懂：拿着一块“特征放大镜”扫过整张图</h4>
      <p>图片在电脑里就是一张写满数字（像素亮度）的格子表。<strong>卷积核（Kernel）</strong>就像一块 3×3 的模板（比如专门找“竖直边缘”的模板），它从左上角开始一格一格往右、往下滑，每停在一个位置，就把对应格子<strong>相乘再相加</strong>，算出一个分数填进右边的输出特征图里。</p>
      <div class="callout">
        <strong>动手试一试左侧动图：</strong>
        <br/>• 把 <strong>Padding</strong> 从 0 改成 1：输入四周包上一圈 <code>0</code>，输出尺寸变回和输入一样大，边缘信息不会丢。
        <br/>• 把 <strong>Stride</strong> 从 1 改成 2：卷积核每次跨两步，输出图直接缩小一半（下采样）。
        <br/>• 把 <strong>Dilation（空洞率）</strong> 调到 2：卷积核格子之间“撑开空隙”，不增加参数量就把视野（感受野）从 3×3 扩大到了 5×5！
      </div>
    `,
    answer: `
      <h4>面试标准答法（公式 + 感受野 + 计算量）</h4>
      <ul>
        <li><strong>1. 输出尺寸万能公式</strong>：
          <br/><code>H_out = floor((H_in + 2P - D*(K - 1) - 1) / S) + 1</code>
          <br/>其中 <code>P</code> 为 Padding，<code>D</code> 为 Dilation，<code>K</code> 为卷积核大小，<code>S</code> 为 Stride。</li>
        <li><strong>2. 为什么用两个 3×3 替代一个 5×5？</strong>：① 感受野相同（都是 5×5）；② 参数量从 <code>25C²</code> 降到 <code>18C²</code>（省 28%）；③ 多了一层非线性激活（ReLU），表达能力更强。</li>
        <li><strong>3. 1×1 卷积的三大作用</strong>：跨通道信息融合、通道升维/降维（减少计算量，如 ResNet Bottleneck）、增加非线性。</li>
        <li><strong>4. Depthwise Separable Conv（深度可分离卷积）</strong>：拆成逐通道 3×3（Depthwise）+ 1×1 融合（Pointwise），计算量降至标准卷积的约 <code>1/8 ~ 1/9</code>，是端侧轻量网络（MobileNet）的基石。</li>
      </ul>
    `,
    traps: `
      <h4>2026 面试官高频追问陷阱</h4>
      <div class="callout callout-warn">
        <strong>追问 1：</strong>PyTorch/TensorRT 底层是怎么把 2D 卷积算得那么快的？直接写 4 层 for 循环行吗？
      </div>
      <p><strong>答：</strong>绝对不行！底层核心优化叫 <strong>im2col + GEMM</strong>：把卷积核滑过的每个局部窗口拉平排成矩阵的列，把卷积核拉平排成行，从而把 2D 卷积转化成 GPU 最擅长的<strong>大矩阵乘法（GEMM）</strong>，榨干 Tensor Core 算力（此外还有 Winograd 算法用于 3×3 卷积加速）。</p>
      <div class="callout callout-warn">
        <strong>追问 2：</strong>空洞卷积（Dilated Conv）有什么著名缺陷？
      </div>
      <p><strong>答：</strong><strong>网格效应（Gridding Effect）</strong>——如果连续堆叠相同空洞率（比如全是 D=2）的卷积，会有大量相邻像素从未被采样到，丢失局部连续信息。解决办法是采用锯齿状空洞率（如 HDC：D=1, 2, 3 交替）。</p>
    `,
    code: `import numpy as np

def conv2d_naive(img, kernel, stride=1, padding=0):
    """单通道 2D 卷积直观实现（面试手撕基础版）"""
    if padding > 0:
        img = np.pad(img, ((padding, padding), (padding, padding)), mode='constant')

    H, W = img.shape
    kH, kW = kernel.shape
    out_h = (H - kH) // stride + 1
    out_w = (W - kW) // stride + 1
    out = np.zeros((out_h, out_w), dtype=np.float32)

    for i in range(out_h):
        for j in range(out_w):
            patch = img[i*stride : i*stride+kH, j*stride : j*stride+kW]
            out[i, j] = np.sum(patch * kernel)
    return out`
  },
  {
    id: 'vit',
    rank: 4,
    tier: 'tier1',
    tierLabel: 'Tier 1 · 必考基石',
    frequency: 91,
    unlocked: true,
    title: 'ViT（Vision Transformer）vs CNN 核心原理',
    subtitle: '为什么 2026 年的多模态大模型全用 ViT 做“眼睛”？什么是归纳偏置？',
    demoHint: '点击下方网格中的任意色块（Patch），对比左侧 CNN 局部视野 与 右侧 ViT 全局自注意力连接',
    intuition: `
      <h4>小白秒懂：把图片切成“拼图块”当句子读</h4>
      <p>CNN 像拿手电筒一点点照亮画面（先看局部边缘，再一层层拼出耳朵、猫头）；而 <strong>ViT</strong> 直接把整张图均匀切成一块块 16×16 的小拼图（<strong>Patch</strong>），把每块拼图压扁成一个向量（就像一句话里的每个词 Token），加上位置编号（Position Embedding），一次性丢进 Transformer，让<strong>任意两块拼图直接对话（Self-Attention）</strong>！</p>
      <div class="callout">
        <strong>动手试一试左侧动图：</strong>点击画面里“猫头”所在的一个格子！
        <br/>• <strong>左侧 CNN（第1层）</strong>：只能看到紧挨着自己的 3×3 邻居，根本不知道远处还有一条猫尾巴。
        <br/>• <strong>右侧 ViT（第1层）</strong>：注意力连线瞬间跨越整张图，直接把“猫头”和远处的“猫身、猫尾”高权重关联起来！调节 <strong>聚焦度（1/τ）</strong> 可以看到注意力如何从“均匀发散”变成“精准锁定”。
      </div>
    `,
    answer: `
      <h4>面试标准答法（架构 + 归纳偏置 + 复杂度）</h4>
      <ul>
        <li><strong>1. ViT 完整链路</strong>：图像 <code>(H, W, 3)</code> → 切分为 <code>N = HW/P²</code> 个 Patch → 线性投影（Patch Embedding，本质等价于 <code>kernel=P, stride=P</code> 的卷积）→ 拼接 <code>[CLS]</code> Token + 加上位置编码 → 多层 Transformer Encoder（LN → MHSA → Residual → LN → MLP → Residual）。</li>
        <li><strong>2. 为什么 ViT 在小数据集上打不过 CNN？</strong>：因为 CNN 天生内置了强<strong>归纳偏置（Inductive Bias）</strong>——<strong>局部性（Locality）</strong>和<strong>平移等变性（Translation Equivariance）</strong>；而 ViT 几乎没有 2D 空间先验，必须靠海量数据（如 ImageNet-21k / LAION / 亿级图文对）自己把空间关系学出来，但一旦数据足够大，ViT 的 <strong>Scaling Law 上限远超 CNN</strong>。</li>
        <li><strong>3. 计算复杂度痛点</strong>：标准 Self-Attention 复杂度为 <code>O(N²·d)</code>，图像分辨率翻倍时，Patch 数量 <code>N</code> 变 4 倍，Attention 计算量直接暴涨 <strong>16 倍</strong>！</li>
      </ul>
    `,
    traps: `
      <h4>2026 面试官高频追问陷阱</h4>
      <div class="callout callout-warn">
        <strong>追问 1：</strong>既然 ViT 的复杂度是 O(N²)，现在 2026 年的 Qwen-VL / InternVL 怎么处理 4K 高清图而不爆显存？
      </div>
      <p><strong>答：</strong>三大主流方案：① <strong>动态分辨率切片（AnyRes / Dynamic High-Res）</strong>：把大图切成若干标准子图 + 1 张缩略全景图，配合 2D-RoPE（旋转位置编码）支持任意长宽比；② <strong>Token 压缩/合并（Pixel Shuffle / Patch Merger）</strong>：把相邻 2×2 的视觉 Token 拼成 1 个再送入 LLM，Token 数直降 75%；③ <strong>FlashAttention / 窗口注意力（Swin/Window Attn）</strong> 降低显存占用。</p>
      <div class="callout callout-warn">
        <strong>追问 2：</strong>ViT 里用的是 LayerNorm 还是 BatchNorm？为什么？
      </div>
      <p><strong>答：</strong>用 <strong>LayerNorm（或 RMSNorm）</strong>。因为视觉 Token 序列在不同图片、不同动态分辨率下长度会变化，且大模型训练常面临小 Batch Size，BatchNorm 依赖 Batch 内统计量会剧烈抖动；LayerNorm 在单个 Token 的特征维度独立归一化，稳定且与 Batch 大小无关。</p>
    `,
    code: `import torch
import torch.nn as nn

class PatchEmbedding(nn.Module):
    """用单层 Stride=patch_size 的卷积优雅实现 ViT Patch 切分"""
    def __init__(self, img_size=224, patch_size=16, in_chans=3, embed_dim=768):
        super().__init__()
        self.proj = nn.Conv2d(in_chans, embed_dim, kernel_size=patch_size, stride=patch_size)
        num_patches = (img_size // patch_size) ** 2
        self.cls_token = nn.Parameter(torch.zeros(1, 1, embed_dim))
        self.pos_embed = nn.Parameter(torch.zeros(1, num_patches + 1, embed_dim))

    def forward(self, x):
        # x: [B, 3, 224, 224] -> [B, 768, 14, 14] -> [B, 196, 768]
        x = self.proj(x).flatten(2).transpose(1, 2)
        cls = self.cls_token.expand(x.size(0), -1, -1)
        x = torch.cat([cls, x], dim=1)  # [B, 197, 768]
        return x + self.pos_embed`
  },

  {
    id: 'clip',
    rank: 5,
    tier: 'tier2',
    tierLabel: 'Tier 2 · 2026 多模态核心',
    frequency: 89,
    unlocked: true,
    title: 'CLIP 图文对比学习与 InfoNCE（含伪负样本追问）',
    subtitle: '双塔架构如何打通图像与文本空间？如何实现 Zero-shot 零样本识别？',
    demoHint: '拖动温度系数 τ，或点击开启“伪负样本干扰”，观察 4×4 图文匹配概率矩阵变化',
    intuition: `
      <h4>小白秒懂：把图片和文字翻译到同一本“共同词典”里</h4>
      <p>以前训练图像分类，只能死板地告诉模型“0是猫、1是狗”，遇到没教过的“羊驼”就抓瞎。<strong>CLIP</strong> 用两个编码器（一个看图、一个读字），把图片和文字都变成同一维度的向量。训练目标极其简单：<strong>配对的图和文拉近（对角线变绿），不配对的推远！</strong></p>
      <div class="callout">
        <strong>动手试一试左侧动图：</strong>
        <br/>• 拖动<strong>温度系数 τ</strong>：τ 越小（如 0.05），模型对高分项越苛刻，对角线概率迅速拉满；τ 太大则分布扁平、学不到区分度。
        <br/>• 点击<strong>“开启伪负样本干扰”</strong>：如果同一个 Batch 里混进了两张都是橘猫的图，InfoNCE 会强行把它们互相推远，导致红框冲突、Loss 飙升！
      </div>
    `,
    answer: `
      <h4>面试标准答法（双塔 + 对称 InfoNCE + Zero-shot）</h4>
      <ul>
        <li><strong>1. 双塔架构</strong>：Vision Encoder（ViT/ResNet）提取图像特征 <code>I</code>，Text Encoder（Transformer）提取文本特征 <code>T</code>，L2 归一化后计算余弦相似度矩阵 <code>S = (I · Tᵀ) / τ</code>（形状 <code>N×N</code>）。</li>
        <li><strong>2. 对称 InfoNCE Loss</strong>：对矩阵按行（图找文）和按列（文找图）分别算交叉熵损失，标签都是对角线 <code>[0, 1, ..., N-1]</code>，最后取两者平均。</li>
        <li><strong>3. 零样本分类（Zero-shot）</strong>：把所有候选类别套进提示词模板（如 <code>"a photo of a {class}"</code>）算好文本向量，推理时把新图片向量和这些文本向量算余弦相似度，最高分即为预测类别！</li>
      </ul>
    `,
    traps: `
      <h4>2026 面试官高频追问陷阱</h4>
      <div class="callout callout-warn">
        <strong>追问 1（2026 最高频）：</strong>同一个 Batch 里混入高度相似图片（如视频连续帧）造成“伪负样本”怎么办？
      </div>
      <p><strong>答：</strong>① <strong>数据层</strong>：采样前用感知哈希（pHash）或特征聚类做语义去重，确保同一视频/聚类不进同一个 Batch；② <strong>Loss 层</strong>：用 <strong>SigLIP</strong>（把 Softmax 换成逐对独立的 Sigmoid 二分类损失，摆脱大 Batch 强依赖）或软标签蒸馏（Soft Targets）缓解误伤。</p>
      <div class="callout callout-warn">
        <strong>追问 2：</strong>CLIP 的可学习温度系数 τ 为什么要做裁剪（clamp）？
      </div>
      <p><strong>答：</strong>防止 <code>1/τ</code> 过大（CLIP 官方限制 <code>1/τ ≤ 100</code>），否则 Softmax 指数爆炸导致梯度不稳定、训练直接崩掉。</p>
    `,
    code: `import torch
import torch.nn.functional as F

def clip_loss(img_emb, txt_emb, logit_scale):
    """对称 InfoNCE 损失核心实现"""
    img_emb = F.normalize(img_emb, dim=-1)
    txt_emb = F.normalize(txt_emb, dim=-1)

    # 相似度矩阵 [B, B]
    logits = logit_scale.exp().clamp(max=100.0) * (img_emb @ txt_emb.T)
    labels = torch.arange(logits.size(0), device=logits.device)

    loss_i2t = F.cross_entropy(logits, labels)
    loss_t2i = F.cross_entropy(logits.T, labels)
    return (loss_i2t + loss_t2i) / 2`
  },
  {
    id: 'vlm',
    rank: 6,
    tier: 'tier2',
    tierLabel: 'Tier 2 · 2026 多模态核心',
    frequency: 87,
    unlocked: true,
    title: '多模态大模型 VLM 架构（LLaVA / Qwen-VL）',
    subtitle: 'ViT 图像特征怎么喂给 LLM？MLP Projector vs Q-Former 与动态分辨率',
    demoHint: '拖动输入分辨率，再切换“2×2 Token 合并”，直观感受视觉 Token 与显存/延迟暴涨',
    intuition: `
      <h4>小白秒懂：怎么给大语言模型装上一双“高清眼睛”？</h4>
      <p>大语言模型（LLM）只认识文字 Token。要让它看懂图片，标准三段式做法是：<strong>ViT 眼睛</strong>把图切成一堆视觉向量 → <strong>连接器（Projector）</strong>把视觉向量翻译成 LLM 听得懂的维度 → 和文字拼在一起送进 <strong>LLM 大脑</strong>回答问题。</p>
      <div class="callout">
        <strong>动手试一试左侧动图：</strong>把分辨率从 <code>224×224</code> 一路拉到 <code>1120×1120</code>！你会看到 Visual Token 瞬间暴涨到 <strong>6400 个</strong>，Attention 计算量暴增 <strong>625 倍</strong>！再点一下 <strong>“2×2 Token 合并”</strong>，Token 数直降 75%，算力压力瞬间跌了 16 倍——这就是 Qwen-VL / InternVL 流畅看高清图的秘诀。
      </div>
    `,
    answer: `
      <h4>面试标准答法（三段式架构 + 对齐连接器 + 高清方案）</h4>
      <ul>
        <li><strong>1. 连接器选型对比</strong>：
          <ul>
            <li><strong>MLP Projector（LLaVA 路线）</strong>：两层线性层+GELU，保留全部空间细节、适合 OCR/定位，但高分辨率下 Token 数过多。</li>
            <li><strong>Q-Former（BLIP-2 路线）</strong>：用固定数量（如 32/64 个）可学习 Query 做 Cross-Attention 压缩视觉特征，省算力但容易丢失细粒度文字/小物体。</li>
            <li><strong>2026 主流折中（Pixel Shuffle / Patch Merger）</strong>：把相邻 2×2 的视觉 Token 在通道维拼接后再过 MLP，兼顾空间细节与 4 倍 Token 压缩。</li>
          </ul>
        </li>
        <li><strong>2. 动态分辨率（AnyRes / NaViT）</strong>：支持原生任意长宽比输入（不强行压扁成正方形），配合 2D-RoPE 位置编码大幅提升文档 OCR 与图表解析精度。</li>
      </ul>
    `,
    traps: `
      <h4>2026 面试官高频追问陷阱</h4>
      <div class="callout callout-warn">
        <strong>追问 1：</strong>为什么不能直接用冻结的 CLIP 特征直接做 OCR 或精准框定位（Grounding）？
      </div>
      <p><strong>答：</strong>CLIP 预训练目标只对齐整图全局语义，会丢弃大量细粒度空间位置和文字笔画信息。因此 2026 年的 VLM 训练通常会在中后期<strong>解冻 ViT 编码器</strong>，并混入海量 OCR、图表解析与 Bounding Box 坐标交织数据联合微调。</p>
    `,
    code: `import torch
import torch.nn as nn

class PatchMerger2x2(nn.Module):
    """2026 VLM 常用的 2x2 视觉 Token 压缩连接器（减少 75% Token）"""
    def __init__(self, vit_dim=1024, llm_dim=4096):
        super().__init__()
        self.mlp = nn.Sequential(
            nn.Linear(vit_dim * 4, llm_dim),
            nn.GELU(),
            nn.Linear(llm_dim, llm_dim)
        )

    def forward(self, x, H, W):
        # x: [B, H*W, C] -> 合并相邻 2x2 patch -> [B, (H/2)*(W/2), 4C]
        B, _, C = x.shape
        x = x.view(B, H // 2, 2, W // 2, 2, C)
        x = x.permute(0, 1, 3, 2, 4, 5).reshape(B, (H // 2) * (W // 2), C * 4)
        return self.mlp(x)`
  },
  {
    id: 'detector',
    rank: 7,
    tier: 'tier2',
    tierLabel: 'Tier 2 · 2026 检测演进',
    frequency: 84,
    unlocked: true,
    title: '现代目标检测演进（YOLO Anchor-free vs DETR）',
    subtitle: '解耦头、动态正样本分配（TAL）与 DETR 端到端匈牙利二分匹配',
    demoHint: '点击切换 3 种检测范式，直观对比密铺锚框、中心点预测与 DETR 一对一匹配',
    intuition: `
      <h4>小白秒懂：找物体的 3 代思路进化</h4>
      <ul>
        <li><strong>第 1 代（Anchor-based）</strong>：在画面每个格子提前画好一堆不同高矮胖瘦的“预设模板框（Anchor）”，再去微调它们——框太多太乱，最后必须靠 NMS 删重框。</li>
        <li><strong>第 2 代（YOLO Anchor-free）</strong>：扔掉预设框！直接预测目标中心点到上下左右 4 条边的距离 <code>(l, t, r, b)</code>，简单利落。</li>
        <li><strong>第 3 代（DETR 端到端）</strong>：派 100 个“侦探（Object Queries）”去图里找东西，用<strong>匈牙利算法</strong>规定每个真实物体只能认领 1 个侦探，天然不重框，直接告别 NMS！</li>
      </ul>
    `,
    answer: `
      <h4>面试标准答法（工业选型对比）</h4>
      <ul>
        <li><strong>1. YOLO 现代核心升级（v8 / v10 / v11）</strong>：① <strong>Anchor-free + DFL</strong> 减少超参；② <strong>解耦头（Decoupled Head）</strong>分离分类与定位特征冲突；③ <strong>Task-Aligned Assigner（TAL）</strong>按分类分与 IoU 的乘积动态选正样本；④ <strong>双标签分配（One-to-Many + One-to-One）</strong>实现端到端无 NMS 推理。</li>
        <li><strong>2. DETR 体系（RT-DETR / D-FINE）</strong>：用 Transformer 全局交互 + 匈牙利二分匹配消除 NMS，在密集遮挡场景表现更稳；但训练初期收敛慢，靠去噪训练（DN-DETR）和混合编码器大幅提速。</li>
        <li><strong>3. 工业落地怎么选？</strong>：极低算力端侧/MCU 首选轻量化 YOLO；中高端 GPU/Orin 且遮挡严重、追求无 NMS 稳定延迟时，RT-DETR / D-FINE 极具优势。</li>
      </ul>
    `,
    traps: `
      <h4>2026 面试官高频追问陷阱</h4>
      <div class="callout callout-warn">
        <strong>追问 1：</strong>为什么 YOLOX 之后大家都要把检测头改成“解耦头（Decoupled Head）”？
      </div>
      <p><strong>答：</strong>分类任务关注物体<strong>最具辨识度的局部语义</strong>（比如猫的脸），而定位回归关注物体的<strong>四条外边界</strong>。两者共用一个卷积头会导致特征打架；拆成两个分支后收敛速度更快、mAP 稳定涨 1–2 个点。</p>
    `,
    code: `# 现代检测核心概念对比（伪代码梳理）
# 1. Task-Aligned Assigner 动态打分公式（YOLO）
# t = s^alpha * u^beta   (s: 分类置信度, u: 预测框与真值框 IoU)

# 2. DETR 匈牙利匹配代价矩阵（scipy.optimize.linear_sum_assignment）
from scipy.optimize import linear_sum_assignment
import numpy as np

# cost_matrix[i, j]: 第 i 个 Query 匹配第 j 个真实框的总代价（分类+L1+GIoU）
cost_matrix = np.array([
    [0.12, 0.91],  # Query 0 极度匹配目标 0
    [0.88, 0.85],  # Query 1 背景
    [0.95, 0.15],  # Query 2 极度匹配目标 1
])
q_idx, gt_idx = linear_sum_assignment(cost_matrix)
print("最优一对一匹配:", list(zip(q_idx, gt_idx)))  # [(0, 0), (2, 1)]`
  },
  {
    id: 'diffusion',
    rank: 8,
    tier: 'tier2',
    tierLabel: 'Tier 2 · 2026 生成式核心',
    frequency: 82,
    unlocked: true,
    title: 'Diffusion 扩散模型、DiT 与 Flow Matching',
    subtitle: '前向加噪与反向预测噪声，为什么 2026 年都在转向 DiT + Flow Matching？',
    demoHint: '拖动时间步 t 或点击“播放反向去噪”，对比 DDPM 弯路与 Flow Matching 直线路径',
    intuition: `
      <h4>小白秒懂：学会“把雪花噪点一点点擦成高清画”</h4>
      <p>扩散模型训练分两步：① <strong>前向加噪</strong>（无需学习）：给一张清晰图一点点撒高斯雪花噪声，直到第 1000 步变成纯雪花；② <strong>反向去噪</strong>（神经网络学习）：训练模型看一眼带噪图，猜出里面混了多少噪声并把它减掉。推理时从纯雪花出发，一步步减噪声就能凭空画图！</p>
      <div class="callout">
        <strong>动手试一试左侧动图：</strong>点击 <strong>“▶ 播放反向去噪”</strong>，然后切换 <strong>Flow Matching</strong>！传统 DDPM 走的是弯弯曲曲的概率路径，每步只能迈一小步（需要 50 步）；而 Flow Matching 直接学一条从噪声指向图像的<strong>笔直速度场直线</strong>，4–8 步就能一步到位！
      </div>
    `,
    answer: `
      <h4>面试标准答法（DDPM → LDM → DiT + Flow Matching）</h4>
      <ul>
        <li><strong>1. 网络预测目标</strong>：DDPM 预测噪声 <code>ε</code>，后续演进出预测速度 <code>v-prediction</code> 和 Flow Matching 的向量场 <code>v_t = x_1 - x_0</code>（训练更稳、采样步数极少）。</li>
        <li><strong>2. Latent Diffusion（隐空间扩散）</strong>：直接在像素空间扩散算力爆炸，因此先用 VAE 把图像压缩 8 倍到隐空间（Latent Space）再做扩散去噪。</li>
        <li><strong>3. 为什么 2026 年全面从 U-Net 转向 DiT（Diffusion Transformer）？</strong>：U-Net 的卷积结构在超大参数、高分辨率图和长视频时空建模上 Scaling Law 遇到瓶颈；DiT 把潜特征切 Patch 进 Transformer（配合 AdaLN-Zero 注入时间步与文本条件），扩展性与多模态统一能力远超 U-Net（如 Flux、Sora、SD3 同源路线）。</li>
      </ul>
    `,
    traps: `
      <h4>2026 面试官高频追问陷阱</h4>
      <div class="callout callout-warn">
        <strong>追问 1：</strong>CFG（Classifier-Free Guidance）的公式是什么？调太大有什么副作用？
      </div>
      <p><strong>答：</strong>公式为 <code>ε_hat = ε_uncond + w · (ε_cond - ε_uncond)</code>（其中 <code>w > 1</code>）。它把输出推向更贴合文本提示词的方向；但 <code>w</code> 调太大会导致<strong>色彩过饱和、画面僵硬失真、多样性骤降</strong>。</p>
    `,
    code: `import torch

def flow_matching_loss(model, x0_clean, cond):
    """2026 主流 Rectified Flow / Flow Matching 极简训练损失"""
    B = x0_clean.size(0)
    t = torch.rand(B, 1, 1, 1, device=x0_clean.device)  # 随机采样 t ∈ [0, 1]
    x1_noise = torch.randn_like(x0_clean)              # 纯高斯噪声

    # 直线线性插值：x_t = (1 - t) * x0 + t * x1
    xt = (1.0 - t) * x0_clean + t * x1_noise
    target_velocity = x1_noise - x0_clean              # 恒定直线速度场

    pred_velocity = model(xt, t.squeeze(), cond)
    return ((pred_velocity - target_velocity) ** 2).mean()`
  },
  {
    id: 'quantization',
    rank: 9,
    tier: 'tier3',
    tierLabel: 'Tier 3 · 工程量化算账',
    frequency: 79,
    unlocked: true,
    title: '模型量化（PTQ vs QAT、INT8/INT4、Scale & Zero-Point）',
    subtitle: '对称/非对称量化怎么算？离群值（Outliers）为什么会摧毁量化精度？',
    demoHint: '切换 INT8/INT4，点击“注入离群值 Outlier”，再拖动截断阈值 Clip 观察量化误差',
    intuition: `
      <h4>小白秒懂：把“高精度尺子”换成“刻度更粗的轻量尺子”</h4>
      <p>模型训练好后，里面的权重都是 32 位小数（FP32，占 4 字节）。部署到手机/车机/显卡省显存时，我们把这些小数映射到 8 位甚至 4 位整数（INT8 显存直降 4 倍、INT4 直降 8 倍，推理快 2–4 倍）。</p>
      <div class="callout">
        <strong>动手试一试左侧动图：</strong>切换到 <strong>INT4</strong>（只有 15 个刻度），然后点 <strong>“注入离群值 Outlier (=9.5)”</strong>！你会发现仅仅多了一个极端大数，就把整把尺子拉得太长，原本集中在 [-2, +2] 里的几十个正常权重全挤在 0 附近，误差暴涨！把 <strong>Clip 截断阈值</strong>往回调到 <code>3.0</code>，牺牲这 1 个离群值就能瞬间救回 99% 的正常权重精度。
      </div>
    `,
    answer: `
      <h4>面试标准答法（公式 + PTQ/QAT + 大模型量化）</h4>
      <ul>
        <li><strong>1. 量化公式</strong>：<code>q = round(x / S) + Z</code>，反量化 <code>x̂ = S · (q - Z)</code>。其中 <code>S</code> 是缩放因子（Scale），<code>Z</code> 是零点偏移（Zero-Point）。</li>
        <li><strong>2. 对称 vs 非对称</strong>：权重分布基本关于 0 对称，常用<strong>对称量化（Z=0）</strong>计算更省；激活值经 ReLU/SiLU 后分布不对称，常用<strong>非对称量化</strong>避免浪费一半刻度。</li>
        <li><strong>3. PTQ vs QAT</strong>：
          <ul>
            <li><strong>PTQ（训练后量化）</strong>：只需几百张无标注校准图，几分钟搞定，但 INT4 下掉点明显。</li>
            <li><strong>QAT（量化感知训练）</strong>：训练时插入伪量化节点（FakeQuant + STE 直通估计器），精度几乎无损，但训练成本高。</li>
          </ul>
        </li>
        <li><strong>4. 2026 大模型/VLM 量化</strong>：针对激活离群值，常用 <strong>SmoothQuant（W8A8）</strong> 把激活难度平滑迁移给权重，或 <strong>AWQ / GPTQ（W4A16）</strong> 保护关键 salient 通道。</li>
      </ul>
    `,
    traps: `
      <h4>2026 面试官高频追问陷阱</h4>
      <div class="callout callout-warn">
        <strong>追问 1：</strong>QAT 里的取整函数 <code>round()</code> 导数处处为 0，反向传播怎么算梯度？
      </div>
      <p><strong>答：</strong>用 <strong>STE（Straight-Through Estimator，直通估计器）</strong>：前向传播照常做 <code>round()</code> 模拟量化误差，反向传播时直接把截断区间内的导数近似当成 <code>1</code> 原样透传回去更新 FP32 潜权重。</p>
    `,
    code: `import numpy as np

def symmetric_quantize_int8(x, clip_val=None):
    """对称 INT8 量化与反量化手撕模板"""
    max_abs = float(np.max(np.abs(x))) if clip_val is None else clip_val
    scale = max_abs / 127.0 + 1e-8
    q = np.clip(np.round(x / scale), -127, 127).astype(np.int8)
    deq = q.astype(np.float32) * scale
    return q, scale, deq`
  },
  {
    id: 'bf16',
    rank: 10,
    tier: 'tier3',
    tierLabel: 'Tier 3 · 工程训练优化',
    frequency: 76,
    unlocked: true,
    title: '混合精度训练（FP16 vs BF16）与 FlashAttention',
    subtitle: '为什么大模型训练宁选 BF16 不选 FP16？FlashAttention 怎么省显存？',
    demoHint: '拖动数值数量级，或点击“上溢/下溢测试”，直观对比 FP16 与 BF16 的抗崩溃能力',
    intuition: `
      <h4>小白秒懂：同样是 16 位，为什么 BF16 是大模型训练的救星？</h4>
      <p>浮点数由两部分决定：<strong>指数位</strong>决定能表示多大/多小的范围，<strong>尾数位</strong>决定小数点后能写多精细。深度神经网络其实对小数精细度不敏感，但极其怕梯度算着算着爆表（变成 NaN）或归零！</p>
      <div class="callout">
        <strong>动手试一试左侧动图：</strong>点 <strong>“超大激活（上溢测试）”</strong>：FP16 只有 5 位指数，最大只能表示 <code>65,504</code>，一超过立刻爆成 <code>Inf/NaN</code>；而 <strong>BF16</strong> 砍掉 3 位尾数换来了和 FP32 一模一样的 <strong>8 位指数</strong>，不用写复杂的 Loss Scaling 也能稳稳训练！
      </div>
    `,
    answer: `
      <h4>面试标准答法（BF16 + FlashAttention 两大考点）</h4>
      <ul>
        <li><strong>1. FP16 vs BF16 本质区别</strong>：FP16（1+5+10）动态范围窄，训练时必须配动态 <code>GradScaler</code>（Loss Scaling）防下溢；BF16（1+8+7）动态范围与 FP32 完全一致，几乎不会上溢/下溢，已成为 Ampere/Hopper/Blackwell 架构训练多模态大模型的标配。</li>
        <li><strong>2. 混合精度为何还要保留 FP32 主权重？</strong>：更新量 <code>lr * grad</code> 往往极小，直接加到 BF16/FP16 权重上会被舍入吃掉（大数吃小数），因此优化器状态与 Master Weights 保持 FP32。</li>
        <li><strong>3. FlashAttention 加速与省显存原理</strong>：不改变任何数学结果（Exact Attention），核心是<strong>IO 感知分块（Tiling）</strong>——把 Q/K/V 切小块放进 GPU 极快的片上 <strong>SRAM</strong>，配合 <strong>Online Softmax</strong> 一次性算出结果，避免把巨大的 <code>N×N</code> 注意力矩阵反复读写到慢速显存 <strong>HBM</strong>，显存占用从 <code>O(N²)</code> 直降到 <code>O(N)</code>！</li>
      </ul>
    `,
    traps: `
      <h4>2026 面试官高频追问陷阱</h4>
      <div class="callout callout-warn">
        <strong>追问 1：</strong>既然 FlashAttention 已经省了前向的 N×N 矩阵显存，反向传播需要注意力矩阵时怎么办？
      </div>
      <p><strong>答：</strong><strong>重计算（Recomputation）</strong>！前向只存极小的 Softmax 归一化统计量（行最大值 m 与指数和 l），反向传播时把 Q/K/V 分块重新读进 SRAM 现算一遍注意力权重。因为 GPU 算力远大于 HBM 带宽，多算一遍反而比读写 HBM 快得多！</p>
    `,
    code: `import torch

# PyTorch 2026 标准 BF16 混合精度训练模板（无需 GradScaler！）
model = model.cuda()
optimizer = torch.optim.AdamW(model.parameters(), lr=1e-4)

for images, targets in dataloader:
    optimizer.zero_grad(set_to_none=True)
    # 自动将矩阵乘/卷积转为 BF16，Softmax/Norm 等保持 FP32
    with torch.amp.autocast(device_type='cuda', dtype=torch.bfloat16):
        loss = model(images.cuda(), targets.cuda())
    loss.backward()
    optimizer.step()`
  },
  {
    id: 'bilinear',
    rank: 11,
    tier: 'tier3',
    tierLabel: 'Tier 3 · 视觉高频手撕',
    frequency: 73,
    unlocked: true,
    title: '双线性插值、RoI Align 与 SAM 交互分割',
    subtitle: '图像缩放与特征对齐为什么不能直接取整？手撕双线性插值必考点',
    demoHint: '拖动方框里的黑色采样点 P，实时观察 4 个对角面积权重与最近邻取整的误差对比',
    intuition: `
      <h4>小白秒懂：怎么猜出“两个像素格中间”的颜色值？</h4>
      <p>当你把图片放大、旋转，或者把检测框映射到缩小了 16 倍的特征图上时，坐标经常出现小数（比如 <code>x = 3.35, y = 5.40</code>）。如果粗暴地四舍五入取整（最近邻 / RoI Pooling），画面会出现锯齿和明显的位置偏移！</p>
      <div class="callout">
        <strong>动手试一试左侧动图：</strong>用鼠标拖动黑点 P 靠近左上角 <code>Q11</code>！你会发现它<strong>右下角对角矩形的面积</strong>变得最大——<strong>双线性插值</strong>就是用“对角面积”当作权重，把周围 4 个整数像素平滑混合，既没有锯齿，又完全可导！
      </div>
    `,
    answer: `
      <h4>面试标准答法（双线性公式 + RoI Align + SAM）</h4>
      <ul>
        <li><strong>1. 双线性插值公式</strong>：设采样点相对左上角偏移为 <code>u ∈ [0,1], v ∈ [0,1]</code>，则：
          <br/><code>f(u, v) = (1-u)(1-v)·Q11 + u(1-v)·Q21 + (1-u)v·Q12 + uv·Q22</code></li>
        <li><strong>2. RoI Pooling vs RoI Align</strong>：RoI Pooling 做了两次量化取整（映射框坐标取整 + 划分网格取整），对像素级分割（Mask R-CNN）造成严重错位；<strong>RoI Align</strong> 全程保留浮点坐标，用<strong>双线性插值</strong>在每个子网格采 4 个点再取均值/最大值，彻底消除量化误差。</li>
        <li><strong>3. SAM（Segment Anything）2026 考点</strong>：Image Encoder（重，只跑 1 次）+ Prompt Encoder（点/框/掩码）+ 轻量 Mask Decoder（毫秒级实时交互）；视频版 SAM 2 加入记忆库（Memory Bank）实现跨帧目标追踪分割。</li>
      </ul>
    `,
    traps: `
      <h4>2026 面试官高频追问陷阱</h4>
      <div class="callout callout-warn">
        <strong>追问 1：</strong>PyTorch 的 <code>F.interpolate(..., align_corners=True/False)</code> 有什么区别？为什么常引发部署精度对齐 Bug？
      </div>
      <p><strong>答：</strong><code>align_corners=True</code> 把像素看作无面积的网格交点，四个角点严格对齐；<code>align_corners=False</code> 把像素看作小方块，按像素中心对齐（OpenCV 默认逻辑）。如果训练时和 TensorRT/OpenCV 推理时设置不一致，会导致半个像素的整体平移错位，小目标 mAP 直接掉点！</p>
    `,
    code: `import numpy as np

def bilinear_sample(img, x, y):
    """手撕单点双线性插值（含边界保护）"""
    H, W = img.shape[:2]
    x0 = int(np.floor(x))
    y0 = int(np.floor(y))
    x1 = min(x0 + 1, W - 1)
    y1 = min(y0 + 1, H - 1)
    x0 = max(0, min(x0, W - 1))
    y0 = max(0, min(y0, H - 1))

    u, v = x - x0, y - y0
    return (
        (1 - u) * (1 - v) * img[y0, x0] +
        u       * (1 - v) * img[y0, x1] +
        (1 - u) * v       * img[y1, x0] +
        u       * v       * img[y1, x1]
    )`
  },
  {
    id: 'sysdesign',
    rank: 12,
    tier: 'tier3',
    tierLabel: 'Tier 3 · 压轴系统设计',
    frequency: 70,
    unlocked: true,
    title: 'VLM 幻觉治理与端云协同视觉系统设计（ROI 算账）',
    subtitle: '工业质检 OOD 未知缺陷怎么兜底？边缘 YOLO + 云端 VLM 如何算成本账？',
    demoHint: '拖动端侧置信度路由阈值，实时算清平均延迟、未知缺陷拦截率与每日 10 万帧云端成本',
    intuition: `
      <h4>小白秒懂：面试官最爱听的“既要快、又要准、还要省钱”架构</h4>
      <p>2026 年的真实工业落地里，不可能把产线上每秒 30 帧高清图全发给昂贵的云端大模型（VLM）——延迟高到产线停摆、API 费能把公司刷破产。正确架构是<strong>“端云协同分级路由”</strong>：80% 简单明确的画面由本地几毫秒、0 成本的 <strong>INT8 YOLO</strong> 直接搞定；只有端侧拿不准（低置信度/没见过的 OOD 异常）的 15%–20% 疑难帧，才发给云端 VLM 复核！</p>
      <div class="callout">
        <strong>动手试一试左侧动图：</strong>拖动置信度路由阈值滑块！看看阈值设太高（比如 0.96）时云端成本怎么暴涨，设太低（0.35）时未知缺陷拦截率怎么暴跌，找到 <strong>0.72–0.80</strong> 之间的黄金 ROI 区间！
      </div>
    `,
    answer: `
      <h4>面试标准答法（四大核心维度闭环）</h4>
      <ul>
        <li><strong>1. 端云分级路由（Cascade Architecture）</strong>：端侧部署量化后的轻量 YOLO/检测模型（<10ms），设定不确定性/置信度阈值，低置信度或 OOD 样本异步路由至云端 VLM 复核。</li>
        <li><strong>2. 数据飞轮（Active Learning / Data Flywheel）</strong>：云端 VLM 复核出的高价值疑难样本与新缺陷，经人工抽检后自动回流训练集，定期蒸馏微调端侧小模型——越跑越准、云端调用率逐月下降！</li>
        <li><strong>3. VLM 幻觉治理三板斧</strong>：① 强制输出结构化 JSON + Bounding Box 坐标（Grounding 校验，框不出来的不信）；② 拒答机制与反事实负样本微调；③ 引入视觉 DPO / GRPO 对齐训练。</li>
        <li><strong>4. 工程 ROI 指标</strong>：回答时主动量化 <strong>吞吐 FPS、P99 延迟、漏检率（Recall）、过杀率（False Alarm）与单万次调用成本</strong>，直接拉开与纯调包选手的差距。</li>
      </ul>
    `,
    traps: `
      <h4>2026 面试官高频追问陷阱</h4>
      <div class="callout callout-warn">
        <strong>追问 1：</strong>如果端侧模型“盲目自信”（把一个从未见过的新缺陷以 0.95 的高置信度误判为正常品），置信度阈值路由失效了怎么办？
      </div>
      <p><strong>答：</strong>这就是经典的 <strong>OOD（Out-of-Distribution）过度自信问题</strong>！解决办法不能只看 Softmax 最大值，而要结合：① <strong>特征空间距离检测</strong>（计算当前图特征与正常样本聚类中心的 Mahalanobis 距离 / 余弦距离，距离异常直接判 OOD 送云端）；② <strong>每日随机 1%–2% 抽检盲送云端 VLM 审计</strong>，兜底监控数据分布漂移（Data Drift）。</p>
    `,
    code: `# 端云协同路由 + 数据飞轮极简伪代码
def inspect_frame(frame, edge_yolo, cloud_vlm, conf_thresh=0.75, ood_thresh=0.65):
    pred = edge_yolo.infer(frame)  # 4ms 本地 INT8 推理

    # 满足任一条件即触发云端 VLM 复核：低置信度 OR 特征距离异常(OOD)
    if pred.confidence < conf_thresh or pred.feature_sim < ood_thresh:
        vlm_result = cloud_vlm.verify_with_bbox(frame)
        log_to_data_flywheel(frame, vlm_result)  # 沉淀高价值样本用于下周微调端侧模型
        return vlm_result

    return pred`
  }
];
