// /chords のページ(layouts/chords.html)。曲を流しながら、いまのコードと押さえ方を横長の指板に出す。
// 曲のデータ。
// sections: 同じ並び(loop)を何周か(times)くりかえすかたまり。start は最初の 1 拍目の時刻(秒)。
// loop: [コード, 拍数]。times を書かないと曲の終わりまでくりかえす。
// shapes: 6 弦 → 1 弦の順のフレット。x はミュート
const SONGS = [
    {
        id: 'sudori', title: 'sudori', src: 'audio/sudori.mp3',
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
    {
        id: 'yes', title: 'yes?', src: 'audio/yes.mp3',
        bpm: 81.70,     // 1 周 11.75 秒 = 4 小節(16 拍)。コードは 1 拍半おきに入る
        sections: [
            // 前半 2 小節は F# をもう一度弾いて C# で終わり、後半 2 小節は G#7(♭13) をのばす。
            // 3:08 からあとの終わりの部分は書いていない(1 分に切った音源には入っていない)
            { start: 0, times: 16, loop: [
                ['F#M7', 1.5], ['C#', 1.5], ['F#', 2.5], ['F#', 1.5], ['C#', 1],
                ['F#M7', 1.5], ['C#', 1.5], ['F#', 2], ['G#7(♭13)', 3],
            ] },
        ],
        key: 'F#',
        degrees: { 'F#M7': 'IM7', 'C#': 'V', 'F#': 'I', 'G#7(♭13)': 'II7' },
        teaser: 'I と V の往復、1 拍半おきのリズム、II7 から I へ戻る',
        about: `
<p class="prog">キー F#<span> · </span>82 BPM<span> · </span>IM7 | V | I | I | V | IM7 | V | I | II7(♭13)</p>
<p>4 小節でひと回りする進行です。前半の 2 小節と後半の 2 小節は、終わり方だけが違います。</p>
<p>コードは、高いほうの 3 本の弦だけで押さえる <span class="term" data-term="トライアド">トライアド</span> が中心で、I の F# と V の C# を行ったり来たりしています。最初の F#M7 も 3 音だけで、5 度を抜いて 7 度の F を入れた形です。</p>
<p>コードは 1 拍目、2 拍目の裏、4 拍目と、1 拍半おきに入ります。拍の頭からずれたところで切り替わる <span class="term" data-term="シンコペーション">シンコペーション</span> です。</p>
<p>後半の最後だけ、G#7(♭13) を 3 拍のばします。キー F# の II はふつう G#m7 ですが、ここでは 3 度が半音上がった G#7 です。この 3 度の C(B#)は F# メジャーの音階にない音で、曲の中でもよく鳴っています。F# を中心にこの音を使う音階は <span class="term" data-term="リディアン">リディアン</span> と呼ばれます。</p>
<p>G#7 は、V の C# へ向かう <span class="term" data-term="セカンダリードミナント">セカンダリードミナント</span> の形ですが、C# には行かず、次の周の頭の F#M7 に戻ります。<span class="term" data-term="♭13">♭13</span> の E も、音階の外の音です。</p>`,
        shapes: {
            'F#M7': 'x x x 11 11 13',
            'C#': 'x x x 10 9 9',
            'F#': 'x x x 6 7 6',
            'G#7(♭13)': '4 x 4 5 5 x',
        },
    },
    {
        id: 'telepathy2', title: 'Telepathy 2', src: 'audio/telepathy2.mp3',
        bpm: 105.99,    // 1 小節 2.26 秒。A ブロックは 1 小節に 1 コード、B と C は 2 小節に 1 コード
        // この曲だけ、メンバーが決めて全曲を置いている
        sections: [
            // A ブロック: イントロ 8 小節、サビ 8、間奏 4、kyon verse 16
            { start: 0.30, times: 9, loop: [['B♭M7', 4], ['Dm7', 4], ['B♭M7', 4], ['FM7', 4]] },
            // B ブロック: 間奏 4、kyon verse「Hey Girl」4
            { start: 81.81, times: 1, loop: [['FM7', 8], ['B♭M7', 8], ['FM7', 8], ['D', 8]] },
            // A ブロック: サビ 8、間奏 4、basho verse 8、takaya verse 16
            { start: 99.93, times: 9, loop: [['B♭M7', 4], ['Dm7', 4], ['B♭M7', 4], ['FM7', 4]] },
            // B ブロック: basho verse 8
            { start: 181.45, times: 1, loop: [['FM7', 8], ['B♭M7', 8], ['FM7', 8], ['D', 8]] },
            // C ブロック: 「忘れかけてた」を 2 回。譜では 1 回目の最後は FM7 だが、音では 2 回とも D に聞こえるので D にした(メンバー確認済み)
            { start: 199.56, times: 2, loop: [['B♭M7', 8], ['Am7', 8], ['Gm7', 8], ['D', 8]] },
            // A ブロック: サビ 8、アウトロ 8
            { start: 235.79, times: 4, loop: [['B♭M7', 4], ['Dm7', 4], ['B♭M7', 4], ['FM7', 4]] },
        ],
        key: 'F',
        degrees: { 'B♭M7': 'IVM7', 'Dm7': 'VIm7', 'FM7': 'IM7', 'Am7': 'IIIm7', 'Gm7': 'IIm7', 'D': 'VI' },
        teaser: 'IV から始まる A、IV → III → II と下りる C、着地しない D',
        about: `
<p class="prog">キー F<span> · </span>106 BPM<span> · </span>A: IVM7 | VIm7 | IVM7 | IM7</p>
<p>A・B・C の 3 つのブロックでできています。A は 1 小節ずつ、B と C は 2 小節ずつコードが変わります。</p>
<p>A ブロックは、I ではなく IV の B♭M7 から始まります。<span class="term" data-term="サブドミナント">サブドミナント</span> の B♭M7 と VIm7 の Dm7 を行き来して、4 小節目でようやく I の FM7 に着きます。曲のほとんどは、この 4 小節のくり返しです。</p>
<p>B ブロックは FM7 → B♭M7 → FM7 と I と IV を往復して、最後に D に行きます。キー F の VI はふつう Dm7 ですが、ここでは 3 度の F# が入った D(メジャー)です。D は Gm7 へ向かう <span class="term" data-term="セカンダリードミナント">セカンダリードミナント</span> の形ですが、Gm7 には行かず、次の A ブロックの B♭M7 に入ります。</p>
<p>C ブロックは B♭M7 → Am7 → Gm7 と、ルートが 1 音ずつ下がっていきます。そして最後は B と同じ D で終わり、また B♭M7 に戻ります。</p>`,
        shapes: {
            'B♭M7': '6 x 7 7 6 x',     // 6 弦ルート
            'Dm7': 'x 5 7 5 6 5',
            'FM7': 'x 8 10 9 10 8',    // 5 弦ルート
            'Am7': '5 x 5 5 5 x',
            'Gm7': '3 x 3 3 3 x',
            'D': 'x 5 7 7 7 5',
        },
    },
    {
        id: 'oka', title: '丘', src: 'audio/oka.mp3',
        bpm: 91.00,     // 1 周 5.27 秒 = 2 小節(8 拍)
        // メンバーの希望で、1 分ではなくサビの終わり(1:35)まで置いている。そのあとは書いていない
        sections: [
            { start: 0.63, times: 18, loop: [['EM7', 2], ['Bm7', 1], ['E7(♭9)', 1], ['AM7', 2], ['Am6', 2]] },
        ],
        // コード名はギターの 4 音だけで付けた。ベースは 23 秒から入り、2 周(4 小節)でひと回り:
        // F# → E → D → C# → 休み / 休み → D → E → A → G#(5 つのコードの順)
        key: 'E',
        degrees: { 'EM7': 'IM7', 'Bm7': 'Vm7', 'E7(♭9)': 'I7', 'AM7': 'IVM7', 'Am6': 'IVm6' },
        teaser: 'サンプリングと打ち込みの曲を、ギターの 4 音で弾く',
        about: `
<p class="prog">キー E<span> · </span>91 BPM<span> · </span>IM7 | Vm7 → I7(♭9) | IVM7 | IVm6</p>
<p>リクエストいただいた曲です。リクエストありがとうございます。</p>
<p>毎度のことながらサンプリングと打ち込みで作った曲ですので、楽器で弾くために作ったコード進行ではないです。そのため、ここに書いたコードとキーは音を聞き取って後から当てはめたものです。キーは A と見ることもできそうです。</p>
<p>ギターは 1 弦から 4 弦だけを使って、4 つの音で弾きます。Bm7 から E7(♭9) へは、4 弦と 2 弦を半音下げるだけです。AM7 から Am6 へは、C# が C に半音下がる <span class="term" data-term="サブドミナントマイナー">サブドミナントマイナー</span> の動きです。</p>
<p>音源とは少し違うところもあります。Bm7 の 4 弦の A は、音源ではほとんど聞こえませんが、弾きやすさとつながりのために足しています。AM7 のほかは 1 弦の音が小さめなので、弱く弾くと音源に近づきます。</p>
<p>23 秒あたりで入るベースは、コードのルートを弾かないところが多く、2 周ごとに動きも変わります。たとえば Am6 の下で鳴る G# は、ギターの A と半音でぶつかる音です。教科書どおりのベースではありませんが、それがこの曲の響きになっています。</p>
<p>こういう曲をバンドで演奏するのは、けっこう難しいです。コードのとおりにルートを弾くと、音は合っていても、別の曲のように聞こえることがあります。</p>
<p>こういう曲は、それぞれの楽器の鳴りと、音のハマり、リズムの微妙なずれと<span class="term" data-term="コンプ感">コンプ感</span>が、曲の良さになっています。それをバンドで再現しようとすると、めちゃくちゃ難しいです。やってみてもなかなかハマらず、「なんか違うな」となって、結局ライブではやらない、ということがよくあります。</p>`,
        shapes: {
            'EM7': 'x x 9 9 9 11',
            'Bm7': 'x x 7 7 7 7',
            'E7(♭9)': 'x x 6 7 6 7',   // ルートなし。Bm7 の 4 弦と 2 弦を半音下げる
            'AM7': 'x x 7 6 5 4',
            'Am6': 'x x 4 5 5 5',
        },
    },
    {
        id: 'party-oh-my-mind', title: 'Party oh! my mind', src: 'audio/party-oh-my-mind.mp3',
        bpm: 89.00,     // 1 周 10.79 秒 = 4 小節(16 拍)。178 BPM と数えることもできる(1 周 8 小節)
        sections: [
            // 頭の 1 小節(2.74 秒まで)はドラムだけ
            { start: 2.74, times: 20, loop: [['Dm7', 8], ['CM7', 8]] },   // 3:38 からの終わりの部分は書いていない
        ],
        // 音源で裏拍に鳴る和音は、ほぼ Dm と C の三和音。7 度は後ろで鳴る別の音に入っている。
        // ここではライブで弾いている形(どちらも 7 度入り)に合わせた
        key: 'C',
        degrees: { 'Dm7': 'IIm7', 'CM7': 'IM7' },
        teaser: 'II と I の 2 つだけ、裏拍で刻みつづけるループ',
        about: `
<p class="prog">キー C<span> · </span>89 BPM<span> · </span>IIm7 | IIm7 | IM7 | IM7</p>
<p>リクエストいただいた曲です。リクエストありがとうございます。</p>
<p>永遠に 2 コードのループです。Dm7 と CM7 を 2 小節ずつ、4 小節でひと回りして、最後までこのくり返しです。</p>
<p>Carlton &amp; The Shoes の「Give Me Little More」から、Fishmans の「Running Man」や「Baby Blue」への流れを、そのままお借りしました。</p>
<p>IIm7 から V を通らずに、そのまま I の CM7 に下りて、また Dm7 に上がります。<span class="term" data-term="II V I">II V I</span> から V を抜いたような並びで、強く引き戻す <span class="term" data-term="ドミナント">ドミナント</span> がありません。</p>
<p>ギターは <span class="term" data-term="裏打ち">裏打ち</span> です。拍の頭では弾かず、裏だけで短く鳴らします。押さえ方は、ライブで弾いている 5 弦ルートの形です。</p>
<p>セブンスはなくても大丈夫です。音源の裏打ちは、ほぼ <span class="term" data-term="トライアド">トライアド</span> の Dm と C で、7 度はほとんど聞こえません。ただ、後ろで鳴っている音には 7 度や 9 度も入っているので、Dm7 と CM7 で弾いてもぶつかりません。</p>`,
        shapes: {
            'Dm7': 'x 5 7 5 6 x',
            'CM7': 'x 3 5 4 5 x',
        },
    },
];

const $ = (id) => document.getElementById(id);

// 解説の中の用語。マウスを乗せる(スマホでは押す)と意味が出る
const GLOSSARY = {
    'II V I': 'キーの 2 番目・5 番目・1 番目の音から作ったコードを順に弾く進行。不安定な V から、安定した I に落ち着く流れになる。sudori(キー E)では F#m7 → B7 → EM7。',
    'サブドミナント': 'コードの役割のひとつ。落ち着いたトニック(I)から少し動き出す感じを出すコードで、キーの IV と IIm がこれにあたる。',
    'ドミナント': 'キーの V のコード。不安定で、トニック(I)に戻りたがる響きを持つ。',
    'セカンダリードミナント': 'I 以外のコードに向けて、一時的に置くドミナント。sudori では C#7 が F#m7(IIm)へ、yes? では G#7 が C#(V)へ、Telepathy 2 では D が Gm7(IIm)へ、丘では E7(♭9) が AM7(IVM7)へ向かう形になっている。',
    'サブドミナントマイナー': 'キーの IV を、マイナーに変えたコード(IVm や IVm6)。同じ名前のマイナーキーから借りてきたもので、少しかげりのある響きになる。',
    'コンプ感': 'コンプレッサー(音の大小の差を縮める機材やソフト)をかけたときの、音がぎゅっと詰まったような質感。',
    'I VI II V': 'I → VI → II → V と回る進行。最後の V から最初の I へ自然に戻れるので、何度でもくり返せる。ジャズでは「循環コード」とも呼ばれる。',
    '分数コード': '「A/B」のように、コード(A)の下に別のベースの音(B)を鳴らす書き方。',
    'sus4': '3 度の代わりに 4 度を鳴らすコード。明るいとも暗いとも決まらない、宙に浮いたような響きになる。',
    '♭13': '13 度(6 度と同じ音)を半音下げた音。ドミナントのコードに足して、緊張感を強める。',
    'リディアン': 'メジャースケールの 4 番目の音を半音上げた音階。明るさの中に、少し浮いたような響きがある。',
    'トライアド': 'ルート・3 度・5 度の 3 つの音でできた和音。7 度やテンションを足さないぶん、すっきり響く。',
    '裏打ち': '拍の頭ではなく、拍と拍のあいだ(裏拍)で音を鳴らす弾き方。レゲエやスカのギターでよく使われる。',
    'シンコペーション': '拍の頭からずらしたところで音を鳴らすリズム。前のめりに聞こえる。',
    'テンション':'コードの基本の音(ルート・3 度・5 度・7 度)の上に足す、9 度・11 度・13 度の音。響きに色や広がりが出る。',
};
const audio = $('audio');
let song, beatSec, events = [], cycles = [];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';   // 動きを減らす設定なら、すっと移る
const baseTitle = document.title;   // レイアウトが出す「Chords | Pistachio Studio」

// ---- キーのダイアトニックコード ----
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
// フラットのキー(F・B♭・E♭ …)では、黒鍵をフラットで書く(キー F の IV は A# ではなく B♭)
const FLAT_NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
const isFlatKey = (key) => key === 'F' || /^[A-G][b♭]/.test(key);
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const DIA = [[0, 'M7'], [2, 'm7'], [4, 'm7'], [5, 'M7'], [7, '7'], [9, 'm7'], [11, 'm7(♭5)']];
const romanIndex = (deg) => (deg ? ROMAN.indexOf(deg.match(/^(VII|VI|V|IV|III|II|I)/)?.[1]) : -1);
function drawDiatonic(curName, nextName) {
    const el = $('dia');
    if (!song.key) { el.innerHTML = ''; $('diaNote').textContent = ''; return; }
    const kp = rootPc(song.key);
    const names = isFlatKey(song.key) ? FLAT_NAMES : NAMES;
    const curDeg = song.degrees?.[curName], nextDeg = song.degrees?.[nextName];
    const ci = romanIndex(curDeg), ni = romanIndex(nextDeg);
    // ダイアトニックの形と違う(VI7 など)ときは、その段に実際の度数を出して * を付ける
    const diaDeg = (i) => ROMAN[i] + DIA[i][1];
    // 7 度のない三和音(I や IV、IIm)も、ダイアトニックのうちに数える
    const triadDeg = (i) => ROMAN[i] + (DIA[i][1].startsWith('m') ? 'm' : '');
    const isOut = (deg, i) => deg && deg !== triadDeg(i) && !deg.startsWith(diaDeg(i)) && !(i === 4 && deg.startsWith('V7'));
    el.innerHTML = DIA.map(([semi, q], i) => {
        // いまのコードと次のコードの段は、実際のコード(A/B や C#7 など)を出す
        const [deg, name] = i === ci ? [curDeg, curName] : i === ni ? [nextDeg, nextName] : [null, null];
        const out = deg && isOut(deg, i);
        const cls = [i === ci ? 'on' : '', i === ni && i !== ci ? 'nx' : '', out ? 'out' : ''].join(' ');
        const roman = deg ?? diaDeg(i);
        const chord = name ? name.replace(/\(.*/, '') : names[(kp + semi) % 12] + q;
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
    cols.push('26px');   // 開放とミュートの印(ナットの左)
    for (let n = 1; n <= FRETS; n++) cols.push(`${fretW(n)}px`);
    el.style.gridTemplateColumns = cols.join(' ');
    const html = [];
    for (let i = 5; i >= 0; i--) {            // TAB 譜と同じく、上から 1 弦 → 6 弦。左がヘッド
        const sw = `${i < 3 ? 2 : 1}px`;      // 低い 3 本は太く
        const o = cur ? (cur[i] < 0 ? '×' : cur[i] === 0 ? 'o' : '') : '';
        html.push(`<span class="open">${o ? `<b>${o}</b>` : ''}</span>`);
        for (let n = 1; n <= FRETS; n++) {
            let mark = '';
            const bar = bars[n];
            if (cur && cur[i] === n) { const d = deg(i, n); mark = `<b class="dot${d === 'R' ? ' root' : ''}">${d}</b>`; }
            else if (bar && i >= bar[0] && i <= bar[1]) mark = '<b class="bar">┃</b>';
            else if (nxt && nxt[i] === n) mark = '<b class="ghost">○</b>';
            html.push(`<span class="s${n === 1 ? ' nut' : ''}" style="--sw:${sw}">${mark}</span>`);
        }
    }
    // 下にフレット番号。ポジションマークのあるフレットは明るく
    html.push('<span class="n"></span>');
    for (let n = 1; n <= FRETS; n++) html.push(`<span class="n${[3, 5, 7, 9, 12, 15].includes(n) ? ' mk' : ''}">${n}</span>`);
    el.innerHTML = html.join('');
    // 狭い画面では、押さえているあたり(鳴らす前は、最初のコード)が見えるように横にずらす
    const wrap = $('boardwrap');
    const pressed = (cur ?? nxt ?? []).filter((f) => f > 0);
    if (pressed.length && wrap.scrollWidth > wrap.clientWidth) {
        const mid = (Math.min(...pressed) + Math.max(...pressed)) / 2;
        let x = 26;   // 開放の列
        for (let n = 1; n < mid; n++) x += fretW(n);
        wrap.scrollTo({ left: x - wrap.clientWidth / 2, behavior: audio.paused ? 'auto' : calm });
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
        const row = document.createElement('button');
        row.type = 'button';
        row.className = 'row';
        row.innerHTML = `<span class="t">${fmt(c.t)}</span>` +
            loop.map(([n, b]) => `<span class="c" style="flex:${b} 1 0">${wrapName(n)}</span>`).join('');
        row.onclick = () => { audio.currentTime = Math.max(0, c.t) + 0.01; if (audio.paused) play(); };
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
    // 用語はキーボードでも選べるように
    $('about').querySelectorAll('.term').forEach((t) => { t.tabIndex = 0; t.setAttribute('aria-describedby', 'tip'); });
    [...$('songs').children].forEach((b) => {
        const on = b.dataset.id === song.id;
        b.classList.toggle('on', on);
        if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
    history.replaceState(null, '', `?song=${song.id}`);
    audio.pause();
    events = []; cycles = []; rowEls = []; $('chart').innerHTML = '';
    lastEvent = -2; lastRow = -2; stripSec = -1;
    if (audio.src.startsWith('blob:')) URL.revokeObjectURL(audio.src);
    audio.src = song.src;
}
// ふだんは、鳴らすところだけを少しずつ読む(Range)。途中から読めないサーバーではシークできないので、
// そのときだけ、ぜんぶ読んでから鳴らす
async function loadWhole() {
    const want = song;
    if (audio.src.startsWith('blob:')) return;
    try {
        const r = await fetch(want.src);
        if (!r.ok) return;
        const url = URL.createObjectURL(await r.blob());
        if (song !== want) { URL.revokeObjectURL(url); return; }
        const playing = !audio.paused, t = audio.currentTime;
        audio.src = url;
        audio.addEventListener('loadedmetadata', () => { audio.currentTime = t; if (playing) play(); }, { once: true });
    } catch (e) { /* つながらないときは、そのまま */ }
}
const play = () => audio.play().catch(() => {});   // 曲を切り替えた直後などの中断は、エラーにしない
audio.addEventListener('error', loadWhole);
SONGS.forEach((s) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = s.title;
    b.dataset.id = s.id;
    b.onclick = () => load(s.id);
    $('songs').appendChild(b);
});
audio.addEventListener('loadedmetadata', () => {
    expand(audio.duration); buildChart(); lastEvent = -2; lastRow = -2;
    const s = audio.seekable;
    if (!s.length || s.end(s.length - 1) < audio.duration - 1) loadWhole();
});

// ---- いまどこか ----
let lastEvent = -2, lastRow = -2, lastKey = '';
function render() {
    requestAnimationFrame(render);
    // 止まっていて何も変わっていないコマは、何もしない
    const t = audio.currentTime, key = `${t} ${audio.paused} ${audio.duration}`;
    if (key === lastKey && lastEvent !== -2) return;
    lastKey = key;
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
        if (r) $('chart').scrollTo({ top: r.offsetTop - $('chart').offsetTop - 80, behavior: calm });
        lastRow = row;
    }
    if (audio.duration) {
        $('time').textContent = `${fmt(audio.currentTime)} / ${fmt(audio.duration)}`;
        if (!seeking) $('seek').value = (audio.currentTime / audio.duration) * 1000;
        $('seek').setAttribute('aria-valuetext', fmt(audio.currentTime));
    }
}

// ---- 操作 ----
let seeking = false;
const toggle = () => (audio.paused ? play() : audio.pause());
$('play').onclick = toggle;
audio.onplay = () => ($('play').textContent = '[ pause ]');
audio.onpause = () => ($('play').textContent = '[ play ]');
$('seek').oninput = () => { seeking = true; if (audio.duration) audio.currentTime = ($('seek').value / 1000) * audio.duration; };
$('seek').onchange = () => (seeking = false);
// Space で再生と一時停止。Tab で選んだボタンやリンクの上では、横取りせずにそれを押す(マウスで押したあとの Space は再生のまま)
let byTab = false;
document.addEventListener('pointerdown', () => { byTab = false; });
document.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') byTab = true;
    if (e.key === 'Escape') hideTip();
    if (e.code !== 'Space' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (byTab && e.target.closest('button, summary, a')) return;
    e.preventDefault();
    if (!e.repeat) toggle();
});
// マウスで押したボタンは、Space を離したときにも押したことになるブラウザがあるので止める
document.addEventListener('keyup', (e) => { if (e.code === 'Space' && !(byTab && e.target.closest('button, summary, a'))) e.preventDefault(); });

// 音量。次に開いたときも同じ音量にする
const vol = $('vol');
// 保存を禁じているブラウザでは、覚えないだけで動く
try { vol.value = localStorage.getItem('chords-vol') ?? 80; } catch (e) { /* 80 のまま */ }
const setVol = () => { audio.volume = vol.value / 100; try { localStorage.setItem('chords-vol', vol.value); } catch (e) { /* 覚えない */ } };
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
$('about').addEventListener('focusin', (e) => { const t = e.target.closest('.term'); if (t) showTip(t); });
$('about').addEventListener('focusout', (e) => { if (e.target.closest('.term')) hideTip(); });
document.addEventListener('click', (e) => {
    const t = e.target.closest('.term');
    if (t) showTip(t); else hideTip();   // スマホのタップは mouseover のあとに click も来るので、押した用語は出したままにする
});
addEventListener('scroll', hideTip, { passive: true });

load(new URLSearchParams(location.search).get('song'));
requestAnimationFrame(render);
