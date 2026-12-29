# SmartVision · 30 天零基础图像算法实战项目

欢迎来到你的第 1 个图像算法工程师端到端实战项目！本目录与网页 `docs/index.html` 顶栏的 **「30天实战项目」** 面板一一对应。

---

## 第 0 步：免费软件与 NVIDIA 独显环境搭建（Day 1）

### 1. 安装 3 个免费软件
1. **VS Code**（代码编辑器）：https://code.visualstudio.com/
2. **Git**（上传 GitHub 必备）：https://git-scm.com/downloads
3. **Miniconda**（独立 Python 环境管理）：https://docs.anaconda.com/miniconda/

### 2. 创建独立 Python 环境并安装 GPU 版 PyTorch
打开 **Anaconda Prompt (Miniconda3)** 或 PowerShell，先查一下显卡驱动支持的 CUDA 版本：

```powershell
nvidia-smi
```

然后创建一个干净的 `smartvision` 环境并安装基础库（以 CUDA 12.4 为例；如果你驱动版本较低可换 `cu121`）：

```powershell
conda create -n smartvision python=3.10 -y
conda activate smartvision
pip install torch torchvision --index-url https://download.pytorch.org/whl/cu124
pip install numpy opencv-python matplotlib
```

### 3. 验证显卡是否就绪
```powershell
python -c "import torch; print('CUDA可用:', torch.cuda.is_available(), '显卡:', torch.cuda.get_device_name(0))"
```
看到 `CUDA可用: True` 和你的 NVIDIA 显卡型号，环境就彻底搞定了！

---

## 第 1 周任务怎么玩（Day 2 – Day 7）
1. 打开网页 `docs/index.html`，点顶栏 **「30天实战项目」** 查看 Week 1 任务。
2. 先点旁边的 **「#01 IoU 变体 ↗」** 拖动交互动图理解原理。
3. 再回到 VS Code 打开 `week1_ops/task01_iou.py`，补全标有 `# TODO` 的代码。
4. 运行自测：
   ```powershell
   python week1_ops/task01_iou.py
   ```
   看到 `🎉 恭喜通关` 后，去网页勾掉打卡框，再继续 `task02_nms.py`！遇到任何卡壳直接把报错发给我。
