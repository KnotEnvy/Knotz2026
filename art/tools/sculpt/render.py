from dataclasses import dataclass

import numpy as np

LIGHT = np.array([-0.5, -0.5, 0.707])
LIGHT = LIGHT / np.linalg.norm(LIGHT)
BANDS = (-0.25, 0.05, 0.42, 0.8)
SNAP16 = [0, 26.565, 45, 63.435, 90, 116.565, 135, 153.435,
          180, 206.565, 225, 243.435, 270, 296.565, 315, 333.435]


@dataclass
class Pose:
    yaw: float = 0.0
    roll: float = 0.0
    pitch: float = 0.0
    lean: float = 0.0
    dx: float = 0.0
    dy: float = 0.0
    swing: float = 1.0
    deep: bool = False


class Frame:
    def __init__(self, model, pose, w, h):
        self.model, self.pose, self.w, self.h = model, pose, w, h
        self.alpha = np.zeros((h, w), bool)
        self.part = np.full((h, w), -1, np.int16)
        self.mat = np.zeros((h, w), np.int16)
        self.normal = np.zeros((h, w, 3))
        self.z = np.full((h, w), -1e9)
        self.tone = np.zeros((h, w), np.int8)
        self.base_tone = np.zeros((h, w), np.int8)
        self.locked = np.zeros((h, w), bool)
        self.marked = np.zeros((h, w), bool)
        self.glow = np.zeros((h, w), bool)
        self.touch = {}
        self.names = []

    def project(self, pts):
        return transform(np.asarray(pts, float), None, self.pose, self.model.axis_z)[0]

    def pixel(self, pt):
        x, y, _ = self.project([pt])[0]
        return int(np.floor(x + self.w / 2)), int(np.floor(y + self.h / 2))


def transform(P, N, pose, axis_z):
    P = P.copy()
    rots = []
    if pose.roll:
        a = np.radians(pose.roll)
        c, s = np.cos(a), np.sin(a)
        rots.append(('roll', np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])))
    if pose.pitch:
        a = np.radians(pose.pitch)
        c, s = np.cos(a), np.sin(a)
        rots.append(('pitch', np.array([[1, 0, 0], [0, c, s], [0, -s, c]])))
    if pose.yaw:
        a = np.radians(pose.yaw)
        c, s = np.cos(a), np.sin(a)
        rots.append(('yaw', np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])))
    P[:, 2] -= axis_z
    for _, R in rots:
        P = P @ R.T
        if N is not None:
            N = N @ R.T
    P[:, 2] += axis_z
    P[:, 1] -= P[:, 2] * pose.lean
    P[:, 0] += pose.dx
    P[:, 1] += pose.dy
    return P, N


def rasterise(model, pose=None, size=None, ss=4, cover=0.5, cloud=None):
    pose = pose or Pose()
    w, h = size or (model.w, model.h)
    P, N, I, M, names = cloud or model.cloud()
    P, N = transform(P, N, pose, model.axis_z)
    W, H = w * ss, h * ss
    sx = np.floor((P[:, 0] + w / 2) * ss).astype(int)
    sy = np.floor((P[:, 1] + h / 2) * ss).astype(int)
    ok = (sx >= 0) & (sx < W) & (sy >= 0) & (sy < H) & (N[:, 2] > -0.05)
    idx = sy[ok] * W + sx[ok]
    z = P[ok, 2]
    order = np.lexsort((z, idx))
    idx_s = idx[order]
    last = np.r_[idx_s[1:] != idx_s[:-1], True]
    sel = np.nonzero(ok)[0][order[last]]
    cell = idx_s[last]

    key = np.full(W * H, -1, np.int32)
    zs = np.full(W * H, -1e9)
    ns = np.zeros((W * H, 3))
    key[cell] = I[sel].astype(np.int32) * 256 + M[sel]
    zs[cell] = P[sel, 2]
    ns[cell] = N[sel]

    def blocks(a, tail=()):
        return a.reshape((h, ss, w, ss) + tail).swapaxes(1, 2).reshape((h, w, ss * ss) + tail)

    kb, zb, nb = blocks(key), blocks(zs), blocks(ns, (3,))
    weight = np.array([p.weight for p in model.parts])
    best = np.full((h, w), -1, np.int32)
    score = np.zeros((h, w))
    for k in np.unique(key[key >= 0]):
        c = (kb == k).sum(-1) * weight[k // 256]
        better = c > score
        best[better] = k
        score[better] = c[better]
    filled = (kb >= 0).sum(-1)

    f = Frame(model, pose, w, h)
    f.names = names
    f.alpha = filled >= cover * ss * ss
    pick = (kb == best[..., None]) & f.alpha[..., None]
    n = np.maximum(pick.sum(-1), 1)
    f.part = np.where(f.alpha, best // 256, -1).astype(np.int16)
    f.mat = np.where(f.alpha, best % 256, 0).astype(np.int16)
    f.normal = (nb * pick[..., None]).sum(2) / n[..., None]
    f.normal /= np.maximum(np.linalg.norm(f.normal, axis=-1, keepdims=True), 1e-6)
    f.z = np.where(f.alpha, (zb * pick).sum(-1) / n, -1e9)
    f.glow = np.zeros((h, w), bool)
    for i, p in enumerate(model.parts):
        if p.glow:
            f.glow |= f.part == i
    return f
