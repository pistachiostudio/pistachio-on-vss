// 夜の川べり(と犬)を、文字のマス目で canvas に描く。
// 色は style.css の :root から読む。犬のデータは dogs.js(window.DOGS)。ないページは景色だけ。
// URL に ?dog=sit / ?dog=sleep を付けると犬を選べる(ふだんは 10 回に 1 回くらい寝ている犬)。
(() => {
    const canvas = document.getElementById("dog");
    const g = canvas.getContext("2d");
    const css = getComputedStyle(document.documentElement);
    const tok = (n) => css.getPropertyValue("--" + n).trim();
    // 暗い毛から白い毛まで、:root の3色のあいだを5段に分ける
    const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const mixc = (a, b, t) => "rgb(" + a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(",") + ")";
    const [C1, C2, C3] = [tok("fur-dim"), tok("fur"), tok("white")].map(hex);
    const COLORS = [null, mixc(C1, C1, 0), mixc(C1, C2, .5), mixc(C1, C2, 1), mixc(C2, C3, .5), mixc(C2, C3, 1), tok("tongue"),
        tok("scene-dim"), tok("scene"), tok("water"), tok("lamp"), tok("lantern"), tok("float")];
    const TONGUE = 6, SC_DIM = 7, SC = 8, WATER = 9, LAMP = 10, LANTERN = 11, FLOAT = 12;
    const BG = tok("bg");
    const REDUCE = matchMedia("(prefers-reduced-motion: reduce)").matches;

    // ===== 写真から取った濃淡(v)と犬の形(a)。1/3 に縮めてある =====
    // 座っている犬と寝ている犬。開くたびに 10 回に 1 回くらい、寝ている犬が出る(?dog=sit / ?dog=sleep で選べる)
    // 犬のデータは dogs.js(トップページだけで読み込む)。ないページは、景色だけで犬を描かない
    const NODOG = { data: { w: 2, h: 2, x0: 0, y0: 0, f: 1, v: "AAAAAA==", a: "AAAAAA==" },
        cfg: { mode: "none", frame: "bust", aria: "夜の川べり。向こう岸の高架をときどき電車が通り、空に星",
            head: [0, 0], neck: [0, 0], chest: [0, 0], eyes: [], nose: [0, 0], ears: [[0, 0], [0, 0]], mouth: [0, 0] } };
    const ALL = window.DOGS && window.DOGS.length ? window.DOGS : [NODOG];
    const PICK = ALL.find((d) => d.cfg.mode === new URLSearchParams(location.search).get("dog"))
        || (ALL.length > 1 && Math.random() < .1 ? ALL[1] : ALL[0]);
    const D = PICK.data, DOG = PICK.cfg;      // DOG は写真ごとの設定(座標は元写真の画素)
    canvas.setAttribute("aria-label", DOG.aria);
    const SLEEP = DOG.mode === "sleep";
    const QS = new URLSearchParams(location.search);
    // ライブの当日と前日(js/shows.js が NEXT SHOWS の日付から決める。トップだけ)。404 ページでは釣り人が何も釣れない
    const SHOWS = window.SHOWS || { today: [], eve: [] };
    const LOST = document.body.classList.contains("lost");
    const W = D.w, H = D.h;
    const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
    const V = bytes(D.v), A = bytes(D.a);
    // 元写真の画素 → データの座標
    const at = (x, y) => ({ x: (x - D.x0) / D.f, y: (y - D.y0) / D.f });
    const A2 = (q) => at(q[0], q[1]);
    const HEAD = A2(DOG.head), NECK = A2(DOG.neck), CHEST = A2(DOG.chest);
    const EYES = DOG.eyes.map(A2), NOSE = A2(DOG.nose);
    const EARS = DOG.ears.map(A2);
    const MOUTH = A2(DOG.mouth), MOUTH_HW = 12, JAW_MAX = 7;      // データの px(頭の大きさはどの写真も同じ)
    const TIP = DOG.tongue ? A2(DOG.tongue) : null;               // 写真に写っている舌先
    // 寝ている犬の前足: 体との境目と、指の分かれ目を描いて、手だとわかるようにする
    const PAW = DOG.paw ? { x: at(DOG.paw.c[0], 0).x, y: at(0, DOG.paw.c[1]).y, rx: DOG.paw.r[0] / D.f, ry: DOG.paw.r[1] / D.f,
        toes: DOG.paw.toes.map((t) => at(t, 0).x) } : null;
    // 閉じた目(お試し。?eyes=0 で消す)
    const CLOSED = DOG.closedEyes && QS.get("eyes") !== "0" ? DOG.closedEyes.map(A2) : null;
    const CLAWS = DOG.claws ? DOG.claws.map(A2) : null;          // 前足の先の白い爪

    function sample(x, y, out) {
        if (x < 0 || y < 0 || x >= W - 1 || y >= H - 1) { out.v = 0; out.a = 0; return; }
        // 1 コマに何万回も呼ばれるので、関数に分けずに書き下す
        const i = x | 0, j = y | 0, fx = x - i, fy = y - j, k = j * W + i, m = k + W;
        const vp = V[k] + (V[k + 1] - V[k]) * fx, vq = V[m] + (V[m + 1] - V[m]) * fx;
        const ap = A[k] + (A[k + 1] - A[k]) * fx, aq = A[m] + (A[m + 1] - A[m]) * fx;
        out.v = (vp + (vq - vp) * fy) / 255; out.a = (ap + (aq - ap) * fy) / 255;
    }
    const sstep = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
    const gauss = (x, y, c, s) => Math.exp(-((x - c.x) ** 2 + (y - c.y) ** 2) / (2 * s * s));

    // ===== 1点の見え方(0〜1) =====
    // 目は「濡れたふち / 黒目 / 映り込みの光」。
    // 口は顎を下げたぶんだけ開いて、中に舌が見える。ここで数えた部位はマスの字選びで使う
    const GL = { tongue: 0 };
    // 黒い毛 / 灰色の口元 / 白いあごと胸 の3段。灰色は控えめにして、白だけをはっきり明るくする
    const tone = (v) => v < .4 ? v * .8 : v < .78 ? .32 + (v - .4) * .4 : .472 + (v - .78) / .22 * .528;
    function look(sx, sy) {
        // 舌でぺろっと鼻をなめる(口の線から上へ伸びる。先は丸い)
        if (body.lick > .02) {
            const top = MOUTH.y - body.lick * 11;
            const lx = (sx - MOUTH.x) / 3.4, ly = sy < top + 2.5 ? (top + 2.5 - sy) / 2.5 : 0;
            if (sy > top && sy < MOUTH.y + 1 && lx * lx + ly * ly < 1) { GL.tongue++; return .6; }
        }
        // 口: 口の線より下を顎ごと下げる。開いたすき間は暗く、奥に舌
        const open = body.jaw * JAW_MAX;
        // ハッハッのときは舌が下あごの先まで垂れて、少し揺れる
        if (body.pant > .05) {
            const len = open + body.pant * 9, yy = sy - MOUTH.y;
            const lx = (sx - MOUTH.x - Math.sin(T * Math.PI * 2 * 2.7) * .6) / 4.2;
            const tip = yy > len - 3 ? (yy - (len - 3)) / 3 : 0;
            if (yy > open * .3 && yy < len && lx * lx + tip * tip < 1) { GL.tongue++; return .6; }
        }
        if (open > .15 && sy > MOUTH.y - 1) {
            const mx = (sx - MOUTH.x) / MOUTH_HW;
            const gap = open * Math.max(0, 1 - mx * mx);                  // 口角ほど狭い
            if (sy < MOUTH.y + gap && Math.abs(mx) < 1) {
                const depth = (sy - MOUTH.y) / Math.max(.01, gap);
                if (depth > .35 && Math.abs(mx) < .72) { GL.tongue++; return .6; }
                return 0;
            }
            sy -= open * (1 - sstep(MOUTH.y + 14, MOUTH.y + 40, sy)) * Math.max(0, 1 - mx * mx * .5);
        }
        sample(sx, sy, smp);
        if (smp.a < .12) return 0;
        let v = (.28 + .72 * tone(smp.v)) * sstep(.12, .55, smp.a);
        if (TIP) { const tx = (sx - TIP.x) / 2.9, ty = (sy - TIP.y) / 1.5; if (tx * tx + ty * ty < 1) { GL.tongue++; return .6; } }
        if (PAW) {
            const ex = (sx - PAW.x) / PAW.rx, ey = (sy - PAW.y) / PAW.ry, d2 = ex * ex + ey * ey;
            if (d2 < 1) {
                if (d2 > .6) return .1;                                               // 前足のふち(体と分ける)
                if (ey > -.35) for (const t of PAW.toes) if (Math.abs(sx - t) < 1.1) return .1;   // 指の分かれ目
                v = Math.min(1, v + .2);                                              // 前足の毛を明るく(丸いふくらみに見える)
            }
        }

        for (const E of EYES) {
            const ex = (sx - E.x) / 6.2, ey = (sy - E.y) / 5.7;
            const d2 = ex * ex + ey * ey;
            if (d2 >= 1) continue;
            if (ey < -1 + blink * 2.05) return .3;                       // まぶたは上から閉じる
            if (d2 > .78) return .46;                                     // 濡れたふち
            return 0;                                                     // 黒目(光は描画のあとで置く)
        }
        const nx = (sx - NOSE.x) / 8.5, ny = (sy - NOSE.y) / 5.2;
        if (nx * nx + ny * ny < 1) return smp.v > .7 ? .5 : 0;
        return v;
    }
    const smp = { v: 0, a: 0 }, smp2 = { v: 0, a: 0 }, fur = { x: 0, y: 0 };
    const EAR_IN = EARS.map((e) => (e.x < HEAD.x ? 1 : -1));     // 耳から見た内側の向き
    // 字の形の表: 各字を 2×4 に区切って、どこにどれだけインクがあるか
    const CHARS = " .,'`-_:;~^/()<>il" + String.fromCharCode(34, 92);   // 形で選ぶ字(輪郭や目のふち用)
    const RAMP = " .,:;~+*%&@";                    // 明るさで選ぶ字
    const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => n / 16 - .5);
    const NSUB = 8, TGT = new Float32Array(NSUB);
    let SUB = new Float32Array(NSUB * 2);
    function buildGlyphs(fs) {
        const Z = 4, gw = Math.ceil(S.cw * Z), gh = Math.ceil(S.chh * Z);
        const oc = document.createElement("canvas"); oc.width = gw; oc.height = gh;
        const og = oc.getContext("2d", { willReadFrequently: true });
        og.font = `${fs * Z}px "M PLUS 1 Code", monospace`; og.textBaseline = "top"; og.fillStyle = "#fff";
        GL.n = CHARS.length; GL.codes = []; GL.cov = new Float32Array(GL.n * NSUB);
        let max = 0;
        for (let k = 0; k < GL.n; k++) {
            og.clearRect(0, 0, gw, gh); og.fillText(CHARS[k], 0, 0);
            const d = og.getImageData(0, 0, gw, gh).data;
            GL.codes.push(CHARS.charCodeAt(k));
            for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
                const q = Math.min(3, (y / gh * 4) | 0) * 2 + Math.min(1, (x / gw * 2) | 0);
                GL.cov[k * NSUB + q] += d[(y * gw + x) * 4 + 3] / 255;
            }
        }
        const area = (gw / 2) * (gh / 4);
        for (let q = 0; q < GL.cov.length; q++) { GL.cov[q] /= area; max = Math.max(max, GL.cov[q]); }
        for (let q = 0; q < GL.cov.length; q++) GL.cov[q] /= max;
        // 調べる 2×4 か所(マスの中心からのずれ、データの座標で)
        for (let q = 0; q < NSUB; q++) {
            SUB[q * 2] = (((q % 2) + .5) / 2 - .5) * S.cw * S.k;
            SUB[q * 2 + 1] = ((((q / 2) | 0) + .5) / 4 - .5) * S.chh * S.k;
        }
    }

    // ===== 字の判子 =====
    // 字を色ごとに 1 つずつ描いておき、毎コマは前のコマから変わったマスにだけ押す
    // (毎コマ全部の行を fillText で描くと、それだけで描画の時間の 7 割を使う)。
    // マスの横の位置は画素の途中に来るので、1/4 画素ずつずらした 4 通りを用意する
    const PHASE = 4, CH0 = 33, CHN = 94;                         // 判子にする字: ! から ~ まで
    const ATLAS = document.createElement("canvas"), ag = ATLAS.getContext("2d");
    let PREV = new Uint16Array(0), repaint = true;               // 前のコマの字と色。repaint は、次のコマで全部描き直す印
    function buildAtlas() {
        const { cols, rows, cw, chh, dpr, fs } = S;
        const bw = S.bw = Math.ceil(cw * dpr) + 2, bh = S.bh = Math.ceil(chh * dpr) + 1;
        ATLAS.width = CHN * bw; ATLAS.height = (COLORS.length - 1) * PHASE * bh;
        ag.font = `${fs * dpr}px "M PLUS 1 Code", monospace`; ag.textBaseline = "top";
        for (let cl = 1; cl < COLORS.length; cl++) {
            ag.fillStyle = COLORS[cl];
            for (let ph = 0; ph < PHASE; ph++) for (let k = 0; k < CHN; k++)
                ag.fillText(String.fromCharCode(CH0 + k), k * bw + ph / PHASE, ((cl - 1) * PHASE + ph) * bh);
        }
        // マスの左上の位置(画面の画素)。横は 1/4 画素の単位で持つ
        S.px = Int32Array.from({ length: cols + 2 }, (_, c) => Math.round(c * cw * dpr * PHASE));
        S.py = Int32Array.from({ length: rows + 1 }, (_, r) => Math.round(r * chh * dpr));
        PREV = new Uint16Array(cols * rows);
        repaint = true;
    }
    // c 列目の字を押す。from と w は、マスの中のどの画素からどれだけ押すか
    function stamp(code, c, r, from, w) {
        if (!code) return;
        const q = S.px[c], cl = code >> 8, k = (code & 255) - CH0, h = S.py[r + 1] - S.py[r];
        g.drawImage(ATLAS, k * S.bw + from, ((cl - 1) * PHASE + q % PHASE) * S.bh, w, h, Math.floor(q / PHASE) + from, S.py[r], w, h);
    }
    function paint() {
        const { cols, rows, ch, cls, px, py } = S;
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.fillStyle = BG;
        if (repaint) { g.fillRect(0, 0, canvas.width, canvas.height); PREV.fill(0); repaint = false; }
        const X = (c) => Math.floor(px[c] / PHASE);
        const now = (i) => (cls[i] && ch[i] >= CH0 && ch[i] < CH0 + CHN ? cls[i] << 8 | ch[i] : 0);
        for (let r = 0; r < rows; r++) {
            const base = r * cols;
            for (let a = 0; a < cols; a++) {
                if (now(base + a) === PREV[base + a]) continue;
                let b = a;
                while (b + 1 < cols && now(base + b + 1) !== PREV[base + b + 1]) b++;
                // a〜b 列が変わった。となりのマスとは 1 画素だけ重なるので、消したあと、となりの字のその 1 画素も押し直す
                const x0 = X(a), x1 = X(b + 1) + 1;
                g.fillRect(x0, py[r], x1 - x0, py[r + 1] - py[r]);
                if (a > 0) stamp(PREV[base + a - 1], a - 1, r, x0 - X(a - 1), 1);
                for (let c = a; c <= b; c++) {
                    const code = PREV[base + c] = now(base + c);
                    stamp(code, c, r, 0, X(c + 1) - X(c) + 1);
                }
                if (b + 1 < cols) stamp(PREV[base + b + 1], b + 1, r, 0, 1);
                a = b;
            }
        }
        g.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
    }

    // ===== 文字のマス目 =====
    const S = {};
    // 寝ている犬の画面での幅: 座っている犬と同じく、画面の高さで決める(幅を狭めても小さくならない)。
    // 座っている犬の見える高さ(viewH)の 0.86 倍。スマホ幅では、座っている犬と同じく幅に合わせて小さくなる
    function sleepWidth() {
        const viewH = Math.min(S.H * .9, S.W * (580 / 3) / 175);
        return viewH * .86;
    }
    const ratio = () => Math.min(devicePixelRatio || 1, 2);
    function resize() {
        const dpr = S.dpr = ratio();
        // canvas の実際の大きさ(CSS で高さを 100lvh に固定)。アドレスバーの出入りでは変わらない
        S.W = canvas.clientWidth || innerWidth; S.H = canvas.clientHeight || innerHeight;
        canvas.width = S.W * dpr; canvas.height = S.H * dpr;
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        // 頭から胸までを肖像のように大きく。胸から下は画面の下で切れる
        const VIEW = 580 / 3;                    // 基準: 座っている犬の写真を y=1075 まで(データで 193)
        const viewH = Math.min(S.H * .9, S.W * VIEW / 175);
        let fs = Math.max(7, Math.min(13, viewH / (70 * 1.2)));
        if (DOG.frame === "wide") {
            g.font = `10px "M PLUS 1 Code", monospace`;
            const r10 = g.measureText("0").width / 10;
            fs = Math.max(7, Math.min(fs, sleepWidth() / 190 / r10));
        }
        g.font = `${fs}px "M PLUS 1 Code", monospace`;
        g.textBaseline = "top";
        S.cw = g.measureText("0").width; S.chh = fs * 1.2;
        S.cols = Math.ceil(S.W / S.cw); S.rows = Math.ceil(S.H / S.chh);
        S.k = S.k4 = VIEW / viewH;               // 画面の 1px がデータの何 px か
        S.baseOy = S.H - viewH;                  // 座っている版の位置(景色はこれで決める)
        // 頭が画面の真ん中に来るように。広い画面では、左に文字を置くぶん右へ寄せる
        const hx = S.W * (S.W >= 820 ? .64 : .5), hy = S.baseOy + 155 / 3 / S.k;   // 座っている犬の頭のところ
        if (DOG.frame === "wide") {
            // 横長の寝姿: 大きさは座っている犬と同じく画面の高さで決め、体の真ん中を座っている犬の頭と同じ横位置に置く
            // (広い画面では横 64%、スマホ幅では真ん中)。少しだけ画面の下に沈める
            const sink = QS.has("sink") ? +QS.get("sink") : DOG.sink || 0;
            const dw = sleepWidth();
            S.k = W / dw;
            S.ox = hx - (W / 2) / S.k;
            S.oy = S.H - (H * (1 - sink) - 2) / S.k;
        } else {
            S.ox = hx - HEAD.x / S.k; S.oy = hy - HEAD.y / S.k;
        }
        S.ch = new Uint16Array(S.cols * S.rows); S.cls = new Uint8Array(S.cols * S.rows);
        S.bot = new Int16Array(S.cols);
        buildGlyphs(fs);
        S.fs = fs;
        buildAtlas();
        buildCells();
        initFur();
        buildScene();
        buildMask();
    }

    // ===== 犬のまわりのマスの下ごしらえ =====
    // マスの位置だけで決まる値(頭・耳・鼻・胸の動きがどれだけ効くか)は、大きさが変わったときに 1 度だけ計算しておく。
    // draw() はこれを読むだけにする(毎コマ計算すると、描画の時間のほとんどがここで消える)
    const CELL = 9;                               // 1 マスぶんの数: x, y, wHead, face, 耳0, 耳1, 鼻, wBody, マスの番号
    let CELLS = new Float64Array(0);
    let NEAR = new Uint8Array(0);                 // データの点ごとに、1 マスの広さの中に犬がいれば 1
    function buildCells() {
        CELLS = new Float64Array(0);
        if (DOG.mode === "none") return;
        const { cols, rows, cw, chh, k } = S;
        const c0 = Math.max(0, Math.floor(S.ox / cw) - 4), c1 = Math.min(cols - 1, Math.ceil((S.ox + W / k) / cw) + 4);
        const r0 = Math.max(0, Math.floor(S.oy / chh) - 3), r1 = Math.min(rows - 1, Math.ceil((S.oy + H / k) / chh) + 2);
        if (c1 < c0 || r1 < r0) return;
        CELLS = new Float64Array((c1 - c0 + 1) * (r1 - r0 + 1) * CELL);
        let n = 0;
        for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
            const x = ((c + .5) * cw - S.ox) * k, y = ((r + .5) * chh - S.oy) * k;
            // 頭(と耳)はひとかたまりで動く。首のあたりでなめらかに胴へつながる
            const dh = Math.hypot((x - HEAD.x) / 72, (y - HEAD.y) / 60);
            const e0 = gauss(x, y, EARS[0], 17), e1 = gauss(x, y, EARS[1], 17);
            const wHead = Math.max(1 - sstep(.85, 1.2, dh), e0, e1);
            CELLS.set([x, y, wHead, gauss(x, y, NOSE, 26), e0, e1, gauss(x, y, NOSE, 6),
                SLEEP ? 1 - wHead : (1 - wHead) * sstep(NECK.y - 10, NECK.y + 30, y), c + r * cols], n);
            n += CELL;
        }
        // 犬の形(A)を、マスの半分の広さだけ太らせる。30 は look() が「犬ではない」とみなす濃さ(.12)
        const rx = Math.ceil(cw * k / 2) + 1, ry = Math.ceil(chh * k / 2) + 1, wide = new Uint8Array(W * H);
        NEAR = new Uint8Array(W * H);
        for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (A[j * W + i] > 30)
            wide.fill(1, j * W + Math.max(0, i - rx), j * W + Math.min(W - 1, i + rx) + 1);
        for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (wide[j * W + i])
            for (let q = Math.max(0, j - ry); q <= Math.min(H - 1, j + ry); q++) NEAR[q * W + i] = 1;
    }
    // データの (x, y) を真ん中にしたマスに、犬がかかりそうか。口のまわりは顎や舌が動くので、いつも調べる
    function nearDog(x, y) {
        if (Math.abs(x - MOUTH.x) < 24 && y > MOUTH.y - 20 && y < MOUTH.y + 56) return true;
        return NEAR[Math.min(H - 1, Math.max(0, Math.round(y))) * W + Math.min(W - 1, Math.max(0, Math.round(x)))] === 1;
    }

    // ===== 川べり(犬のうしろ) =====
    // 向こう岸に家並みと高架。手前は川、いちばん手前は犬が座っている草の土手。
    // 動かないところは大きさが変わったときに1度だけ作り、川と明かりと電車だけ毎コマ描く
    const hash = (x, y) => {
        let h = (x * 374761393 + y * 668265263) | 0;
        h = Math.imul(h ^ (h >>> 13), 1274126177);
        return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    };
    function vnoise(x, y) {
        const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
        const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
        const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
        return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    }
    const SCN = {};
    // いつも見えている画面の高さ(アドレスバーが出ているときの高さ)。100svh が使えなければ今の高さ
    function svh() {
        if (!CSS.supports || !CSS.supports("height", "100svh")) return innerHeight;
        const e = document.createElement("div");
        e.style.cssText = "position:absolute;visibility:hidden;height:100svh";
        document.body.appendChild(e);
        const h = e.offsetHeight; e.remove();
        return h || innerHeight;
    }
    function buildScene() {
        const { cols, rows, chh, k } = S;
        // 犬の首のうしろが向こう岸、胸のうしろが手前の土手
        const rowOf = (py) => Math.round((S.baseOy + (py - 495) / 3 / S.k4) / chh);   // 座っている版の首と胸の高さ
        SCN.hz = Math.max(9, Math.min(rows - 6, rowOf(790)));
        // canvas は 100lvh なので、スマホでアドレスバーが出ているあいだは下のほうが隠れる。
        // 手前の岸(釣り人が座る)は、いつも見えている高さ(100svh)より少し上までに収める。広い画面ではふつう変わらない
        SCN.bank = Math.max(SCN.hz + 8, Math.min(rows - 1, rowOf(1000), Math.floor(svh() / chh) - 4));
        SCN.deck = SCN.hz - 5;
        SCN.ch = new Uint16Array(cols * rows).fill(32); SCN.cls = new Uint8Array(cols * rows);
        const put = (c, r, t, cl) => {
            if (c < 0 || c >= cols || r < 0 || r >= rows) return;
            SCN.ch[c + r * cols] = t.charCodeAt(0); SCN.cls[c + r * cols] = cl;
        };
        let seed = 20231;
        const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
        const { hz, deck, bank } = SCN;
        // 向こう岸の家は暗くて形は見えない。窓の明かりだけ(岸から1〜3段の高さ)
        SCN.windows = [];
        for (let c = 0; c < cols; c++) if (rnd() < .05) SCN.windows.push({ c, r: hz - 1 - ((rnd() * rnd() * 3) | 0), on: rnd() < .6 });
        // 高架: 線路と、12マスおきの橋脚
        for (let c = 0; c < cols; c++) put(c, deck, "=", SC);
        for (let c = 5; c < cols; c += 12) for (let r = deck + 1; r < hz; r++) put(c, r, "|", SC);
        SCN.windows = SCN.windows.filter((w) => SCN.ch[w.c + w.r * cols] === 32);
        // 空にまばらな星(高架より上)
        // 星: 高架より上にまばらに。ほとんどは暗く、ところどころ明るい星
        SCN.stars = [];
        for (let r = 1; r < deck - 2; r++) for (let c = 0; c < cols; c++) {
            if (rnd() >= .009) continue;
            const t = rnd();
            SCN.stars.push({ c, r, p: rnd() * 6.3, sp: .4 + rnd() * .7, lv: t < .72 ? 0 : t < .94 ? 1 : 2 });
        }
        // 土手の草。ふちは細かく、奥へ行くほど(下へ行くほど)まばら
        for (let r = bank; r < rows; r++) for (let c = 0; c < cols; c++) {
            if (r === bank) { if (rnd() < .5) put(c, r, rnd() < .55 ? "," : ".", SC_DIM); }
            else if (rnd() < .09) put(c, r, rnd() < .6 ? "'" : ",", SC_DIM);
        }
    }

    // ===== 文字のある行は、絵を空ける =====
    // 文字の位置が変わったら moved() を呼ぶ。測り直すのは次に描くときに 1 度だけ
    const SITE = document.querySelector(".site"), UNDER = SITE.hasAttribute("data-scene-under");
    let MASK = null, maskOld = false, drawSoon = 0;
    function moved() {
        maskOld = true;
        if (REDUCE && !drawSoon) drawSoon = requestAnimationFrame(() => { drawSoon = 0; draw(); });
    }
    function buildMask() {
        if (!S.cols) return;
        maskOld = false;
        MASK = new Uint8Array(S.cols * S.rows);
        if (UNDER) return;                                                   // 列ごと景色を通すページ(/chords)では、測らなくてよい
        const rg = document.createRange();
        const tw = document.createTreeWalker(SITE, NodeFilter.SHOW_TEXT);
        for (let n = tw.nextNode(); n; n = tw.nextNode()) {
            if (!n.nodeValue.trim()) continue;
            // data-scene-under の中の文字は空けない(/chords。列を薄い幕で塗り、景色を文字のうしろにうっすら通す)
            if (n.parentElement.closest("[data-scene-under]")) continue;
            rg.selectNodeContents(n);
            for (const b of rg.getClientRects()) {
                if (b.bottom < 0 || b.top > S.H) continue;
                const c0 = Math.max(0, Math.floor((b.left - S.cw * .6) / S.cw)), c1 = Math.min(S.cols - 1, Math.floor((b.right + S.cw * .6) / S.cw));
                const r0 = Math.max(0, Math.floor((b.top + 1) / S.chh)), r1 = Math.min(S.rows - 1, Math.floor((b.bottom - 1) / S.chh));
                for (let r = r0; r <= r1; r++) MASK.fill(1, r * S.cols + c0, r * S.cols + c1 + 1);
            }
        }
    }
    // 電車や屋形船のように何行かある絵は、どれか 1 行でも文字に重なる列を丸ごと描かない。
    // 行ごとに消すと形が欠けて見えるので、文字の列の裏をまっすぐくぐるように見せる
    function hiddenCol(c, r0, r1) {
        if (!MASK) return false;
        for (let r = Math.max(0, r0); r <= r1 && r < S.rows; r++) if (MASK[c + r * S.cols]) return true;
        return false;
    }


    // ===== 流れ星 =====
    // ときどき、空の高いところを斜めにすっと流れる。先は明るい *、尾は進む向きの字で、うしろほど暗く
    let shoot = null, shootAt = new URLSearchParams(location.search).has("shoot") ? 1.2 : 8 + Math.random() * 10;
    function stepShoot() {
        if (!shoot && T > shootAt && SCN.ch) {
            const dir = Math.random() < .5 ? -1 : 1, sky = Math.max(S.chh * 4, (SCN.deck - 3) * S.chh);
            const sp = Math.max(S.W, 700) * (.75 + Math.random() * .35);
            const ang = (.32 + Math.random() * .3);                            // 下向きの角度(ラジアン)
            shoot = {
                t0: T, dur: .6 + Math.random() * .3, len: Math.max(70, S.W * .09) * (.8 + Math.random() * .5),
                x0: S.W * (dir > 0 ? .3 + Math.random() * .4 : .45 + Math.random() * .45), y0: sky * (.05 + Math.random() * .4),
                vx: dir * Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
            };
        }
        if (shoot && T - shoot.t0 > shoot.dur) {
            shoot = null;
            shootAt = T + (new URLSearchParams(location.search).has("shoot") ? 2.5 : 14 + Math.random() * 26);
        }
    }
    function drawShoot() {
        if (!shoot) return;
        const { cols, rows, cw, chh, ch, cls } = S;
        const u = (T - shoot.t0) / shoot.dur, t = T - shoot.t0;
        const hx = shoot.x0 + shoot.vx * t, hy = shoot.y0 + shoot.vy * t;
        const sp = Math.hypot(shoot.vx, shoot.vy), ux = shoot.vx / sp, uy = shoot.vy / sp;
        const L = shoot.len * Math.min(1, u * 4) * Math.min(1, (1 - u) * 3);  // 出てすぐ伸び、消える前に縮む
        const tail = Math.abs(uy / ux) * cw / chh < .45 ? 45 : ux * uy > 0 ? 92 : 47;   // - か \ か /
        const skyBottom = (SCN.deck - 2) * chh, step = cw * .7;
        for (let d = L; d >= 0; d -= step) {
            const x = hx - ux * d, y = hy - uy * d;
            if (y > skyBottom) continue;
            const c = Math.floor(x / cw), r = Math.floor(y / chh);
            if (c < 0 || c >= cols || r < 0 || r >= rows) continue;
            const i = c + r * cols, f = 1 - d / Math.max(1, L);                // 先ほど 1
            ch[i] = d < step ? 42 : f > .6 ? tail : f > .3 ? tail : 46;
            cls[i] = d < step ? 5 : 1 + Math.min(3, Math.floor(f * 4));
        }
    }

    // ===== ライブ当日の花火 =====
    // 当日だけ、向こう岸から上がって高架の上の空で開き、川に映る。犬のうしろ、文字のないところに見える。
    // 1〜3 発つづけて上げて、しばらく休む。?hanabi を付けると、当日でなくてもすぐ上がる(確かめる用)
    // 形は 3 つ: kiku(菊。二重の輪で広がる)/ wa(輪だけ)/ yanagi(柳。金色の尾を引いて垂れる)
    const HANABI = QS.has("hanabi") || SHOWS.today.length > 0;
    let shells = [], shellAt = QS.has("hanabi") ? .6 : 4 + Math.random() * 3, volley = 0, lastX = 0;
    let glows = [];                                                           // 川に映す光(このコマのぶん)
    // 開くところ(画面の幅に対する割合)。広い画面では、文字と犬のあいだか、犬の右の空
    function skyX() {
        if (S.W < 820) return .16 + Math.random() * .68;
        const dw = W / S.k, zones = [[440, S.ox + dw * .16], [S.ox + dw * .9, S.W * .95]].filter((z) => z[1] - z[0] > 20);
        if (!zones.length) return .9;
        const z = zones[zones.length > 1 && Math.random() < .5 ? 1 : 0];
        return (z[0] + Math.random() * (z[1] - z[0])) / S.W;
    }
    function newShell() {
        const sky = SCN.deck * S.chh, r = Math.random();
        const kind = r < .5 ? "kiku" : r < .75 ? "wa" : "yanagi";
        let x = skyX();
        for (let i = 0; i < 4 && Math.abs(x - lastX) < .1; i++) x = skyX();   // 続けて同じところに上げない
        lastX = x;
        const R = Math.min(sky * .4, S.W * (S.W < 820 ? .3 : .115)) * (.7 + Math.random() * .3);
        const [c1, c2] = [[LAMP, 5], [LANTERN, LAMP], [5, LANTERN]][(Math.random() * 3) | 0];
        const sparks = [];
        const ring = (n, sp, cl) => {
            const a0 = Math.random() * 6.3;
            for (let i = 0; i < n; i++) sparks.push({ a: a0 + (i / n) * Math.PI * 2 + (Math.random() - .5) * .08, sp: sp * (.94 + Math.random() * .1), cl, p: Math.random() });
        };
        if (kind === "kiku") { ring(30, 1, c1); ring(20, .66, c1); ring(11, .32, c2); }
        else if (kind === "wa") { ring(34, .9, c1); ring(7, .2, c2); }
        else { ring(24, .95, LAMP); ring(14, .55, LAMP); }
        return { t0: T, x, y: Math.max(R * 1.02, sky * (.3 + Math.random() * .2)), R, kind, sparks, rise: 1.1 + Math.random() * .4, life: kind === "yanagi" ? 3.6 : 2.5, open: false };
    }
    function stepShells() {
        if (!HANABI || !SCN.ch) return;
        if (T > shellAt) {
            shells.push(newShell());
            if (volley <= 0) volley = 1 + ((Math.random() * 3) | 0);          // この回に上げる数
            shellAt = --volley > 0 ? T + .5 + Math.random() * .9 : T + 9 + Math.random() * 9;
        }
        for (const s of shells) if (!s.open && T - s.t0 > s.rise) { s.open = true; body.perk = Math.max(body.perk, .7); }   // 開いた音に、犬の耳がぴくっとする
        shells = shells.filter((s) => T - s.t0 < s.rise + s.life);
    }
    function drawShells() {
        glows = [];
        if (!shells.length) return;
        const { cols, cw, chh, ch, cls } = S, { deck } = SCN;
        const dot = (x, y, code, cl, glow) => {
            const c = Math.floor(x / cw), r = Math.floor(y / chh);
            if (c < 0 || c >= cols || r < 0 || r >= deck) return;
            ch[c + r * cols] = code; cls[c + r * cols] = cl;
            if (glow) glows.push({ c, r, cl });
        };
        for (const s of shells) {
            const X = s.x * S.W, e = T - s.t0, u = e - s.rise;
            if (u < 0) {
                // 上がっていく: だんだん遅くなる。先が明るく、短い尾
                const from = deck * chh;
                for (let j = 3; j >= 0; j--) {
                    const q = Math.max(0, e - j * .05) / s.rise, y = from + (s.y - from) * (1 - (1 - q) * (1 - q));
                    dot(X + Math.sin(q * 9) * cw * .8, y, j ? (j > 1 ? 46 : 58) : 39, j ? SC : LAMP, j === 0);
                }
                continue;
            }
            const will = s.kind === "yanagi", tail = will ? 7 : 4, gap = will ? .09 : .05;
            const spot = (k, t) => {
                const d = s.R * k.sp * (1 - Math.exp(-3.4 * t));
                return [X + Math.cos(k.a) * d, s.y + Math.sin(k.a) * d * (will ? .8 : 1) + s.R * (will ? .13 : .05) * t * t];
            };
            if (u < .12) dot(X, s.y, 64, 5, true);                            // 開いた瞬間の光
            for (const k of s.sparks) {
                const f = u / s.life + (k.p - .5) * .22;                      // 0 → 1 で燃えつきる。粒ごとに少しずれる
                if (f > 1) continue;
                for (let j = tail; j >= 0; j--) {
                    const t = u - j * gap;
                    if (t < 0 || (j && f > (will ? .8 : .45))) continue;      // 尾は先に消える
                    const [x, y] = spot(k, t);
                    if (j) { dot(x, y, j > tail / 2 ? 46 : 58, f < .3 && j < 3 ? k.cl : j > tail / 2 ? SC_DIM : SC, false); continue; }
                    if (f > .6 && hash((T * 12) | 0, (k.p * 9999) | 0) < .4) continue;   // 消えぎわにちらちらする
                    dot(x, y, f < .5 ? 42 : f < .75 ? 43 : 46, f < .12 ? 5 : f < .75 ? k.cl : 2, f < .8);
                }
            }
        }
    }
    // 川に、上下さかさまに映る。さざなみで切れ切れになり、手前ほど揺れる
    function drawGlows() {
        const { cols, ch, cls } = S, { hz, bank, deck } = SCN, span = bank - hz;
        for (const q of glows) {
            const p = (deck - q.r) / deck, r = hz + 1 + Math.round(p * (span - 3));
            if (r >= bank || vnoise(r * .9 - T * 1.6, q.c * .4) > .62) continue;
            const c = q.c + Math.round(Math.sin(r * .8 + T * 2.2) * (.4 + p * 1.6));
            for (let o = 0; o < 2; o++) if (c + o >= 0 && c + o < cols) { const i = c + o + r * cols; ch[i] = 45; cls[i] = q.cl === 5 ? 3 : q.cl; }
        }
    }

    // 毎コマ: 窓の明かり、草のそよぎ、電車、川のさざなみと映り込み
    function drawScene() {
        const { cols, ch, cls } = S;
        const { hz, bank, deck } = SCN;
        ch.set(SCN.ch); cls.set(SCN.cls);
        const lights = [];
        for (const st of SCN.stars) {
            const b = Math.sin(T * st.sp + st.p);
            if (b < (st.lv ? -.75 : -.3)) continue;
            const i = st.c + st.r * cols;
            if (st.lv === 2) { ch[i] = b > .6 ? 42 : 43; cls[i] = 3; }
            else if (st.lv === 1) { ch[i] = b > .8 ? 43 : 46; cls[i] = SC; }
            else { ch[i] = 46; cls[i] = SC_DIM; }
        }
        drawShoot();
        drawShells();
        for (const w of SCN.windows) {
            if (Math.random() < .0006) w.on = !w.on;      // ときどき、どこかの部屋の電気がつく/消える
            if (!w.on) continue;
            const i = w.c + w.r * cols;
            ch[i] = 46; cls[i] = LAMP;
            lights.push({ c: w.c, m: hz + (hz - 1 - w.r), len: .45 });
        }
        // 草: 風が通ると、穂先がそろって寝る
        for (let r = bank + 1; r < S.rows; r++) for (let c = 0; c < cols; c++) {
            const i = c + r * cols;
            if (ch[i] === 39 && vnoise(c * .06 - T * .5, r * .3) > .62) ch[i] = 96;
        }
        drawWalker();
        if (train) {
            const x0 = Math.floor(train.x);
            for (let l = 0; l < train.len; l++) {
                const c = x0 + l, m = l % 9;
                if (c >= 0 && c < cols && hiddenCol(c, deck - (train.sign ? 3 : 2), deck - 1)) continue;   // 文字の裏をくぐる
                // 会場を流す電車は、屋根の上(屋根のもう 1 段上)に看板を載せている。車両はふだんのまま
                if (train.sign && deck >= 3 && c >= 0 && c < cols) {
                    const k = l - ((train.len - train.sign.length) >> 1);
                    if (k >= 0 && k < train.sign.length && train.sign.charCodeAt(k) !== 32) {
                        const ib = c + (deck - 3) * cols;
                        ch[ib] = train.sign.charCodeAt(k); cls[ib] = LAMP;
                    }
                }
                if (c < 0 || c >= cols || m === 8) continue;
                const iw = c + (deck - 1) * cols, ir = c + (deck - 2) * cols;
                if (m === 0 || m === 7) { ch[iw] = m ? 93 : 91; cls[iw] = SC; }
                else { ch[iw] = 39; cls[iw] = LAMP; if (m % 2) lights.push({ c, m: hz + (hz - deck), len: .7 }); }
                if (deck >= 2) { ch[ir] = 95; cls[ir] = SC_DIM; }
            }
        }
        // さざなみ: 奥ほど細かく遅く、手前ほど大きく速く流れる
        const span = bank - hz;
        for (let r = hz; r < bank; r++) {
            const p = (r - hz) / span, fx = .5 / (.35 + p), sp = .5 + p * 1.8;
            for (let c = 0; c < cols; c++) {
                const n = vnoise(c * fx * .35 - T * sp, r * 1.7) * .6 + vnoise(c * fx * .9 + T * .4, r * 2.3 + 17) * .4;
                if (n > .63) { const i = c + r * cols; ch[i] = n > .72 ? 126 : 45; cls[i] = WATER; }
            }
        }
        drawGlows();
        drawBoat(lights);
        // 明かりの映り込み: 真下に、切れ切れの横線が縦に伸びる。手前ほど揺れて薄れる
        for (const L of lights) {
            const end = Math.min(bank - 1, L.m + Math.round(span * L.len));
            for (let r = L.m; r <= end; r++) {
                const p = (r - hz) / span, f = 1 - (r - L.m) / Math.max(1, end - L.m);
                if (vnoise(r * .9 - T * 1.4, L.c * 3.7) > .2 + .55 * f) continue;
                const c = L.c + Math.round(Math.sin(r * .8 + T * 2.2 + L.c) * (.3 + p * 1.3));
                if (c < 0 || c >= cols) continue;
                const i = c + r * cols;
                ch[i] = 45; cls[i] = f > .45 ? L.cl || LAMP : WATER;
            }
        }
        drawBoat(null);                                                      // 映り込みが船に重ならないように、もう一度上から描く
        drawFisher();
    }

    // ===== ときどき通るもの: 屋形船 / 懐中電灯で散歩する人。どちらも一度に1つだけ =====
    // 屋形船は、ページを見ているあいだが 4 分たつごとに 1 回通る(タブが裏のあいだは数えない)
    // 散歩する人は保留中: ?walk を付けたときだけ出る
    // ?boat / ?walk ですぐ出る(確かめる用)
    const BOAT_EVERY = 240;
    // 屋形船の形(右へ進む向き。左へ進むときは左右を反転する)。
    // 上から: 反った屋根 / 軒下に並ぶ提灯 / 明かりのついた座敷と人影 / 船べり。へさきは少し反り上がる
    // 大きさは向こう岸の電車(1両 8 マス × 2 行)とつり合うように、30 マス × 4 行にしてある
    //     __/_____________________\__
    //       | o  o  o  o  o  o  o |
    //    ___|:.o.:.:o.::.o:.:.:o.:|___,
    //    \===========================/
    const BOATW = 30, BOATH = 4;
    const BOATR = (() => {
        const rows = Array.from({ length: BOATH }, () => Array.from({ length: BOATW }, () => [32, 0]));
        const set = (r, c, t, cl) => { rows[r][c] = [t.charCodeAt(0), cl]; };
        const WIN = ":.o.:.:o.::.o:.:.:o.:";                           // 座敷の明かり(: .)と人影(o)。21 マス
        for (let c = 4; c <= 24; c++) {
            set(0, c, "_", SC);
            set(1, c, (c - 4) % 3 === 1 ? "o" : " ", LANTERN);                 // 提灯のあいだも空白で塗る(さざなみが透けないように)
            const w = WIN[c - 4]; set(2, c, w, w === "o" ? SC_DIM : LAMP);
        }
        set(0, 1, "_", SC); set(0, 2, "_", SC); set(0, 3, "/", SC); set(0, 25, "\\", SC); set(0, 26, "_", SC); set(0, 27, "_", SC);
        set(1, 3, "|", SC_DIM); set(1, 25, "|", SC_DIM);
        for (const c of [0, 1, 2, 26, 27, 28]) set(2, c, "_", SC);
        set(2, 3, "|", SC); set(2, 25, "|", SC); set(2, 29, ",", SC);
        set(3, 0, "\\", SC); for (let c = 1; c <= 27; c++) set(3, c, "=", SC); set(3, 28, "/", SC);
        return rows;
    })();
    const FLIP = { 47: 92, 92: 47, 96: 39, 39: 96 };                        // / ↔ \、` ↔ '
    const BOATL = BOATR.map((row) => row.slice().reverse().map(([t, cl]) => [FLIP[t] || t, cl]));
    // ライブの前日と当日は、屋根の上に公演の日付と会場(12.20 @WWW)の看板を載せる。その日は最初の船が早めに来る。
    // 地名まで入れると船より長くなるので、会場名だけにする
    const LABEL = (() => {
        const s = SHOWS.today[0] || SHOWS.eve[0];
        return s ? ascii(s.date.slice(5).replace("-", ".") + (s.venue ? " @" + s.venue : "")) : "";
    })();
    let boat = null, boatAt = QS.has("boat") ? 1 : LABEL ? 15 + Math.random() * 10 : BOAT_EVERY;
    let walker = null, walkAt = QS.has("walk") ? 1.5 : Infinity;
    function stepVisitors(dt) {
        if (!SCN.ch) return;
        if (!boat && !walker && T > boatAt) {
            const dir = side();
            boat = { dir, x: dir > 0 ? -BOATW : S.cols, v: dir * S.cols / (45 + Math.random() * 20) };   // 45〜65 秒で渡る
        }
        if (!boat && !walker && T > walkAt) {
            const dir = side();
            walker = { dir, x: dir > 0 ? -14 : S.cols + 14, v: dir * S.cols / (32 + Math.random() * 10), t0: T };
        }
        if (boat) {
            boat.x += boat.v * dt;
            if (boat.dir > 0 ? boat.x > S.cols : boat.x < -BOATW) {
                boat = null; boatAt = QS.has("boat") ? T + 3 : boatAt + BOAT_EVERY; walkAt = Math.max(walkAt, T + (QS.has("walk") ? 3 : 25));
            }
        }
        if (walker) {
            walker.x += walker.v * dt;
            if (walker.dir > 0 ? walker.x > S.cols + 14 : walker.x < -14) {
                walker = null; walkAt = T + 3; boatAt = Math.max(boatAt, T + (QS.has("boat") ? 3 : 25));
            }
        }
    }
    // 屋形船: 提灯の明かりは川に映る
    function drawBoat(lights) {
        if (!boat) return;
        const { cols, ch, cls } = S, { hz, bank } = SCN;
        const hull = Math.min(bank - 2, Math.max(hz + BOATH, hz + Math.round((bank - hz) * .42)));
        const x0 = Math.round(boat.x), art = boat.dir > 0 ? BOATR : BOATL, top = hull - BOATH + (LABEL ? 0 : 1);
        // 日付の看板は、屋根のもう 1 段上、屋根の真ん中に載せる(左右を反転しない)
        if (LABEL && !lights) {
            const r = hull - BOATH, c0 = x0 + ((BOATW - LABEL.length) >> 1) + (boat.dir > 0 ? 0 : 1);
            for (let k = 0; k < LABEL.length; k++) {
                const c = c0 + k;
                if (r >= 0 && c >= 0 && c < cols && !hiddenCol(c, top, hull)) { ch[c + r * cols] = LABEL.charCodeAt(k); cls[c + r * cols] = LANTERN; }
            }
        }
        for (let rr = 0; rr < BOATH; rr++) {
            const r = hull - BOATH + 1 + rr;
            for (let cc = 0; cc < BOATW; cc++) {
                const [t, cl] = art[rr][cc], c = x0 + cc;
                if ((t === 32 && !cl) || c < 0 || c >= cols || hiddenCol(c, top, hull)) continue;
                const i = c + r * cols;
                ch[i] = t; cls[i] = cl;
                if (t === 111 && cl === LANTERN && lights) lights.push({ c, m: hull + 1, len: .5, cl: LANTERN });
            }
        }
    }
    // 懐中電灯の人: 姿はぼんやり。手もとの明かりと、前の草を照らす光の輪が目立つ
    function drawWalker() {
        if (!walker) return;
        const { cols, rows, ch, cls } = S, { bank } = SCN;
        const y = Math.min(rows - 1, bank + 3), x = Math.round(walker.x), d = walker.dir;
        const step = Math.floor((T - walker.t0) * 2.2) % 2;
        const put = (c, r, t, cl) => { if (c >= 0 && c < cols && r >= 0 && r < rows) { ch[c + r * cols] = t.charCodeAt(0); cls[c + r * cols] = cl; } };
        // 光の輪: 少し先の地面を、手前ほど明るく。手が揺れるので輪も少し揺れる
        const sway = Math.sin(T * 2.2 * Math.PI) * .6;
        for (let k = 2; k <= 13; k++) {
            const c = x + d * k, half = .6 + k * .22;
            for (let r = y - 1; r <= y + 2; r++) {
                const off = r - (y + .5 + sway * k / 13);
                if (Math.abs(off) > half || c < 0 || c >= cols || r < 0 || r >= rows) continue;
                const i = c + r * cols, near = k < 7 && Math.abs(off) < half * .6;
                if (ch[i] === 32) { if (hash(c, r) < .55) { ch[i] = hash(r, c) < .5 ? 46 : 44; cls[i] = near ? LAMP : SC; } }
                else if (cls[i] === SC_DIM) cls[i] = near ? LAMP : SC;
            }
        }
        put(x, y - 2, "o", SC_DIM);
        put(x, y - 1, "|", SC_DIM);
        put(x, y, step ? "^" : "|", SC_DIM);
        put(x + d, y - 1, "*", LAMP);                                        // 懐中電灯
    }

    // ===== 手前の岸で釣りをしている人(いつもいる)。ウキは光る電気ウキ =====
    // 川は左が上流で、右へ流れている。ウキは上流(左)へ投げ、流れにのってゆっくり右へ流れていく
    // (画面の右はしから出てしまってもよい)。流れたところで、また上流へ投げ直す。
    // 魚が釣れるのは、ページを見ているあいだが 8 分たつごとに 1 回だけ(タブが裏のあいだは数えない)。
    // ウキが画面の外にあるあいだは釣れず、見えるところに戻るまで待つ。
    // 釣れたあとはウキが上がっているので、少しして投げ直す
    // ?fish ですぐ釣れる / ?cast ですぐ投げ直す(確かめる用)
    const FISH_EVERY = 480, CAST_LEN = 2.6;
    // 404 ページでは魚は釣れず、ときどき「...」とつぶやく
    let fish = null, fishAt = QS.has("fish") ? 2.5 : LOST ? Infinity : FISH_EVERY, lostAt = LOST ? 3 : Infinity;
    let cast = null, castAt = QS.has("cast") ? 1.5 : Infinity;
    // ウキ: 竿先から x マス右(左はマイナス)・奥へ dr の位置に着水し、毎秒 v マスずつ右へ流れる。
    // x が until をこえたら投げ直す。null は上げてある
    const newBobber = (x0, t0) => ({ x0, t0, dr: Math.random() < .4 ? 1 : 0, v: .15 + Math.random() * .12, until: 3 + Math.random() * 18 });
    let bobber = newBobber(-18 + Math.random() * 16, 0), bobberSeen = true;
    const bx = (b) => b.x0 + b.v * (T - b.t0);                             // いまの x
    function stepFish() {
        if (!talk && T > lostAt) { talk = { text: "...", t0: T }; lostAt = T + 12 + Math.random() * 10; }
        if (!fish && !cast && bobber && bobberSeen && T > fishAt) fish = { t0: T };
        if (fish && T - fish.t0 > 3.4) {
            fish = null; bobber = null;
            fishAt = QS.has("fish") ? T + 8 : fishAt + FISH_EVERY;
            castAt = T + 2 + Math.random() * 3;
        }
        if (!fish && !cast && (T > castAt || (bobber && bx(bobber) > bobber.until))) {
            cast = { t0: T, from: bobber && { x: bx(bobber), dr: bobber.dr }, to: newBobber(-(10 + Math.random() * 12), 0) };
        }
        if (cast && T - cast.t0 > CAST_LEN) {
            bobber = cast.to; bobber.t0 = T; cast = null;
            castAt = QS.has("cast") ? T + 4 : Infinity;
        }
    }
    function drawFisher() {
        if (!SCN.ch) return;
        const { cols, rows, ch, cls } = S, { hz, bank } = SCN;
        const fx = Math.min(cols - 7, Math.round(cols * .91));               // 頭の位置。右にクーラーボックスを置くぶん空ける
        const put = (c, r, t, cl) => { if (c >= 0 && c < cols && r >= 0 && r < rows) { ch[c + r * cols] = t.charCodeAt(0); cls[c + r * cols] = cl; } };
        const u = fish ? T - fish.t0 : -1, v = cast ? T - cast.t0 : -1;
        FISHER = { c: fx, r: bank - 1 };                                     // 頭のマス(押すと合言葉の欄が出る)
        const tipC = fx - 6, tipR = bank - 4;                                // 竿先
        const at = (b) => ({ c: tipC + Math.round(b.x), r: Math.max(hz + 1, tipR + 1 - b.dr) });   // ウキが浮いているマス
        // 人: 岸のふちに、川のほうを向いて座っている(後ろ姿)。右に小さなクーラーボックス
        //    \_o
        //     /|\ [_]
        //     /_\
        put(fx - 1, bank - 1, "_", SC_DIM); put(fx, bank - 1, "o", SC_DIM);   // 竿を持つ手と頭
        put(fx - 1, bank, "/", SC_DIM); put(fx, bank, "|", SC_DIM); put(fx + 1, bank, "\\", SC_DIM);
        put(fx - 1, bank + 1, "/", SC_DIM); put(fx, bank + 1, "_", SC_DIM); put(fx + 1, bank + 1, "\\", SC_DIM);
        put(fx + 3, bank, "[", SC_DIM); put(fx + 4, bank, "_", SC_DIM); put(fx + 5, bank, "]", SC_DIM);
        // 曲が鳴っているあいだは、右手でひざを打って拍をとる
        if (music && musicT() >= 0 && (musicT() * music.h.bpm / 60) % 1 < .3) put(fx + 1, bank, "_", SC_DIM);
        drawTalk(put);
        // 竿: ふだんは手もとから左上の川へ。投げ直すときは、立てて → 後ろへ振りかぶって → 前へ振る
        const pull = u >= 0 && u < 1.4;                                      // 魚を引いているあいだは竿がしなる
        const pose = v < 0 ? "\\" : v < .7 ? "\\" : v < 1 ? "|" : v < 1.4 ? "/" : v < 1.55 ? "|" : "\\";
        for (let k = 0; k < 4; k++) {
            if (pose === "|") put(fx - 1, bank - 2 - k, "|", SC_DIM);
            else if (pose === "/") put(fx - 1 + k, bank - 2 - k, "/", SC_DIM);
            else put(fx - 2 - k, bank - 1 - k, k === 3 && pull ? "," : "\\", SC_DIM);
        }
        const float = (p, still) => {                                       // ウキ(ゆらゆら)と、その下の小さな波
            put(p.c, p.r, still || Math.sin(T * 1.7) > .3 ? "'" : ".", FLOAT);
            if (p.r + 1 < bank) put(p.c, p.r + 1, "-", WATER);
        };
        if (cast) {
            const to = at({ x: cast.to.x0, dr: cast.to.dr });
            if (v < .7 && cast.from) {
                // 巻き取る: ウキが竿先のほうへ寄ってくる
                const f = at(cast.from), p = v / .7;
                float({ c: Math.round(f.c + (tipC - f.c) * p), r: Math.round(f.r + (tipR - f.r) * p) }, true);
            } else if (v >= 1.55 && v < 2.2) {
                // 投げる: ウキが弧を描いて飛んでいく
                const p = (v - 1.55) / .65;
                put(Math.round(tipC + (to.c - tipC) * p), Math.round(tipR + (to.r - tipR) * p - Math.sin(p * Math.PI) * 2), "'", FLOAT);
            } else if (v >= 2.2) {
                // 着水: 小さなしぶき
                float(to, true);
                put(to.c - 1, to.r, "~", WATER); put(to.c + 1, to.r, "~", WATER);
            }
            return;
        }
        if (!bobber) return;                                                 // 釣れたあと、投げ直すまではウキがない
        // かかったら、その場で止まる(流されない)
        const b = at({ x: fish ? bobber.x0 + bobber.v * (fish.t0 - bobber.t0) : bx(bobber), dr: bobber.dr });
        bobberSeen = b.c < cols - 1;
        // ウキ: ふだんはゆらゆら。かかると沈み、水しぶき
        if (u < 0) float(b);
        else if (u < .5) {
            put(b.c, b.r, "~", WATER); put(b.c - 1, b.r, "~", WATER); put(b.c + 1, b.r, "~", WATER);
        } else if (u < 2.2) {
            // 魚が跳ねて、放物線を描いて手もとへ
            const p = (u - .5) / 1.7, c = Math.round(b.c + (fx - 2 - b.c) * p), r = Math.round(b.r - Math.sin(p * Math.PI) * 4 + (bank - 1 - b.r) * p);
            for (let q = 0; q < 3; q++) put(c - 1 + q, r, "><>"[q], 5);          // 手もと(右)へ向かう
            if (u < .9) { put(b.c - 1, b.r, "*", WATER); put(b.c + 1, b.r, "*", WATER); }
        }
    }

    // ===== 釣り人の頭を押すと、そばに小さな入力欄が出る(合言葉) =====
    // Enter を押すと、釣り人が頭の上で「...」とつぶやく。Esc か、ほかを押すと閉じる
    let FISHER = null, secret = null, talk = null;
    // 釣り人のつぶやき: 頭の上に、1 字ずつ出てきて、少しして消える
    function drawTalk(put) {
        if (!talk) return;
        const e = T - talk.t0, n = Math.min(talk.text.length, Math.floor(e / .35) + 1);
        if (e > talk.text.length * .35 + 1.8) { talk = null; return; }
        for (let i = 0; i < n; i++) put(FISHER.c - 1 + i, FISHER.r - 2, talk.text[i], 4);   // 4: 明るい毛の色(景色より目立つ)
    }
    function onFisher(x, y) {
        if (!FISHER || !S.cw) return false;
        const c = Math.floor(x / S.cw), r = Math.floor(y / S.chh);
        if (MASK && MASK[FISHER.c + FISHER.r * S.cols]) return false;        // 文字に隠れているときは押せない
        return Math.abs(c - FISHER.c) <= 1 && r >= FISHER.r - 1 && r <= FISHER.r;
    }
    function closeSecret() { if (secret) { secret.remove(); secret = null; } }
    function openSecret() {
        if (!secret) {
            secret = document.createElement("form");
            secret.className = "secret";
            secret.innerHTML = '<input type="text" maxlength="64" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="合言葉">';
            const input = secret.querySelector("input");
            // 景色のマス目にそろえて、つぶやきの 2 段上に出す。右はしは頭の 2 マス右
            secret.style.fontSize = Math.max(11, S.chh / 1.2) + "px";       // 小さい画面でも読める大きさは残す
            secret.style.right = Math.max(8, S.W - (FISHER.c + 2) * S.cw) + "px";
            secret.style.top = Math.max(8, (FISHER.r - 5) * S.chh) + "px";
            secret.addEventListener("submit", (e) => {
                e.preventDefault();
                const pass = input.value;
                if (!pass.trim()) return;
                input.value = "";
                if (music) { stopMusic(); return; }                          // 鳴っているあいだに Enter を押すと止まる
                tryTune(pass);
            });
            secret.addEventListener("keydown", (e) => { if (e.key === "Escape") closeSecret(); });
            document.body.appendChild(secret);
        }
        secret.querySelector("input").focus();
    }
    // ===== 合言葉が合うと、釣り人が曲を鳴らす =====
    // 曲と鳴らし方は tune.js(合言葉が入力されたときにだけ読む)。曲のデータは合言葉で暗号化してあり、
    // 復号できたら合っている。違えば今までどおり「...」とつぶやく。
    // 鳴っているあいだは、頭から音符が立ちのぼり、右手で拍をとる。Esc か、もう一度 Enter で止まる
    let music = null, tuneJs = null;                                         // music: { ctx, h: tune.js の play の返り値 }
    const loadTune = () => tuneJs || (tuneJs = new Promise((ok, ng) => {
        const s = document.createElement("script");
        s.src = "js/tune.js"; s.onload = ok; s.onerror = () => { tuneJs = null; ng(); };
        document.head.appendChild(s);
    }));
    async function tryTune(pass) {
        // 音を出す準備は、Enter を押したその場でしておく(あとからだとブラウザが音を止めることがある)
        const AC = window.AudioContext || window.webkitAudioContext;
        const ctx = AC ? new AC() : null;
        let song = null;
        try { await loadTune(); song = await window.TUNE.open(pass); } catch (e) { song = null; }
        if (!song || !ctx || music) { if (ctx) ctx.close().catch(() => {}); if (!song) talk = { text: "...", t0: T }; return; }
        ctx.resume().catch(() => {});
        music = { ctx, h: window.TUNE.play(ctx, song) };
    }
    function stopMusic() { if (music) { music.h.stop(); music = null; } }
    const musicT = () => (music ? music.ctx.currentTime - music.h.t0 : -1);   // 曲の中の秒。タブが裏のあいだは止まる
    function stepMusic() {
        if (music && musicT() > music.h.dur) { music.ctx.close().catch(() => {}); music = null; }
    }
    addEventListener("keydown", (e) => { if (e.key === "Escape") stopMusic(); });
    document.addEventListener("visibilitychange", () => {
        if (music) (document.hidden ? music.ctx.suspend() : music.ctx.resume()).catch(() => {});
    });
    // 頭から立ちのぼる音符。マス目に入れず、上から重ねて描く(なめらかに動かし、薄れさせるため)
    function drawNotes() {
        if (!music || !FISHER || !S.cw) return;
        repaint = true;                                                      // マス目の外に描くので、次のコマは全部描き直して消す
        const e = musicT(), { cw, chh, cols } = S, on = music.h.onsets;
        let prev = -9;
        for (let k = 0; k < on.length; k++) {
            if (on[k] - prev < .2) continue;                                 // 同時に鳴る音(和音)は 1 つにまとめる
            prev = on[k];
            const age = e - on[k];
            if (age < 0) break;
            if (age > 2.8) continue;
            const p = age / 2.8, side = k % 2 ? 1 : -1;
            const x = (FISHER.c + side * p * 2.5 + Math.sin(k * 2.3 + age * 2.4) * .7) * cw;
            const y = (FISHER.r - 1.6 - age * 2.2) * chh;
            const c = Math.floor(x / cw + .5), r = Math.floor(y / chh + .5);
            if (r < 0 || (MASK && c >= 0 && c < cols && MASK[c + r * cols])) continue;   // 文字の上には出さない
            g.globalAlpha = Math.min(1, age * 8) * Math.pow(1 - p, 1.3);
            g.fillStyle = COLORS[k % 3 ? FLOAT : LAMP];
            g.fillText(k % 5 === 2 ? "♫" : "♪", x, y);
        }
        g.globalAlpha = 1;
    }
    // 頭の上では指のカーソルにする
    addEventListener("pointermove", (e) => document.documentElement.classList.toggle("fisher-hover", onFisher(e.clientX, e.clientY)), { passive: true });
    // 開くのは click で(スマホでもキーボードが出るように)。入力欄の外を押したら閉じる
    addEventListener("click", (e) => {
        if (e.target.closest && e.target.closest(".secret")) return;
        if (onFisher(e.clientX, e.clientY)) openSecret(); else closeSecret();
    });

    // ===== 向こう岸の高架を、ときどき電車が通る(景色。犬は追わない) =====
    // ライブの当日は、1 本おきに、屋根の上に会場の看板(TODAY @WWW, Shibuya)を載せた電車が通る。
    // 1 行をまとめて描くので半角の字だけにする(全角が混ざると、その行のうしろがずれる)。読めるように少しゆっくり走る
    // (屋形船の看板も同じ。ascii() は function なので、上の屋形船のところからも使える)
    function ascii(s) { return s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[^\x20-\x7e]/g, "").replace(/\s+/g, " ").trim(); }
    const SIGN = SHOWS.today.length
        ? ascii("TODAY " + [...new Set(SHOWS.today.map((s) => (s.place ? "@" + s.place : s.name)))].join(" / ")) : "";
    let train = null, trainAt = 4 + Math.random() * 4, trainN = 0;
    function stepTrain(dt) {
        if (!train && T > trainAt && SCN.ch) {
            const sign = SIGN && trainN++ % 2 === 0 ? SIGN : "";
            // 看板を載せる電車は、看板より少し長くなるまで車両をつなぐ
            const n = 4 + ((Math.random() * 3) | 0), dir = side(), len = 9 * (sign ? Math.max(n, Math.ceil((sign.length + 6) / 9)) : n);
            // ふだんは 17〜24 秒、会場を流す電車は 30〜36 秒で画面を渡る
            train = { dir, len, sign, x: dir > 0 ? -len : S.cols, v: dir * S.cols / (sign ? 30 + Math.random() * 6 : 17 + Math.random() * 7) };
        }
        if (!train) return;
        train.x += train.v * dt;
        if (train.dir > 0 ? train.x > S.cols : train.x < -train.len) { train = null; trainAt = T + 20 + Math.random() * 30; }
    }

    // ===== なでた毛のずれ(粗いマス目に、ずれと速さを持たせてばねで戻す) =====
    const FG = 4;  // データ 4px ごと
    let fw, fh, fdx, fdy, fvx, fvy;
    function initFur() {
        fw = Math.ceil(W / FG) + 1; fh = Math.ceil(H / FG) + 1;
        fdx = new Float32Array(fw * fh); fdy = new Float32Array(fw * fh);
        fvx = new Float32Array(fw * fh); fvy = new Float32Array(fw * fh);
    }
    function furAt(x, y, out) {
        const gx = Math.min(fw - 2, Math.max(0, x / FG)), gy = Math.min(fh - 2, Math.max(0, y / FG));
        const i = gx | 0, j = gy | 0, tx = gx - i, ty = gy - j, k = j * fw + i;
        const m = k + fw;
        const xp = fdx[k] + (fdx[k + 1] - fdx[k]) * tx, xq = fdx[m] + (fdx[m + 1] - fdx[m]) * tx;
        const yp = fdy[k] + (fdy[k + 1] - fdy[k]) * tx, yq = fdy[m] + (fdy[m + 1] - fdy[m]) * tx;
        out.x = xp + (xq - xp) * ty; out.y = yp + (yq - yp) * ty;
    }
    function stroke(x, y, vx, vy) {
        const R = 12;
        for (let j = Math.max(0, ((y - R) / FG) | 0); j <= Math.min(fh - 1, (y + R) / FG); j++)
            for (let i = Math.max(0, ((x - R) / FG) | 0); i <= Math.min(fw - 1, (x + R) / FG); i++) {
                const d = Math.hypot(i * FG - x, j * FG - y) / R;
                if (d >= 1) continue;
                const k = j * fw + i, f = (1 - d) * .35;
                fdx[k] = Math.max(-5, Math.min(5, fdx[k] + vx * f));
                fdy[k] = Math.max(-5, Math.min(5, fdy[k] + vy * f));
            }
    }
    function relaxFur(k60) {
        for (let k = 0; k < fdx.length; k++) {
            fvx[k] = (fvx[k] - fdx[k] * .06 * k60) * Math.pow(.86, k60); fdx[k] += fvx[k] * k60;
            fvy[k] = (fvy[k] - fdy[k] * .06 * k60) * Math.pow(.86, k60); fdy[k] += fvy[k] * k60;
        }
    }

    // ===== 体の状態 =====
    // 首の向きはばね。ふだんはゆっくり、振り向くときだけ硬いばねにして一瞬で向く(少し行き過ぎて戻る)
    const spring = () => ({ x: 0, v: 0, t: 0 });
    const head = { yaw: spring(), pitch: spring(), roll: spring(), k: .012, damp: .8, Y: 0, R: 0, Pi: 0 };
    const gaze = { x: 0, y: 0, tx: 0, ty: 0 };                 // 目は首より先に動く
    const ears = [{ x: 0, y: 0, vx: 0, vy: 0 }, { x: 0, y: 0, vx: 0, vy: 0 }];
    const body = { jaw: 0, jawT: 0, lick: 0, perk: 0, pant: 0, shake: 0, breathRate: 1, phase: 0 };
    let blink = 0, blinkAt = 2, blinkT = -1, lid = 0;
    let sniffT = -1, sniffAt = 5;
    const P = { x: 0, y: 0, on: false, last: -10, px: 0, py: 0, petting: 0, speed: 0 };
    let T = 0;

    // ---- しぐさ ----
    // それぞれ w(出やすさ)、len(長さ)、start(始め)、run(経過秒 u, 長さ len)
    let act = null;
    const side = () => (Math.random() < .5 ? -1 : 1);
    const ACTS = {
        // あたりを見回す
        look: { w: 30, len: () => 1.6 + Math.random() * 2.5, start() { aim(side() * Math.random() * .8, (Math.random() - .5) * .6, 0, "soft"); } },
        // 物音がしたように、パッと振り向く。耳の付け根が上がり、向いたあとにまばたき
        snap: { w: 18, len: () => 1.4 + Math.random() * 1.6, start() {
            aim(side() * (.95 + Math.random() * .25), (Math.random() - .6) * .3, 0, "snap");
            body.perk = 1; blinkAt = T + .45;
        } },
        // 首をかしげる
        tilt: { w: 12, len: () => 1.3 + Math.random() * .8, start() { aim(head.yaw.t * .5, -.1, side() * (.2 + Math.random() * .08), "mid"); body.perk = .6; } },
        // ハッハッと息をする(口が開いて舌が見える)
        pant: { w: 11, len: () => 3 + Math.random() * 3, start() { aim(head.yaw.t * .4, -.15, 0, "soft"); },
            run(u, len) { body.pant = Math.min(1, u * 3, (len - u) * 3); } },
        // 鼻をぺろっ
        lick: { w: 10, len: () => .7, start() {}, run(u) { body.lick = Math.sin(Math.min(1, u / .55) * Math.PI); body.jawT = .18 * body.lick; } },
        // くんくん(少しうつむいて鼻を速く動かす)
        sniff: { w: 8, len: () => 1.4, start() { aim(head.yaw.t * .6, .35, 0, "mid"); sniffT = T; } },
        // あくび(口を大きく開けて、目を細める)
        yawn: { w: 5, len: () => 2.4, start() { aim(head.yaw.t * .3, -.35, side() * .06, "soft"); },
            run(u, len) { const e = Math.sin(Math.min(1, u / len) * Math.PI); body.jawT = Math.pow(e, .8); body.lidT = e * .75; } },
        // 寝ているときだけ: じっとしている / 耳がぴくっ / 深いため息
        rest: { w: 0, len: () => 4 + Math.random() * 5, start() {} },
        twitch: { w: 0, len: () => .7, start() { const e = ears[(Math.random() * 2) | 0]; e.vy -= 1.8; e.vx += (Math.random() - .5) * 1.6; } },
        sigh: { w: 0, len: () => 3.2, start() {}, run(u, len) { body.sigh = Math.sin(Math.min(1, u / len) * Math.PI); } },
        // ブルブルッと頭を振る
        shake: { w: 4, len: () => .95, start() { body.shake = 1; aim(0, 0, 0, "snap"); }, run(u, len) { body.shake = 1 - u / len; } },
    };
    function aim(yaw, pitch, roll, how) {
        head.yaw.t = yaw; head.pitch.t = pitch; head.roll.t = roll;
        gaze.tx = Math.max(-1, Math.min(1, (yaw - head.yaw.x) * 1.4)); gaze.ty = Math.max(-1, Math.min(1, (pitch - head.pitch.x) * .8));
        head.k = how === "snap" ? .11 : how === "mid" ? .035 : .012;
        head.damp = how === "snap" ? .7 : .8;
    }
    function begin(name) {
        const a = ACTS[name];
        act = { name, a, t0: T, len: a.len() };
        body.jawT = 0; body.pant = 0; body.lidT = 0; body.sigh = 0;
        if (name !== "shake") body.shake = 0;
        a.start();
    }
    function pick() {
        if (SLEEP) { const r = Math.random(); return r < .55 ? "rest" : r < .85 ? "twitch" : "sigh"; }
        const names = Object.keys(ACTS);
        let r = Math.random() * names.reduce((s, n) => s + ACTS[n].w, 0);
        for (const n of names) { r -= ACTS[n].w; if (r <= 0) return n; }
        return "look";
    }

    const toData = (cx, cy) => ({ x: (cx - S.ox) * S.k, y: (cy - S.oy) * S.k });
    function onMove(cx, cy) {
        const d = toData(cx, cy);
        if (P.on) {
            const o = {}; sample(d.x, d.y, o);
            P.speed = Math.max(P.speed, Math.hypot(d.x - P.px, d.y - P.py));
            if (o.a > .5) { stroke(d.x, d.y, d.x - P.px, d.y - P.py); P.petting = Math.min(1, P.petting + .06); }
        }
        P.px = d.x; P.py = d.y; P.x = d.x; P.y = d.y; P.on = true; P.last = T;
    }
    addEventListener("pointermove", (e) => onMove(e.clientX, e.clientY), { passive: true });
    addEventListener("pointerdown", (e) => {
        // 合言葉の欄や釣り人を押したときは、犬は反応しない
        if ((e.target.closest && e.target.closest(".secret")) || onFisher(e.clientX, e.clientY)) return;
        onMove(e.clientX, e.clientY);
        if (SLEEP) { ears.forEach((q) => { q.vy -= 1.4; }); return; }
        // 呼ばれたら、かしげるか、うれしくてハッハッするか、ぺろっ
        begin(["tilt", "tilt", "pant", "lick"][(Math.random() * 4) | 0]);
        ears.forEach((e) => (e.vy -= 1));
    });
    document.documentElement.addEventListener("mouseleave", () => { P.on = false; });
    addEventListener("blur", () => { P.on = false; });

    function stepSpring(s, k60) {
        s.v += (s.t - s.x) * head.k * k60;
        s.v *= Math.pow(head.damp, k60);
        s.x += s.v * k60;
    }
    let lastSnap = -10;
    function update(dt) {
        const k60 = dt * 60;
        const watching = P.on && T - P.last < 3;

        stepTrain(dt);
        stepShoot();
        stepShells();
        stepVisitors(dt);
        stepFish();
        stepMusic();
        // しぐさの切り替え。カーソルを見ているあいだは、見回すことが多い
        if (!(QS.has("act") && act) && (!act || T - act.t0 > act.len)) begin(watching && Math.random() < .6 ? "look" : pick());
        if (act.a.run) act.a.run(T - act.t0, act.len);

        // カーソルを見る。速く動かすと、パッとそっちを向く
        if (!SLEEP && watching && (act.name === "look" || act.name === "pant" || act.name === "snap")) {
            const yaw = Math.max(-1.1, Math.min(1.1, (P.x - HEAD.x) / 70));
            const pitch = Math.max(-1, Math.min(1, (P.y - HEAD.y) / 110));
            if (P.speed > 9 && T - lastSnap > 2.5 && Math.abs(yaw - head.yaw.x) > .5) {
                lastSnap = T; begin("snap"); aim(yaw, pitch, 0, "snap");
            } else if (act.name !== "snap") aim(yaw, pitch, head.roll.t, act.name === "pant" ? "soft" : "mid");
        }
        P.speed *= Math.pow(.7, k60);

        // ブルブル: 首を細かく左右にひねる。耳がばたつく
        let shakeRoll = 0, shakeYaw = 0;
        if (body.shake > 0) {
            const u = 1 - body.shake;
            shakeRoll = Math.sin(u * Math.PI * 2 * 5.5) * .32 * body.shake;
            shakeYaw = Math.sin(u * Math.PI * 2 * 5.5 + .8) * .35 * body.shake;
        }
        stepSpring(head.yaw, k60); stepSpring(head.pitch, k60); stepSpring(head.roll, k60);
        head.Y = head.yaw.x + shakeYaw; head.R = head.roll.x + shakeRoll; head.Pi = head.pitch.x;

        // 目は首より先に向き、首が追いつくと真ん中に戻る
        gaze.tx += (0 - gaze.tx) * Math.min(1, .03 * k60);
        gaze.ty += (0 - gaze.ty) * Math.min(1, .03 * k60);
        gaze.x += (gaze.tx - gaze.x) * Math.min(1, .35 * k60);
        gaze.y += (gaze.ty - gaze.y) * Math.min(1, .35 * k60);

        // 耳は頭より遅れてついてくる(ばね)
        const hx = head.Y * 6 + head.R * 22, hy = head.Pi * 4;
        ears.forEach((e) => {
            const tx = -(hx - (e.hx ?? hx)) * 6, ty = -(hy - (e.hy ?? hy)) * 6;
            e.vx += ((tx - e.x) * .05 - e.vx * .12) * k60; e.vy += ((ty - e.y) * .05 - e.vy * .12) * k60;
            e.x += e.vx * k60; e.y += e.vy * k60;
            e.hx = hx; e.hy = hy;
        });
        body.perk = Math.max(0, body.perk - .012 * k60);

        // 口: ハッハッは顎を小刻みに。息も速く浅くなる
        let jawT = body.jawT;
        if (body.pant > 0) jawT = Math.max(jawT, body.pant * (.62 + .12 * Math.sin(T * Math.PI * 2 * 2.7)));
        body.jaw += (jawT - body.jaw) * Math.min(1, .3 * k60);
        if (act.name !== "lick") body.lick = Math.max(0, body.lick - .1 * k60);
        body.breathRate += ((body.pant > .3 ? 6.5 : SLEEP ? .6 : 1) - body.breathRate) * Math.min(1, .05 * k60);
        body.phase += dt * Math.PI * 2 / 2.6 * body.breathRate;

        // まばたき: 2〜6秒に1回、たまに2回続けて。なでられると目を細める。ブルブル中はつむる
        P.petting = Math.max(0, P.petting - .01 * k60);
        const lidT = Math.max(P.petting > .3 ? .55 : 0, body.shake > 0 ? .9 : 0, body.lidT);
        lid += (lidT - lid) * Math.min(1, .08 * k60);
        if (T > blinkAt) { blinkT = T; blinkAt = T + 2 + Math.random() * 4; if (Math.random() < .2) blinkAt = T + .35; }
        const bt = (T - blinkT) / .16;
        blink = Math.max(lid, bt >= 0 && bt < 1 ? Math.sin(bt * Math.PI) : 0);
        if (T > sniffAt) { sniffT = T; sniffAt = T + (SLEEP ? 8 + Math.random() * 10 : 4 + Math.random() * 7); }
        stepZ();
        relaxFur(k60);
    }


    // ===== 寝ているときの zzz =====
    // 頭の右上から、. → z → Z と育ちながら、ゆらゆら上っていって消える。3つ続けて出て、少し休む
    const ZZ = [];
    let zzAt = 1.2, zzN = 0;
    function stepZ() {
        if (!SLEEP) return;
        if (T > zzAt) {
            ZZ.push({ t0: T, w: Math.random() * 6.3, side: zzN % 2 ? 1 : -1 });
            zzN = (zzN + 1) % 3; zzAt = T + (zzN ? .75 : 2.6 + Math.random() * 1.6);
        }
        for (let i = ZZ.length - 1; i >= 0; i--) if (T - ZZ[i].t0 > ZLIFE) ZZ.splice(i, 1);
    }
    // . → z → Z → 字を組んだ大きな Z と育ちながら、ふわふわ左右に揺れて上っていく。
    // 出てすぐ「ぽん」と少し跳ね、最後は小さな . に散って消える
    const ZLIFE = 4.2;
    const BIGZ = ["___", " / ", "/__"];
    function drawZ() {
        if (!SLEEP) return;
        const { cols, rows, cw, chh, ch, cls, k } = S;
        const x0 = S.ox + (HEAD.x + 14) / k, y0 = S.oy + 4 / k;            // 頭のてっぺんの右上
        const sc = Math.min(1.25, Math.max(.6, S.H / 800));
        const put = (x, y, code, cl) => {
            const c = Math.floor(x / cw), r = Math.floor(y / chh);
            if (c < 0 || c >= cols || r < 0 || r >= rows) return;
            ch[c + r * cols] = code; cls[c + r * cols] = cl;
        };
        for (const z of ZZ) {
            const u = (T - z.t0) / ZLIFE;
            const pop = Math.sin(Math.min(1, u / .08) * Math.PI) * 10;         // 出た瞬間に少し跳ねる
            const sway = Math.sin(u * 7.5 + z.w) * (8 + u * 26) * z.side;     // 上るほど大きく揺れる
            const x = x0 + (u * 110 + sway) * sc, y = y0 - (u * 210 + pop) * sc;
            const cl = u > .88 ? 2 : u > .74 ? 3 : u > .1 ? 5 : 4;             // 白く出て、消える前に暗く
            if (u < .1) put(x, y, 46, cl);                                      // .
            else if (u < .26) put(x, y, 122, cl);                               // z
            else if (u < .44) put(x, y, 90, cl);                                // Z
            else if (u < .9) {                                                  // 字を組んだ大きな Z
                for (let rr = 0; rr < 3; rr++) for (let cc = 0; cc < 3; cc++) {
                    const code = BIGZ[rr].charCodeAt(cc);
                    if (code !== 32) put(x + (cc - 1) * cw, y + (rr - 2) * chh, code, cl);
                }
            } else {                                                            // 散って消える
                const e = (u - .9) / .1;
                for (let q = 0; q < 4; q++) put(x + Math.cos(q * 1.6 + z.w) * e * cw * 3, y - chh - Math.sin(q * 1.6 + z.w) * e * chh * 1.5, 46, 2);
            }
        }
    }

    // ===== 1コマ描く =====
    function draw() {
        const { cols, rows, cw, ch, cls, k } = S;
        if (maskOld) buildMask();
        drawScene();
        S.bot.fill(-1);
        // 黒目に映る光: 目ごとに、左上に強い光、右下に弱い光を1文字ずつ。見ている方へ少し寄る。
        // 光を置きたい点(写真の上の位置)に、いちばん近いところを写しているマスを探しておく
        const GLINT = [];
        EYES.forEach((E) => {
            GLINT.push({ x: E.x + (-.3 + gaze.x * .3) * 6.2, y: E.y + (-.3 + gaze.y * .25) * 5.7, ch: 42, cl: 5, d: 1e9, i: -1 });
            GLINT.push({ x: E.x + (.38 + gaze.x * .3) * 6.2, y: E.y + (.38 + gaze.y * .25) * 5.7, ch: 46, cl: 4, d: 1e9, i: -1 });
        });
        if (CLOSED) CLOSED.forEach((E) => GLINT.push({ x: E.x, y: E.y + .4, ch: 45, cl: 5, d: 1e9, i: -1, closed: true }));
        if (CLAWS) CLAWS.forEach((E) => GLINT.push({ x: E.x, y: E.y, ch: 46, cl: 5, d: 1e9, i: -1, always: true }));
        const breath = Math.sin(body.phase) * (body.pant > .3 ? .55 : 1) + (body.sigh || 0) * 1.4;
        const sn = T - sniffT, sniffLen = act && act.name === "sniff" ? 1.3 : .5;
        const sniff = sniffT >= 0 && sn < sniffLen ? Math.sin(sn * Math.PI * 2 * 8) * (1 - sn / sniffLen) : 0;
        const cr = Math.cos(head.R), sr = Math.sin(head.R);
        const tx = head.Y * 6, ty = head.Pi * 4 - breath * .6;
        // 犬のまわりのマスだけ調べる(マスごとの決まった値は buildCells で用意してある)
        const up0 = body.perk * 2.6 + Math.max(0, -head.R * EAR_IN[0]) * 9, up1 = body.perk * 2.6 + Math.max(0, -head.R * EAR_IN[1]) * 9;
        const ex0 = ears[0].x + EAR_IN[0] * body.perk * 1.2, ex1 = ears[1].x + EAR_IN[1] * body.perk * 1.2;
        const ey0 = ears[0].y - up0, ey1 = ears[1].y - up1;
        for (let n = 0; n < CELLS.length; n += CELL) {
            const x = CELLS[n], y = CELLS[n + 1], wHead = CELLS[n + 2], wBody = CELLS[n + 7], i = CELLS[n + 8];
            let dx = 0, dy = 0;
            if (wHead > .001) {
                const px = x - NECK.x, py = y - NECK.y;
                const qx = NECK.x + px * cr - py * sr + tx, qy = NECK.y + px * sr + py * cr + ty;
                // 顔の真ん中は輪郭より少し多く動かす(首を振ると立体に見える)
                const face = CELLS[n + 3], w0 = CELLS[n + 4], w1 = CELLS[n + 5];
                dx += (qx - x + head.Y * 3 * face) * wHead;
                dy += (qy - y + head.Pi * 2 * face) * wHead;
                // 気になる音で耳の付け根が上がる。かしげたとき上になる側の耳も少し上がる
                dx += ex0 * w0; dy += ey0 * w0;
                dx += ex1 * w1; dy += ey1 * w1;
                dy += sniff * 1.1 * CELLS[n + 6];
            }
            // 息をすると胸がふくらむ
            if (wBody > .001) {
                if (SLEEP) { dx += (x - CHEST.x) * .008 * breath * wBody; dy += (y - CHEST.y) * .028 * breath * wBody; }
                else { dx += (x - CHEST.x) * .014 * breath * wBody; dy += (y - CHEST.y) * .01 * breath * wBody; }
            }
            furAt(x, y, fur);
            dx += fur.x; dy += fur.y;
            if (!nearDog(x - dx, y - dy)) continue;
            // 犬のいるマスは、うしろの景色を消す(黒い毛や黒目のところも)
            sample(x - dx, y - dy, smp2);
            if (smp2.a > .3) { ch[i] = 32; cls[i] = 0; if (SLEEP) { const c = i % cols, r = (i - c) / cols; if (r > S.bot[c]) S.bot[c] = r; } }
            for (const G of GLINT) { const d = (x - dx - G.x) ** 2 + (y - dy - G.y) ** 2; if (d < G.d) { G.d = d; G.i = i; } }
            // マスの中の 2×4 か所の明るさを調べて、その形にいちばん近い字を選ぶ
            let any = false, sum = 0;
            GL.tongue = 0;
            for (let q = 0; q < NSUB; q++) {
                const v = look(x + SUB[q * 2] - dx, y + SUB[q * 2 + 1] - dy);
                TGT[q] = v; sum += v; if (v > 0) any = true;
            }
            if (!any) continue;
            if (GL.tongue >= 3) { ch[i] = GL.tongue >= 6 ? 85 : 61; cls[i] = TONGUE; continue; }      // U か =
            // 平らなところは明るさだけで字を選ぶ。明暗の差があるところだけ形の合う字にする
            const mean = sum / NSUB;
            let vr = 0;
            for (let q = 0; q < NSUB; q++) vr += (TGT[q] - mean) ** 2;
            if (vr / NSUB < .012) {
                const c = i % cols, r = (i - c) / cols;
                const q = Math.round(mean * (RAMP.length - 1) + BAYER[(r & 3) * 4 + (c & 3)] * .9);
                const code = RAMP.charCodeAt(Math.max(0, Math.min(RAMP.length - 1, q)));
                if (code !== 32) { ch[i] = code; cls[i] = 1 + Math.min(4, Math.max(0, Math.floor(mean * 5.6))); }
                continue;
            }
            let best = 0, bestD = 1e9;
            for (let gi = 0; gi < GL.n; gi++) {
                let d = 0;
                const o = gi * NSUB;
                for (let q = 0; q < NSUB && d < bestD; q++) { const e = TGT[q] - GL.cov[o + q]; d += e * e; }   // 負けが決まったら打ち切る
                if (d < bestD) { bestD = d; best = gi; }
            }
            const code = GL.codes[best];
            if (code === 32) continue;
            ch[i] = code; cls[i] = 1 + Math.min(4, Math.max(0, Math.floor(sum / NSUB * 5.6)));
        }
        const near = (cw * k) ** 2;
        for (const G of GLINT) if (G.i >= 0 && G.d < near && (blink < .45 || G.closed || G.always)) {
            ch[G.i] = G.ch; cls[G.i] = G.cl;
            if (G.closed) for (const o of [-1, 1]) { const q = G.i + o; if (q >= 0 && q < ch.length) { ch[q] = 45; cls[q] = 5; } }
        }
        if (SLEEP && QS.get("shadow") !== "0") for (let c = 0; c < cols; c++) if (S.bot[c] >= 0)
            for (let r = S.bot[c] + 1; r < rows; r++) { ch[c + r * cols] = 32; cls[c + r * cols] = 0; }
        drawZ();
        if (MASK) for (let i = 0; i < MASK.length; i++) if (MASK[i]) { ch[i] = 32; cls[i] = 0; }
        paint();
        drawNotes();
    }

    // ===== ページを移っても、景色を続きから描く =====
    // 移る前のページが、時刻と電車・屋形船・ウキの様子を sessionStorage に残し、次のページが 10 秒以内なら続きから描く。
    // 星や窓は画面の大きさで決まるので、同じ大きさなら同じ場所に出る。
    // 電車と船の位置は、マスの数ではなく画面の幅に対する割合で残す(寝ている犬のトップは、マスの大きさが違うため)
    const KEEP = "scene";
    addEventListener("pagehide", () => {
        if (!S.cols || QS.has("sim")) return;
        const rel = (o) => o && Object.assign({}, o, { x: o.x / S.cols, v: o.v / S.cols });
        // 投げ直しや魚の途中なら、投げ終わったところから続ける
        const b = cast ? Object.assign({}, cast.to, { t0: T }) : fish ? null : bobber;
        try {
            sessionStorage.setItem(KEEP, JSON.stringify({ at: Date.now(), T, shootAt, train: rel(train), trainAt, trainN,
                boat: rel(boat), boatAt, bobber: b, castAt: fish ? T + 2 : castAt, fishAt }));
        } catch (e) { /* 保存できなければ、ふつうに最初から描く */ }
    });
    function restore() {
        let s = null;
        try { s = JSON.parse(sessionStorage.getItem(KEEP)); sessionStorage.removeItem(KEEP); } catch (e) { s = null; }
        if (!s || !(Date.now() - s.at < 10000) || QS.has("sim")) return;
        const gap = (Date.now() - s.at) / 1000;
        const abs = (o) => o && Object.assign({}, o, { x: (o.x + o.v * gap) * S.cols, v: o.v * S.cols });
        T = s.T + gap; shootAt = s.shootAt; shellAt += T;
        train = abs(s.train); trainAt = s.trainAt; trainN = s.trainN;
        boat = abs(s.boat); boatAt = s.boatAt;
        bobber = s.bobber; castAt = s.castAt === null ? Infinity : s.castAt;
        if (!LOST && !QS.has("fish")) fishAt = s.fishAt === null ? FISH_EVERY : s.fishAt;
    }

    // ===== ループ(1秒に30コマ。タブが裏なら止める。動きを減らす設定なら1コマだけ) =====
    const FPS = 30;
    let last = 0;
    function frame(now) {
        requestAnimationFrame(frame);
        if (last && now - last < 1000 / FPS - 4) return;
        const dt = last ? Math.min(.05, (now - last) / 1000) : 0;
        last = now;
        if (document.hidden) return;
        T += dt;
        update(dt);
        draw();
    }
    const FONT = document.fonts ? document.fonts.load('16px "M PLUS 1 Code"', CHARS + RAMP) : Promise.resolve();
    const fontReady = Promise.race([FONT, new Promise((r) => setTimeout(() => r("late"), 3000))]);
    fontReady.catch(() => {}).then((how) => {
        resize();
        restore();
        // フォントが 3 秒で届かなかったら、代わりの字で描き始めて、届いたところでマス目を作り直す
        if (how === "late") FONT.then(() => { resize(); if (REDUCE) draw(); }).catch(() => {});
        // 大きさが本当に変わったとき(回転、ウィンドウの幅を変えたときなど)だけ作り直す
        addEventListener("resize", () => {
            if (canvas.clientWidth === S.W && canvas.clientHeight === S.H && ratio() === S.dpr) return;
            resize(); if (REDUCE) draw();
        });
        // 文字の位置が変わるとき: スクロール、MEMBERS の開閉や入力欄の大きさ、あとから出る文(/note の「届きました」)、日本語のフォントが届いたとき
        if (!UNDER) {
            addEventListener("scroll", moved, { passive: true });
            if (window.ResizeObserver) new ResizeObserver(moved).observe(SITE);
            new MutationObserver(moved).observe(SITE, { childList: true, characterData: true, subtree: true });
            document.querySelectorAll(".site details").forEach((d) => d.addEventListener("toggle", moved));
            if (document.fonts) document.fonts.addEventListener("loadingdone", moved);
        }
        // 裏にあるあいだに、ブラウザが canvas の中身を捨てることがある。戻ってきたら判子を作り直して、全部描き直す
        document.addEventListener("visibilitychange", () => { if (!document.hidden) { buildAtlas(); if (REDUCE) draw(); } });
        canvas.addEventListener("contextrestored", () => { resize(); if (REDUCE) draw(); });
        // リンクにカーソルが乗ると、耳がぴくっと上がる
        document.querySelectorAll(".site a").forEach((a) => a.addEventListener("pointerenter", () => { body.perk = Math.max(body.perk, .8); }));
        if (QS.has("sim")) {
            let a = 7; Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
            if (QS.has("act")) begin(QS.get("act"));
            const n = Math.round(+QS.get("sim") * 30);
            for (let i = 0; i < n; i++) { T += 1 / 30; update(1 / 30); }
            draw(); addEventListener("resize", () => draw());
            let ms = 0; if (QS.has("bench")) { const t0 = performance.now(); for (let i = 0; i < 100; i++) { T += 1 / 30; update(1 / 30); draw(); } ms = +((performance.now() - t0) / 100).toFixed(1); }
            document.title = JSON.stringify({ ms, T: +T.toFixed(2), act: act && act.name, z: ZZ.length });
        } else if (REDUCE) draw(); else requestAnimationFrame(frame);
    });
})();
