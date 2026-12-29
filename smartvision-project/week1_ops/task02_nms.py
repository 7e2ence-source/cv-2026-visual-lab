"""
SmartVision · Week 1 · Task 02：从零手撕向量化 NMS（非极大值抑制）
------------------------------------------------------------
学习目标：
1. 结合网页 #02 NMS 交互动图，理解按置信度排序 + 抑制重叠框的完整流程
2. 掌握 NumPy 向量化批量算 IoU（面试手撕代码 Top 1！）

运行方式：
    python smartvision-project/week1_ops/task02_nms.py
"""
import numpy as np


def nms(boxes: np.ndarray, scores: np.ndarray, iou_thresh: float = 0.5) -> list[int]:
    """
    参数:
        boxes:  shape (N, 4)，每行 [x1, y1, x2, y2]
        scores: shape (N,)，每个框的置信度分数
        iou_thresh: IoU 抑制阈值，超过该阈值的重叠框会被删除
    返回:
        keep: 保留下来的框在原始数组中的下标列表
    """
    if len(boxes) == 0:
        return []

    x1 = boxes[:, 0]
    y1 = boxes[:, 1]
    x2 = boxes[:, 2]
    y2 = boxes[:, 3]
    areas = (x2 - x1) * (y2 - y1)

    # TODO 1: 将所有框按 scores 从高到低排序，拿到排序后的下标数组 order
    # 提示：scores.argsort()[::-1]
    order = np.array([], dtype=int)

    keep = []
    while order.size > 0:
        # TODO 2: 取出当前分数最高的框下标 i，加入 keep 列表
        i = int(order[0])
        keep.append(i)
        if order.size == 1:
            break

        # TODO 3: 用 NumPy 向量化计算框 i 与剩余框 order[1:] 的 IoU
        # 提示：np.maximum / np.minimum
        xx1 = np.maximum(x1[i], x1[order[1:]])
        yy1 = np.maximum(y1[i], y1[order[1:]])
        xx2 = np.minimum(x2[i], x2[order[1:]])
        yy2 = np.minimum(y2[i], y2[order[1:]])

        inter = np.maximum(0.0, xx2 - xx1) * np.maximum(0.0, yy2 - yy1)
        iou = inter / (areas[i] + areas[order[1:]] - inter + 1e-7)

        # TODO 4: 只留下 iou <= iou_thresh 的框下标，更新 order
        # 注意：inds 是相对于 order[1:] 的下标，所以映射回 order 要 + 1
        inds = np.where(iou <= iou_thresh)[0]
        order = order[inds + 1]

    return keep


def _run_tests():
    boxes = np.array([
        [10, 10, 50, 50],   # 0: 目标 A 主框（最高分）
        [12, 12, 52, 52],   # 1: 与 0 高度重叠 -> 应被抑制
        [100, 100, 150, 150],  # 2: 目标 B 主框 -> 应保留
        [105, 105, 155, 155],  # 3: 与 2 高度重叠 -> 应被抑制
    ], dtype=np.float32)
    scores = np.array([0.95, 0.88, 0.82, 0.70], dtype=np.float32)

    kept = nms(boxes, scores, iou_thresh=0.5)
    assert kept == [0, 2], f"测试失败：期望保留 [0, 2]，实际返回 {kept}"

    print("🎉 恭喜通关 Task 02！你已经能独立手撕面试 Top 1 算子 NMS！")


if __name__ == "__main__":
    _run_tests()
