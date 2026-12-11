// /chords のページ(layouts/chords.html)。曲を流しながら、いまのコードと押さえ方を横長の指板に出す。
// 曲のデータ。
// sections: 同じ並び(loop)を何周か(times)くりかえすかたまり。start は最初の 1 拍目の時刻(秒)。
// loop: [コード, 拍数]。times を書かないと曲の終わりまでくりかえす。
// shapes: 6 弦 → 1 弦の順のフレット。x はミュート
const SONGS = [
    {
        id: 'sudori', title: 'Sudori', src: 'audio/sudori.mp3',
        bpm: 74.99,     // 1 周 6.4 秒 = 2 小節(8 拍)
        sections: [
            { start: 1.62, times: 34, loop: [['AM7(9)', 1], ['F#m7(9)', 1], ['A/B', 1], ['B7', 1], ['EM7(9)', 2], ['C#7(♭13)', 1], ['C#7', 1]] },
            { start: 219.22, times: 1, loop: [['AM7(9)', 2], ['F#m7(9)', 2]] },   // つなぎ。ここだけ解析があいまい
            { start: 222.42, times: 12, loop: [['AM7(9)', 1], ['F#m7(9)', 1], ['A/B', 1], ['B7', 1], ['EM7(9)', 2], ['C#7(♭13)', 1], ['C#7', 1]] },
            { start: 299.23, times: 1, loop: [['AM7(9)', 8]] },                   // 最後は AM7(9) をのばして終わり
        ],
        // 度数(キー E)。コードの帯に小さく出す
        key: 'E',
        degrees: {
            'AM7(9)': 'IVM7', 'F#m7(9)': 'IIm7', 'A/B': 'V7sus4', 'B7': 'V7',
            'EM7(9)': 'IM7', 'C#7(♭13)': 'VI7', 'C#7': 'VI7',
        },
        teaser: 'II V I、セカンダリードミナント、♭13 が 5 度に落ちる動き',
        about: `
<p class="prog">キー E<span> · </span>75 BPM<span> · </span>IVM7 | IIm7 | V7sus4 | V7 | IM7 | VI7(♭13) → VI7</p>
<p>2 小節でひと回りする進行です。</p>
<p>まん中の F#m7(9) → B7 → EM7(9) は、ジャズでいちばん基本的な <span class="term" data-term="II V I">II V I</span> になっています。その手前に AM7(9) を置いて、<span class="term" data-term="サブドミナント">サブドミナント</span> の IV → II から、なめらかに II V I へ入っていく形です。</p>
<p>A/B は、B7sus4(9) に近い響きの <span class="term" data-term="分数コード">分数コード</span> です。<span class="term" data-term="sus4">sus4</span> の宙ぶらりんな響きで 1 拍ひっぱってから、次の B7 に落ち着きます。</p>
<p>後半の C#7 は、F#m7 へ向かう <span class="term" data-term="セカンダリードミナント">セカンダリードミナント</span> です。I → VI7 → II → V と回る <span class="term" data-term="I VI II V">I VI II V</span> の流れですが、すぐには F#m7 に行かず、一度 AM7(9) をはさんでいます。AM7 は F#m7(9) からルートを抜いた音と同じなので、たどり着いたようで、まだ着いていない。次の拍で、ようやく F#m7(9) に戻ります。</p>
<p>C#7(♭13) から C#7 へは、2 弦の A を G# に半音下げています。<span class="term" data-term="♭13">♭13</span> が 5 度に落ちる動きで、<span class="term" data-term="ドミナント">ドミナント</span> のコードでよく使われる半音の動きです。</p>
<p>ほとんどのコードに 9 度の <span class="term" data-term="テンション">テンション</span> が乗っていて、最後の EM7(9) まで乗せたままです。どこにも着地しきらない、ふわっとした響きは、そこから来ています。</p>`,
        shapes: {
            'AM7(9)': 'x 12 11 13 12 x',
            'F#m7(9)': 'x 9 7 9 9 x',
            'A/B': '7 x 7 6 5 x',
            'B7': '7 x 7 8 7 x',
            'EM7(9)': 'x 7 6 8 7 x',
            'C#7(♭13)': '9 x 9 10 10 x',
            'C#7': '9 x 9 10 9 x',     // C#7(♭13) の 2 弦 10fr を 9fr に下げる
        },
    },
];

const $ = (id) => document.getElementById(id);

// 解説の中の用語。マウスを乗せる(スマホでは押す)と意味が出る
const GLOSSARY = {
    'II V I': 'キーの 2 番目・5 番目・1 番目の音から作ったコードを順に弾く進行。不安定な V から、安定した I に落ち着く流れになる。この曲(キー E)では F#m7 → B7 → EM7。',
    'サブドミナント': 'コードの役割のひとつ。落ち着いたトニック(I)から少し動き出す感じを出すコードで、キーの IV と IIm がこれにあたる。',
    'ドミナント': 'キーの V のコード。不安定で、トニック(I)に戻りたがる響きを持つ。',
    'セカンダリードミナント': 'I 以外のコードに向けて、一時的に置くドミナント。ここでは C#7 が、F#m7(IIm)へ向かうドミナントになっている。',
    'I VI II V': 'I → VI → II → V と回る進行。最後の V から最初の I へ自然に戻れるので、何度でもくり返せる。ジャズでは「循環コード」とも呼ばれる。',
    '分数コード': '「A/B」のように、コード(A)の下に別のベースの音(B)を鳴らす書き方。',
    'sus4': '3 度の代わりに 4 度を鳴らすコード。明るいとも暗いとも決まらない、宙に浮いたような響きになる。',
    '♭13': '13 度(6 度と同じ音)を半音下げた音。ドミナントのコードに足して、緊張感を強める。',
    'テンション': 'コードの基本の音(ルート・3 度・5 度・7 度)の上に足す、9 度・11 度・13 度の音。響きに色や広がりが出る。',
};
const audio = $('audio');
let song, beatSec, events = [], cycles = [];
const baseTitle = document.title;   // レイアウトが出す「Chords | Pistachio Studio」

// ---- キーのダイアトニックコード ----
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const DIA = [[0, 'M7'], [2, 'm7'], [4, 'm7'], [5, 'M7'], [7, '7'], [9, 'm7'], [11, 'm7(♭5)']];
const romanIndex = (deg) => (deg ? ROMAN.indexOf(deg.match(/^(VII|VI|V|IV|III|II|I)/)?.[1]) : -1);
function drawDiatonic(curName, nextName) {
    const el = $('dia');
    if (!song.key) { el.innerHTML = ''; $('diaNote').textContent = ''; return; }
    const kp = NAMES.indexOf(song.key);
    const curDeg = song.degrees?.[curName], nextDeg = song.degrees?.[nextName];
    const ci = romanIndex(curDeg), ni = romanIndex(nextDeg);
    // ダイアトニックの形と違う(VI7 など)ときは、その段に実際の度数を出して * を付ける
    const diaDeg = (i) => ROMAN[i] + DIA[i][1];
    const isOut = (deg, i) => deg && !deg.startsWith(diaDeg(i)) && !(i === 4 && deg.startsWith('V7'));
    el.innerHTML = DIA.map(([semi, q], i) => {
        // いまのコードと次のコードの段は、実際のコード(A/B や C#7 など)を出す
        const [deg, name] = i === ci ? [curDeg, curName] : i === ni ? [nextDeg, nextName] : [null, null];
        const out = deg && isOut(deg, i);
        const cls = [i === ci ? 'on' : '', i === ni && i !== ci ? 'nx' : '', out ? 'out' : ''].join(' ');
        const roman = deg ?? diaDeg(i);
        const chord = name ? name.replace(/\(.*/, '') : NAMES[(kp + semi) % 12] + q;
        return `<div class="${cls}"><span class="r">${wrapName(roman)}</span><span class="c">${wrapName(chord)}</span></div>`;
    }).join('');
    $('diaNote').textContent = ci >= 0 && isOut(curDeg, ci)
        ? `* ${curDeg} は キー ${song.key} の外の音を使ったコード(ダイアトニックでは ${diaDeg(ci)})`
        : '';
}

// ---- 横長の指板に描く ----
const FRETS = 15;
const parse = (name) => (name && song.shapes[name] ? song.shapes[name].split(' ').map((v) => (v === 'x' ? -1 : +v)) : null);
// セーハ: 同じフレットを 3 本以上で押さえ、その間の弦がそれより浅くないとき
function barreOf(frets) {
    const out = {};
    for (const f of new Set(frets.filter((v) => v > 0))) {
        const idx = frets.map((v, i) => (v === f ? i : -1)).filter((i) => i >= 0);
        if (idx.length < 3) continue;
        const a = idx[0], b = idx[idx.length - 1];
        if (frets.slice(a, b + 1).every((v) => v >= f)) out[f] = [a, b];
    }
    return out;
}
// 度数。開放弦の音(6 弦 → 1 弦)と、ルートからの半音の数で決める。C = 0
const OPEN = [4, 9, 2, 7, 11, 4];
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function rootPc(name) {
    const m = name.match(/^([A-G])([#♯b♭]?)/);
    return (PC[m[1]] + (m[2] === '#' || m[2] === '♯' ? 1 : m[2] ? -1 : 0) + 12) % 12;
}
function degree(name, semis) {
    const q = name.replace(/\/.*/, '').slice(1);            // 分数コードは / の左のコードで数える
    const minor = /^[#♯b♭]?m(?!aj)/.test(q);
    const has = (t) => q.includes(t);
    return [
        'R', '♭9', '9', minor ? '♭3' : '#9', '3', has('sus4') ? '4' : '11',
        has('♭5') || has('b5') ? '♭5' : '#11', '5', has('13') ? '♭13' : '#5',
        has('13') ? '13' : '6', '♭7', '7',
    ][semis];
}
const fretW = (n) => Math.round(64 * Math.pow(2, -(n - 1) / 12));   // 1 フレット 64px → 15 フレット 28px
function drawBoard(curName, nextName) {
    const cur = parse(curName), nxt = parse(nextName);
    const bars = cur ? barreOf(cur) : {};
    const rp = cur ? rootPc(curName) : 0;
    const deg = (i, f) => degree(curName, (OPEN[i] + f - rp + 120) % 12);
    const el = $('board');
    const cols = [];
    for (let n = FRETS; n >= 1; n--) cols.push(`${fretW(n)}px`);
    cols.push('26px');   // 開放とミュートの印(ナットの右)
    el.style.gridTemplateColumns = cols.join(' ');
    const html = [];
    for (let i = 0; i < 6; i++) {             // 上から 6 弦 → 1 弦
        const sw = `${i < 3 ? 2 : 1}px`;      // 低い 3 本は太く
        for (let n = FRETS; n >= 1; n--) {
            let mark = '';
            const bar = bars[n];
            if (cur && cur[i] === n) { const d = deg(i, n); mark = `<b class="dot${d === 'R' ? ' root' : ''}">${d}</b>`; }
            else if (bar && i >= bar[0] && i <= bar[1]) mark = '<b class="bar">┃</b>';
            else if (nxt && nxt[i] === n) mark = '<b class="ghost">○</b>';
            html.push(`<span class="s${n === 1 ? ' nut' : ''}" style="--sw:${sw}">${mark}</span>`);
        }
        const o = cur ? (cur[i] < 0 ? '×' : cur[i] === 0 ? 'o' : '') : '';
        html.push(`<span class="open">${o ? `<b>${o}</b>` : ''}</span>`);
    }
    // 下にフレット番号。ポジションマークのあるフレットは明るく
    for (let n = FRETS; n >= 1; n--) html.push(`<span class="n${[3, 5, 7, 9, 12, 15].includes(n) ? ' mk' : ''}">${n}</span>`);
    html.push('<span class="n"></span>');
    el.innerHTML = html.join('');
    // 狭い画面では、押さえているあたりが見えるように横にずらす
    const wrap = $('boardwrap');
    if (cur && wrap.scrollWidth > wrap.clientWidth) {
        const pressed = cur.filter((f) => f > 0);
        const mid = (Math.min(...pressed) + Math.max(...pressed)) / 2;
        let x = 0;
        for (let n = FRETS; n > mid; n--) x += fretW(n);
        wrap.scrollTo({ left: x - wrap.clientWidth / 2, behavior: 'smooth' });
    }
}

// ---- データを「何秒に何のコード」の並びに広げる ----
function expand(duration) {
    events = []; cycles = [];
    song.sections.forEach((sec, si) => {
        const loopBeats = sec.loop.reduce((s, c) => s + c[1], 0);
        const nextStart = song.sections[si + 1]?.start ?? duration;
        const times = sec.times ?? Math.ceil((nextStart - sec.start) / (loopBeats * beatSec));
        for (let k = 0; k < times; k++) {
            const t0 = sec.start + k * loopBeats * beatSec;
            if (t0 >= duration - 0.5) break;   // 終わりぎわに始まる周は出さない
            cycles.push({ t: t0, sec: si, first: events.length });
            let b = 0;
            sec.loop.forEach(([name, n], li) => {
                events.push({ t: t0 + b * beatSec, name, beats: n, sec: si, li, cycle: cycles.length - 1 });
                b += n;
            });
        }
    });
}

// 狭いところで ( の前で折り返せるように
const wrapName = (n) => n.replace('(', '<wbr>(');

function fmt(s) { s = Math.max(0, s); return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`; }

// ---- 1 周ぶんの帯 ----
let beatCells = [], stripSec = -1;
function buildStrip(si) {
    const sec = song.sections[si];
    const el = $('beats');
    el.innerHTML = '';
    beatCells = sec.loop.map(([name, n]) => {
        const d = document.createElement('div');
        d.style.flex = `${n} 1 0`;
        d.innerHTML = `<i></i>${wrapName(name)}<small>${song.degrees?.[name] ?? ''}</small>`;
        el.appendChild(d);
        return d;
    });
    stripSec = si;
}

// ---- 曲全体のコード譜 ----
let rowEls = [];
function buildChart() {
    const el = $('chart');
    el.innerHTML = '';
    rowEls = cycles.map((c, ci) => {
        const loop = song.sections[c.sec].loop;
        const row = document.createElement('div');
        row.className = 'row';
        row.innerHTML = `<span class="t">${fmt(c.t)}</span>` +
            loop.map(([n, b]) => `<span class="c" style="flex:${b} 1 0">${wrapName(n)}</span>`).join('');
        row.onclick = () => { audio.currentTime = Math.max(0, c.t) + 0.01; if (audio.paused) audio.play(); };
        el.appendChild(row);
        return row;
    });
}

// ---- 曲を選ぶ ----
function load(id) {
    song = SONGS.find((s) => s.id === id) || SONGS[0];
    beatSec = 60 / song.bpm;
    document.title = `${song.title} | ${baseTitle}`;
    $('about').innerHTML = song.about ?? '';
    $('teaser').textContent = song.teaser ?? '';
    [...$('songs').children].forEach((b) => b.classList.toggle('on', b.dataset.id === song.id));
    history.replaceState(null, '', `?song=${song.id}`);
    audio.pause();
    events = []; cycles = []; rowEls = []; $('chart').innerHTML = '';
    lastEvent = -2; lastRow = -2; stripSec = -1;
    // サーバーによっては途中からの読み込み(Range)に答えずシークできないので、一度ぜんぶ読んでから鳴らす
    const want = song.id;
    fetch(song.src).then((r) => r.blob()).then((b) => {
        if (song.id !== want) return;
        if (audio.src.startsWith('blob:')) URL.revokeObjectURL(audio.src);
        audio.src = URL.createObjectURL(b);
    });
}
SONGS.forEach((s) => {
    const b = document.createElement('button');
    b.textContent = s.title;
    b.dataset.id = s.id;
    b.onclick = () => load(s.id);
    $('songs').appendChild(b);
});
audio.addEventListener('loadedmetadata', () => { expand(audio.duration); buildChart(); lastEvent = -2; });

// ---- いまどこか ----
let lastEvent = -2, lastRow = -2;
function render() {
    const t = audio.currentTime;
    // いまのコード(最初のコードより前は -1)
    let i = -1;
    for (let k = 0; k < events.length && events[k].t <= t; k++) i = k;
    const cur = events[i], nxt = events[i + 1];
    if (i !== lastEvent) {
        const nowName = cur ? cur.name : '';
        $('nowName').textContent = nowName || '—';
        $('nowDeg').textContent = song.degrees?.[nowName] ?? '';
        drawDiatonic(nowName, nxt?.name);
        $('nextName').textContent = nxt ? nxt.name : '';
        drawBoard(nowName, nxt?.name);
        const si = cur ? cur.sec : 0;
        if (si !== stripSec && song) buildStrip(si);
        beatCells.forEach((d, k) => d.classList.toggle('on', !!cur && k === cur.li));
        lastEvent = i;
    }
    // いまのコードの中の進み具合と、切り替わりまでの拍
    if (cur && beatCells[cur.li]) {
        const p = Math.min(1, (t - cur.t) / (cur.beats * beatSec));
        beatCells.forEach((d, k) => (d.firstChild.style.width = k < cur.li ? '100%' : k === cur.li ? `${p * 100}%` : '0'));
    }
    const left = nxt ? Math.ceil((nxt.t - t) / beatSec) : 99;
    $('count').textContent = !audio.paused && left <= 3 ? '·'.repeat(Math.max(1, left)) : '';
    const row = cur ? cur.cycle : -1;
    if (row !== lastRow && rowEls.length) {
        rowEls.forEach((r, k) => r.classList.toggle('on', k === row));
        const r = rowEls[row];
        if (r) $('chart').scrollTo({ top: r.offsetTop - $('chart').offsetTop - 80, behavior: 'smooth' });
        lastRow = row;
    }
    if (audio.duration) {
        $('time').textContent = `${fmt(audio.currentTime)} / ${fmt(audio.duration)}`;
        if (!seeking) $('seek').value = (audio.currentTime / audio.duration) * 1000;
    }
    requestAnimationFrame(render);
}

// ---- 操作 ----
let seeking = false;
const toggle = () => (audio.paused ? audio.play() : audio.pause());
$('play').onclick = toggle;
audio.onplay = () => ($('play').textContent = '[ pause ]');
audio.onpause = () => ($('play').textContent = '[ play ]');
$('seek').oninput = () => { seeking = true; if (audio.duration) audio.currentTime = ($('seek').value / 1000) * audio.duration; };
$('seek').onchange = () => (seeking = false);
document.addEventListener('keydown', (e) => { if (e.code === 'Space') { e.preventDefault(); toggle(); } });

// 音量。次に開いたときも同じ音量にする
const vol = $('vol');
vol.value = localStorage.getItem('chords-vol') ?? 80;
const setVol = () => { audio.volume = vol.value / 100; localStorage.setItem('chords-vol', vol.value); };
vol.oninput = setVol;
setVol();

// ---- 用語の吹き出し ----
const tip = $('tip');
let tipFor = null;
function showTip(el) {
    tipFor?.classList.remove('on');
    tipFor = el;
    el.classList.add('on');
    tip.innerHTML = `<b>${el.dataset.term}</b>${GLOSSARY[el.dataset.term] ?? ''}`;
    tip.style.display = 'block';
    const r = el.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    const x = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), innerWidth - w - 8);
    const y = r.top - h - 8 < 8 ? r.bottom + 8 : r.top - h - 8;   // 上に入らなければ下に出す
    tip.style.left = `${x}px`;
    tip.style.top = `${y}px`;
}
function hideTip() { tipFor?.classList.remove('on'); tipFor = null; tip.style.display = 'none'; }
$('about').addEventListener('mouseover', (e) => { const t = e.target.closest('.term'); if (t) showTip(t); });
$('about').addEventListener('mouseout', (e) => { if (e.target.closest('.term')) hideTip(); });
document.addEventListener('click', (e) => {
    const t = e.target.closest('.term');
    if (t) showTip(t); else hideTip();   // スマホのタップは mouseover のあとに click も来るので、押した用語は出したままにする
});
addEventListener('scroll', hideTip, { passive: true });

load(new URLSearchParams(location.search).get('song'));
requestAnimationFrame(render);
