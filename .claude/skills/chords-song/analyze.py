"""/chords に曲を足すときの音源の解析(chords-song スキル用)。

拍の長さと 1 拍目の位置、拍ごとのコードの候補、くり返しを重ねたときの切り替わりの位置を出す。
出てくるのは「候補」。最後はメンバーに耳で確かめてもらう。

使い方(WAV はモノラル 22050Hz にしておく。ffmpeg -i 曲.mp3 -ac 1 -ar 22050 曲.wav):

  python -I analyze.py beat 曲.wav
      拍の長さ(秒)と BPM、1 拍目の位置(秒)を出す。

  python -I analyze.py beats 曲.wav --chords "AM7(9),F#m7(9),A/B,B7,EM7(9),C#7(♭13)" --beat 0.8001 --phase 1.62 [--per-row 8]
      拍ごとに、いちばん近いコードを並べる。1 行に --per-row 拍ずつ(既定 8 = 2 小節)。

  python -I analyze.py fold 曲.wav --chords "..." --period 6.4007 --start 1.62 --times 34 [--res 64]
      同じ並びのくり返し(1 周 --period 秒、--start から --times 回)を重ねて平均し、
      1 周を --res 個に分けて、どこでコードが切り替わるかを見る。ベースの音名も出す。

コード名は chords.js と同じ書き方(ルート + m / M7 / 7 / m7 / m7(♭5) / sus4 / dim / aug、
かっこの中に 9 / ♭9 / #9 / 11 / #11 / 13 / ♭13、/ のあとにベース)。
"""
import argparse
import re
import sys

import numpy as np
from scipy.io import wavfile
from scipy.signal import stft

NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
ONE = "CcDdEFfGgAaB"   # 1 文字で書くときの音名。小文字は ♯(c = C#)
LETTER = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}


def pc_of(note):
    """'F#' / 'Bb' / 'B♭' → 0..11"""
    n = LETTER[note[0]]
    for ch in note[1:]:
        n += 1 if ch in "#♯" else -1 if ch in "b♭" else 0
    return n % 12


def chord_pcs(name):
    """コード名 → (構成音の集合, ルート, ベース)。テンションも構成音に入れる"""
    main, _, bass = name.partition("/")
    m = re.match(r"^([A-G][#♯b♭]?)(.*)$", main)
    if not m:
        raise ValueError(f"コード名が読めない: {name}")
    root = pc_of(m.group(1))
    rest = m.group(2)
    tens = re.findall(r"\(([^)]*)\)", rest)
    q = re.sub(r"\([^)]*\)", "", rest)
    iv = {
        "": [0, 4, 7], "m": [0, 3, 7], "7": [0, 4, 7, 10], "M7": [0, 4, 7, 11], "△7": [0, 4, 7, 11],
        "m7": [0, 3, 7, 10], "mM7": [0, 3, 7, 11], "6": [0, 4, 7, 9], "m6": [0, 3, 7, 9],
        "sus4": [0, 5, 7], "7sus4": [0, 5, 7, 10], "dim": [0, 3, 6], "dim7": [0, 3, 6, 9],
        "aug": [0, 4, 8], "m7♭5": [0, 3, 6, 10], "m7b5": [0, 3, 6, 10], "add9": [0, 4, 7, 2],
    }
    # m7(♭5) は、かっこを外した m7 として読み、下でかっこの中の ♭5 を足す
    if q not in iv:
        raise ValueError(f"コードの種類が読めない: {name}(読めた部分: '{q}')")
    pcs = {(root + i) % 12 for i in iv[q]}
    tmap = {"9": 2, "♭9": 1, "b9": 1, "#9": 3, "♯9": 3, "11": 5, "#11": 6, "♯11": 6,
            "13": 9, "♭13": 8, "b13": 8, "♭5": 6, "b5": 6, "#5": 8, "♯5": 8}
    for group in tens:
        for t in re.split(r"[,、 ]+", group.strip()):
            if not t:
                continue
            if t not in tmap:
                raise ValueError(f"テンションが読めない: {name}({t})")
            if t in ("♭5", "b5"):
                pcs.discard((root + 7) % 12)
            if t in ("#5", "♯5"):
                pcs.discard((root + 7) % 12)
            pcs.add((root + tmap[t]) % 12)
    b = pc_of(bass) if bass else root
    pcs.add(b)
    return sorted(pcs), root, b


class Audio:
    def __init__(self, path):
        sr, x = wavfile.read(path)
        x = x.astype(np.float32)
        if x.ndim > 1:
            x = x.mean(1)
        x /= np.abs(x).max() + 1e-9
        hop = 256
        f, t, Z = stft(x, sr, nperseg=8192, noverlap=8192 - hop)
        self.f, self.t, self.S = f, t, np.abs(Z)
        self.fps = sr / hop
        self.Ct = self.chroma(200, 2000)   # 上もの
        self.Cb = self.chroma(40, 200)     # ベース
        # 重ねるとき(fold)は、音の大きいフレームに引っぱられないよう 1 フレームずつならしたものを使う
        self.Ctn = self.Ct / (np.linalg.norm(self.Ct, axis=0) + 1e-9)
        self.Cbn = self.Cb / (self.Cb.sum(0) + 1e-9)

    def chroma(self, lo, hi):
        band = (self.f > lo) & (self.f < hi)
        pc = np.round(69 + 12 * np.log2(self.f[band] / 440)).astype(int) % 12
        C = np.zeros((12, self.S.shape[1]))
        for k in range(12):
            C[k] = (self.S[band][pc == k] ** 2).sum(0)
        return np.sqrt(C)


def templates(names):
    out = []
    for n in names:
        pcs, _, bass = chord_pcs(n)
        tp = np.zeros(12)
        tp[pcs] = 1
        out.append((n, tp / np.linalg.norm(tp), bass))
    return out


def score(ct, cb, tpls):
    ct = ct / (np.linalg.norm(ct) + 1e-9)
    cb = cb / (cb.sum() + 1e-9)
    sc = [(ct @ tp + 0.6 * cb[b], n) for n, tp, b in tpls]
    sc.sort(reverse=True)
    return sc


def cmd_beat(a, args):
    L = np.log1p(100 * a.S)
    d = np.maximum(0, np.diff(L, axis=1)).sum(0)
    d -= np.convolve(d, np.ones(32) / 32, "same")
    d = np.maximum(d, 0)
    ac = np.correlate(d, d, "full")[len(d) - 1:]
    lag = np.arange(len(ac)) / a.fps
    m = (lag > 60 / args.max_bpm) & (lag < 60 / args.min_bpm)
    i = np.argmax(ac * m)
    best = None
    tt = a.t[1:]
    for B in np.arange(lag[i] - 0.01, lag[i] + 0.01, 0.0002):
        ph = ((tt % B) / B * 40).astype(int)
        h = np.bincount(ph, weights=d, minlength=40)
        r = h.max() / h.mean()
        if best is None or r > best[0]:
            best = (r, B, np.argmax(h) * B / 40)
    _, B, phase = best
    print(f"拍の長さ {B:.5f} 秒 = {60 / B:.2f} BPM")
    print(f"拍の位置(最初の拍の候補) {phase:.3f} 秒。曲の 1 拍目は、これに拍の長さの整数倍を足したところ")
    print(f"2 小節(8 拍) = {8 * B:.4f} 秒、1 小節(4 拍) = {4 * B:.4f} 秒")


def cmd_beats(a, args):
    tpls = templates(args.chords.split(","))
    B, k = args.beat, 0
    print(f"1 拍 {B:.4f} 秒。各拍の 1 位(2 位との差が小さいものには ? を付ける)")
    line = ""
    while args.phase + k * B < a.t[-1]:
        s = args.phase + k * B
        m = (a.t >= s) & (a.t < s + B)
        if not m.any():
            break
        sc = score(a.Ct[:, m].mean(1), a.Cb[:, m].mean(1), tpls)
        mark = "?" if sc[0][0] - sc[1][0] < 0.03 else " "
        if k % args.per_row == 0:
            if line:
                print(line)
            line = f"{s:7.2f} "
        line += f"{sc[0][1] + mark:12s}"
        k += 1
    print(line)


def cmd_fold(a, args):
    tpls = templates(args.chords.split(","))
    P, res = args.period, args.res
    acc_t = np.zeros((12, res)); acc_b = np.zeros((12, res)); n = np.zeros(res)
    for i in range(args.times):
        s = args.start + i * P
        m = (a.t >= s) & (a.t < s + P)
        j = ((a.t[m] - s) / P * res).astype(int)
        for jj in range(res):
            mm = j == jj
            acc_t[:, jj] += a.Ctn[:, m][:, mm].sum(1)
            acc_b[:, jj] += a.Cbn[:, m][:, mm].sum(1)
            n[jj] += mm.sum()
    n[n == 0] = 1
    acc_t /= n; acc_b /= n
    letters = {}
    for idx, (name, _, _) in enumerate(tpls):
        letters[name] = "ABCDEFGHJKLMNPQRSTUVWXYZ"[idx]
    print("記号: " + "  ".join(f"{v}={k}" for k, v in letters.items()))
    print(f"1 文字 = {P / res:.3f} 秒。8 文字ごとに区切る。音名の小文字は ♯(c = C#, f = F#)")
    lab = "".join(letters[score(acc_t[:, j], acc_b[:, j], tpls)[0][1]] for j in range(res))
    bass = "".join(ONE[int(np.argmax(acc_b[:, j]))] for j in range(res))
    top = "".join(ONE[int(np.argmax(acc_t[:, j]))] for j in range(res))
    grp = lambda s: " ".join(s[i:i + 8] for i in range(0, len(s), 8))
    print("コード:   " + grp(lab))
    print("ベース:   " + grp(bass))
    print("強い音:   " + grp(top))


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = p.add_subparsers(dest="cmd", required=True)
    b = sub.add_parser("beat"); b.add_argument("wav")
    b.add_argument("--min-bpm", type=float, default=60); b.add_argument("--max-bpm", type=float, default=200)
    s = sub.add_parser("beats"); s.add_argument("wav"); s.add_argument("--chords", required=True)
    s.add_argument("--beat", type=float, required=True); s.add_argument("--phase", type=float, required=True)
    s.add_argument("--per-row", type=int, default=8)
    f = sub.add_parser("fold"); f.add_argument("wav"); f.add_argument("--chords", required=True)
    f.add_argument("--period", type=float, required=True); f.add_argument("--start", type=float, required=True)
    f.add_argument("--times", type=int, required=True); f.add_argument("--res", type=int, default=64)
    args = p.parse_args()
    if hasattr(args, "chords"):
        for n in args.chords.split(","):
            chord_pcs(n)  # 読めない名前は先に止める
    a = Audio(args.wav)
    {"beat": cmd_beat, "beats": cmd_beats, "fold": cmd_fold}[args.cmd](a, args)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main()
