"""
SmartVision · Week 1 · Task 01：从零手撕 IoU（交并比）
------------------------------------------------------------
学习目标：
1. 结合网页 #01 IoU 交互动图，彻底掌握检测框 [x1, y1, x2, y2] 坐标计算
2. 亲手实现 compute_iou，并通过下方的自动测试（含不相交、完全重合、包含关系）

运行方式：
    python smartvision-project/week1_ops/task01_iou.py
"""


def compute_iou(box_a: list[float], box_b: list[float]) -> float:
    """
    计算两个矩形框的交并比 (IoU)。
    box 格式: [x1, y1, x2, y2]，其中 (x1, y1) 是左上角，(x2, y2) 是右下角。
    """
    # TODO 1: 计算交集矩形的左上角 (inter_x1, inter_y1) 和右下角 (inter_x2, inter_y2)
    # 提示：左上角取两个框的 max，右下角取两个框的 min
    inter_x1 = 0.0
    inter_y1 = 0.0
    inter_x2 = 0.0
    inter_y2 = 0.0

    # TODO 2: 计算交集的宽、高和面积
    # 提示：当两框不相交时，inter_x2 - inter_x1 会是负数，记得用 max(0.0, ...) 截断！
    inter_w = 0.0
    inter_h = 0.0
    inter_area = 0.0

    # TODO 3: 分别计算 box_a 面积、box_b 面积，以及并集面积 union_area
    # 提示：union_area = area_a + area_b - inter_area + 1e-7（加极小值防除以 0）
    area_a = 0.0
    area_b = 0.0
    union_area = 1.0

    return inter_area / union_area


def _run_tests():
    # 测试 1：完全重合 -> IoU = 1.0
    v1 = compute_iou([0, 0, 10, 10], [0, 0, 10, 10])
    assert abs(v1 - 1.0) < 1e-5, f"测试 1 失败：期望 1.0，实际 {v1}"

    # 测试 2：完全不相交 -> IoU = 0.0
    v2 = compute_iou([0, 0, 10, 10], [20, 20, 30, 30])
    assert abs(v2 - 0.0) < 1e-5, f"测试 2 失败：期望 0.0，实际 {v2}"

    # 测试 3：部分重叠（交集 5x5=25，并集 100+100-25=175 -> 25/175 ≈ 0.142857）
    v3 = compute_iou([0, 0, 10, 10], [5, 5, 15, 15])
    assert abs(v3 - (25 / 175)) < 1e-5, f"测试 3 失败：期望 {25/175:.6f}，实际 {v3}"

    # 测试 4：包含关系（大框 10x10=100，小框 4x4=16 -> IoU = 0.16）
    v4 = compute_iou([0, 0, 10, 10], [3, 3, 7, 7])
    assert abs(v4 - 0.16) < 1e-5, f"测试 4 失败：期望 0.16，实际 {v4}"

    print("🎉 恭喜通关 Task 01！你的 compute_iou 通过了全部 4 组边界测试！")
    print("👉 记得去网页「30天实战项目」里勾选 Day 2-3 任务，然后挑战 task02_nms.py！")


if __name__ == "__main__":
    _run_tests()
