# AGENTS.md

[pistachiostudio.net](https://pistachiostudio.net/) のソースリポジトリ。静的サイトジェネレーター
[VSS](https://github.com/veltiosoft/vss)([ドキュメント](https://vss.veltiosoft.dev/))で Markdown を HTML にビルドし、
GitHub Actions から GitHub Pages に配信している。

このファイルは、AI エージェント(Claude Code など)がこのリポジトリで作業するための **唯一の手引き**。
ルール、構成、仕組み、落とし穴を変えたら、このファイルも同じコミットで直す。
書くのは「今どうなっているか」と「なぜそうしているか」だけ。変更の経緯は git の履歴に任せ、同じことを 2 か所に書かない。

---

## 1. 基本ルール(必ず守る)

- **返答・コミットメッセージ・PR 説明は日本語。**
  コミットメッセージは 1 行目に「何をしたか」、空行のあとに「なぜ」を書く。
- **`main` に入ったもの(プッシュもマージも)は、そのまま本番サイトに自動デプロイされる。**
  - 作業は必ずブランチを切って行う。`main` に直接コミット・プッシュしない。
  - コミット・プッシュ・PR 作成・マージは、ユーザーに頼まれたときだけ行う。
  - ユーザーが「公開して」「main に push して」と言っても、ブランチ → PR → ユーザーの OK でマージ、の順で進める(→ [10.](#10-公開の流れと-ci))。
- **PR に予約マージの文言(`/schedule 日時`)を勝手に入れない。** 書いた時刻に自動でマージされる。
- **このリポジトリは公開。** ブランチにプッシュしただけでも誰でも見られる。
  未発表の曲、解禁前の告知、釣り人の合言葉などを、コミット・コメント・PR に入れない。
- **ビルド成果物、VSS のバイナリ、`prototypes/`(デザインの試作)はコミットしない**(`.gitignore` 済み)。
- **色は `static/css/style.css` の `:root` のトークンだけで管理する**(→ [8. 色](#色))。
- **レイアウトは、ほぼ同じ中身の複製。** 共通部分を変えるときは全部のファイルを直す(→ [7.](#7-レイアウト))。
- 変更後は `vss build` が通ることを確かめる。見た目に関わる変更は、ブラウザで実際の表示も見る。テストやリンターは無い。

---

## 2. よくある依頼と触るファイル

| 依頼の例 | 触るファイル | 注意 |
|---|---|---|
| 「ひとことを『◯◯』に変えて」「ひとことに 1 行足して」 | `partials/ひとこと.md` → `hitokoto.md` | **トップから外す文は `hitokoto.md` へ移す**(→ [6.](#ひとことの更新)) |
| 「NEXT SHOWS に 12/20 の告知を載せて」「終わったライブを past に移して」 | `partials/next_shows.md` → `past.md` | **`live-update` スキルを使う** |
| 「PAST SHOWS の 2025 に 03.08 Pistachio Studio @WWW, Shibuya を足して」 | `past.md` | 書き方は既存の行と同じ |
| 「MEMBERS に◯◯さんを追加して」 | `partials/members.md` | 書き方は [6.](#6-トップページの中身partials) |
| 「social ページに◯◯の X アカウントを足して」 | `social.md` | 見出し(`### X` など)ごとの `- [@名前](URL)`。`_` は `\_` にエスケープ |
| 「公式アカウント(FIND US)を足して/直して」 | `partials/find_us.md` | **`layouts/index.html` の JSON-LD の `sameAs` と `static/llms.txt` も合わせる** |
| 「新しいページを作って」 | ルートに `名前.md` | frontmatter を書き(→ [5.](#5-ページと-frontmatter))、`static/sitemap.xml` と `static/llms.txt` にも足す |
| 「告知を一時的に隠して」 | 該当の `.md` | `<!-- ... -->` で囲む |
| 「/chords に◯◯の曲を足して」 | `static/js/chords.js`、`static/audio/`、`partials/chords.md` | **`chords-song` スキルを使う** |

スキルは `.claude/skills/` にある。

---

## 3. ビルドとプレビュー

```bash
make setup-win   # 固定した版の VSS を取得(Linux は setup、Apple Silicon Mac は setup-mac)
vss --version    # Makefile の VSS_VERSION と同じか確かめる
vss build        # dist/ に生成
vss serve        # 変更を見ながらプレビュー(http://localhost:8080)
```

- `make setup*` は VSS をルートに置く。PATH に無ければ `./vss build` のように呼ぶ。
- Claude Code のプレビューは `.claude/launch.json` の `pistachio-serve`。
- **`vss build` は `dist/` を掃除しない。** 古いファイルが残るので、きれいに確かめたいときは `rm -rf dist` してからビルドする。
- `vss serve` は、ない URL に 404 ページを返さない。手元では `/404` を開いて見る。
- **`.md` は、置いた場所に関係なくページとして公開される**(例外は `partials/` と、`.claude/` のような `.` 始まりのフォルダ)。
  - 公開したくない `.md` は `vss.toml` の `ignore_files` に足す。glob ではなく、パスに含まれる文字列での一致。
  - `SKILL.md` も入れてあるのは、`.` 始まりのフォルダもページにする古い VSS への保険。
- `static/` の中身はそのまま `dist/` にコピーされる。隠しファイルは外れるが、`.well-known/` だけはコピーされる。

### VSS の版を上げるとき

- 版は `Makefile` の `VSS_VERSION` で固定している(latest だと、破壊的変更がそのまま本番に入るため)。
- `VSS_VERSION` と 3 つの `VSS_SHA256_*` を一緒に更新する。ハッシュの調べ方は `Makefile` のコメントにある。
- リリースノートの CHANGE を読み、旧版と新版で `dist/` を比べる。
- `make setup*` が本体だけを取り出すのは、一緒に入っている `THIRD_PARTY_NOTICES.md` がページとして公開されるのを防ぐため。
- `make build` は、VSS が作る `dist/.gitignore` を消す(Pages には隠しファイルも上げているため)。

---

## 4. 構成

```
index.md             トップ。frontmatter だけで、中身は partials/ にある
past.md              過去の公演
hitokoto.md          過去のひとこと。2022 年までは、前のサイトの News
social.md            Pistachio Studio とメンバーの Web サイト・X・Instagram などの一覧
contact.md           連絡先
cbscin.md            CBS と Chicken Is Nice(ハウスバンド)のメンバーとパート
note.md              管理人へのひとこと(→ 13.)
chords.md            曲を流しながらコードと押さえ方を見るページ(→ 12.)
404.md               ない URL で GitHub Pages が返すページ
game.md / oldnews.md / 20230826.md   どこからもリンクしていない古いページ
partials/            トップの各ブロックの中身(→ 6.)
layouts/             HTML テンプレート。ページと同名のものがあればそれ、なければ default.html(→ 7.)
static/              そのまま dist/ にコピーされる
  css/style.css        サイト全体の CSS。色のトークンもここ
  css/chords.css       /chords だけの CSS
  js/scene.js          うしろの canvas に、夜の川べり(と犬)を文字で描く(→ 8.)
  js/dogs.js           犬の濃淡と形のデータ。写真から作ったもので、手で編集しない
  js/shows.js          NEXT SHOWS の日付を今日と比べる(→ 6.)
  js/tune.js           釣り人の合言葉で鳴る曲(→ 8.)
  js/copy.js           data-copy のボタンでコピーする(contact.md のメールアドレス)
  js/note.js           /note のフォームを送る
  js/chords.js         /chords の中身と、曲のデータ(SONGS)
  audio/               /chords で流す音源
  sitemap.xml / robots.txt / llms.txt / .well-known/security.txt   (→ 9. と 11.)
  manifest.json、favicon、OGP 画像(og_image_banana_maru.png)
vss.toml             サイト名、説明、URL、ビルドの設定
Makefile             VSS の取得とビルド
.github/             ビルドとデプロイ、予約マージ、アクションの更新(→ 10.)
.claude/             スキルと、プレビューの設定
```

---

## 5. ページと frontmatter

```yaml
---
title: Past Shows
description: "検索結果に出る説明文。ページの中身から事実だけを短く"
post_slug: "past"
---
```

| キー | 役割 | 書かないと |
|---|---|---|
| `title` | タブのタイトル、ページ見出し、`og:title` | どれも空になる |
| `description` | `<meta name="description">` と `og:description` | `vss.toml` の `site_description` が使われる |
| `post_slug` | canonical と `og:url` の URL | canonical と `og:url` が出ない |

- `description` と `post_slug` は引用符で囲む。`: ` を含む説明文や、数字だけの `post_slug` は、囲まないとビルドエラーになる。
- **`post_slug` は出力先を変えない。** 出力先は `.md` のファイル名で決まるので、必ず同じ名前(拡張子なし)にする。違うと、検索エンジンに存在しない URL を教えてしまう。
- URL は `.html` なし(`/past`)で統一する。`/past.html` でも開けるので、canonical で正しいほうを伝えている。
- ページはルート直下に置く。CSS や JS を相対パス(`css/...`)で読んでいるので、深いところに置くと壊れる。
- テンプレートに渡るキーは VSS が決めたものだけ(上の 3 つのほかに `author` / `pub_datetime` / `is_post` / `draft` / `og_image` / `tags`)。
- Markdown の中の HTML とコメントアウトが効く(`vss.toml` の `allow_dangerous_html = true`)。ただし `<textarea>` と `<script>` は文字にされる。

---

## 6. トップページの中身(partials/)

トップの 5 ブロックは、`partials/` の `.md` から差し込んでいる。見出しや「Past shows →」などのリンクは `layouts/index.html` にある。

| ファイル | ブロック | 書き方 | 空にすると |
|---|---|---|---|
| `ひとこと.md` | ひとこと | 普通の文章。話題ごとに空行で区切る | ブロックごと消える |
| `next_shows.md` | NEXT SHOWS | `YYYY.MM.DD` の行、空行、`  - 出演 @会場, 地名`。詳細未定は `  - TBA (;@_@)` | "Nothing on the calendar yet! L(@_@;)" が出る |
| `members.md` | MEMBERS | `- [名前](URL)`。リンクが複数ある人は `- 名前` の下に `  - [web](URL)` のように並べる(押すと開く形になる) | — |
| `chords.md` | PLAY ALONG | `- [曲名](/chords?song=<id>)` | ブロックごと消える |
| `find_us.md` | FIND US | `- [名前](URL)` | — |

- 外部リンクは、レイアウトのスクリプトが自動で新しいタブで開く形にする。Markdown に `target` は書かない。

### ひとことの更新

ライブが終わったら `past.md` へ移すのと同じで、**ひとことも、トップから外した文は `hitokoto.md`(/hitokoto)へ移す。** 消して終わりにしない。

- 移すのは、入れ替えや削除でトップから消える文だけ。まだトップに残す文は移さない(両方に同じ文を載せない)。
  誤字を直しただけのときと、ユーザーが「残さなくていい」と言った文も移さない。
- 書き方は `past.md` と同じ。新しい順に、`### YYYY`、`MM.DD`、空行、`  - 文`。`<div class="past">` の中に書く。
- 日付は、外した日ではなく **トップに載せた日**。`git log -p -- partials/ひとこと.md` で調べる。
- 文とリンクはそのまま移す。1 つの話題を 1 行(`  - `)にし、行末の改行の印(`\`)は外す。

### NEXT SHOWS の日付で変わるもの

`static/js/shows.js` が、ページを開いたときに日付を今日(日本時間)と比べる。ビルドし直さなくても、日付が来れば変わる。

- 過ぎた回は暗くなる。当日と前夜は、景色が告知をする(→ [8.](#ライブの日の景色))。
- これからの回は、検索エンジン向けの構造化データになる(→ [9.](#9-検索まわりseo-と-ai-向け))。
- 読むのは上の表の書き方だけ。`>>>` のような字だけのリンクはチケットのリンクとみなし、先頭の `[S/O]` のような印は名前から外す。書き方を変えるときは shows.js も直す。

---

## 7. レイアウト

テンプレートは Mustache(VSS は ramhorns を使う)。

- 使える値: `{{site_title}}` / `{{site_description}}` / `{{base_url}}`(`vss.toml`)、frontmatter の各キー、`{{{contents}}}`(本文)、`{{{partials.名前}}}`(`partials/` のファイル)。
- `{{#値}}…{{/値}}` は値があるときだけ、`{{^値}}…{{/値}}` は空のときだけ出る。
- `{{>file}}`(ほかの HTML の差し込み)は使えない。だから複製になっている。

| | `index.html` | `default.html` | `note.html` | `404.html` | `chords.html` |
|---|---|---|---|---|---|
| 使うページ | トップ | ほかの全部 | /note | 404 | /chords |
| `<title>` | サイト名だけ | `ページ名 \| サイト名` | 左と同じ | 左と同じ | 左と同じ |
| canonical・OGP | ある | ある | ある | ない | ある |
| JSON-LD | ある | ない | ない | ない | ない |
| `<base href="/">`・`noindex` | ない | ない | ない | ある | ない |
| フッター | ある | ある | ある | ある | ない |
| 読むスクリプト | shows → dogs → scene | copy → scene | note → scene | scene | chords → scene |

- **共通部分を変えるときは 5 ファイルとも直す。** 表の違いはわざとなので、ほかのレイアウトへ写さない。
  - `<head>` の文字コード・viewport・color-scheme、GA、favicon、manifest、フォント、CSS
  - ヘッダー(サイト名とタグライン)
  - フッター、`©` の年と、外部リンクを新しいタブで開くスクリプト(chords.html 以外)
- 文字コードは先頭の 1024 バイトまでに書く決まりなので、GA より前に置く。
- 404.html の `<base href="/">` は、`/a/b/c` のような深い URL でも CSS や JS を読むため。ほかのレイアウトに入れると、`#` だけのリンクがトップへ飛ぶ。
- chords.html の中身の列は、少し透ける幕(`--bg-veil`)で塗った 1 つの四角。`data-scene-under` を付けて、列の中でも景色がうっすら見えるようにしている。
- スクリプトや長い CSS は `static/` に置く(テンプレートの `{{ }}` とぶつからないように)。JSON-LD のように直書きするときは、`}}` が続かないよう閉じかっこを行で分ける。
- Google Analytics(gtag、`G-5W20EVMG6T`)を意図なく外さない。
- `<meta>` での CSP は入れていない。インラインのスクリプトがあって効果が薄く、GA を壊すおそれがあるため。

---

## 8. 見た目の仕組み

夜の川べりを、文字のマス目で canvas に描いている(`static/js/scene.js`)。文字(HTML)は左の列に重ねる。

### 景色

- 星(たまに流れ星)、向こう岸の高架と窓の明かり、ときどき通る電車、川のさざなみと映り込み、手前の草。
- 屋形船は 4 分ごとに川を通る。
- 右はしに釣り人が座っている。川は左から右へ流れ、ウキは上流(左)へ投げて流し、だいたい 2 分ごとに投げ直す。
  - 魚が釣れるのは、ページを見ているあいだが 8 分たつごと。404 ページでは釣れず、ときどき `...` とつぶやく。
  - 頭(`o`)を押すと、合言葉の入力欄が出る。合うと曲を鳴らし、違うと `...` とつぶやく。Esc で閉じる・止まる。
  - 曲は `static/js/tune.js`(Enter を押したときにだけ読む)。データは合言葉で暗号化してあり、復号できたら合っている、という判定。
    差し替えるときは、リポジトリの外の生成スクリプトで `DATA` の行を書き換える。合言葉は環境変数で渡し、ファイルに残さない。
- 懐中電灯で散歩する人は保留中で、`?walk` のときだけ出る。

### ライブの日の景色

トップだけ。NEXT SHOWS の日付で決まる(→ [6.](#next-shows-の日付で変わるもの))。タブが裏にあるあいだは時間を数えない。

- **当日の電車**: 1 本おきに、屋根に `TODAY @WWW, Shibuya` の看板を載せて通る。半角の字しか出せない(全角が混ざると、その行のうしろがずれる)。
- **当日の花火**: 向こう岸から 1〜3 発つづけて上がり、9〜18 秒休む。形は菊・輪・柳。犬のうしろに上がり、開くと犬の耳がぴくっとする。
- **前夜と当日の屋形船**: 屋根に `12.20 @WWW` の看板が載る。地名まで入れると船より長くなるので、会場名だけ。最初の船は 15〜25 秒で来る。

### 犬(トップだけ)

- 座っている犬と寝ている犬がいて、10 回に 1 回くらい寝ている犬になる。`dogs.js` を読まないページは景色だけ。
- 座っている犬のしぐさ: `look`(見回す)/ `snap`(パッと向く)/ `tilt`(首をかしげる)/ `pant`(ハアハア)/ `lick`(舌なめずり)/
  `sniff`(においをかぐ)/ `yawn`(あくび)/ `shake`(ぶるぶる)。寝ている犬: `rest` / `twitch`(耳がぴくっ)/ `sigh`(ため息)。
- カーソルを目で追い、クリックやタップに反応する。犬の上でカーソルを動かすと、なでたことになる。リンクにカーソルが乗ると耳が上がる。

### 配置と描き方

- 広い画面(820px 以上)は犬を右寄り、スマホ幅は真ん中。スマホ幅では中身のあとに 1 画面ぶんの余白があり、下までスクロールすると絵だけになる。
- 文字のある行は、その下の絵を空ける(`.site` の中の文字の位置を測る)。文字の位置が変わったら `moved()` を呼ぶと測り直す。
  電車と屋形船は、1 行でも文字に重なる列を丸ごと描かない(行ごとに消すと形が欠けるため)。
- 字は色ごとに 1 度だけ別の canvas に描いておき(`buildAtlas`)、毎コマ、変わったマスにだけ押す(`paint`)。全部を `fillText` で描くと 3 倍ほど重い。
  - 出せるのは半角の `!` 〜 `~` だけ。ほかの字はマス目に入れても出ない。
  - マス目の外に描くもの(音符)は、描いたコマで `repaint = true` にして、次のコマで消す。
- 動きを減らす設定(`prefers-reduced-motion`)では、1 コマだけ描いて止まる。
- サイト内でページを移ると、溶けるように切り替わり(CSS の `@view-transition`)、景色は続きから描く(sessionStorage で 10 秒以内なら引き継ぐ)。
- フォントは Google Fonts の M PLUS 1 Code。canvas の絵も同じフォントなので、変えると犬の見え方も変わる。

### 試しに見るときの URL パラメータ

| パラメータ | 効果 |
|---|---|
| `?dog=sit` / `?dog=sleep` | 座っている犬 / 寝ている犬を選ぶ |
| `?shoot` / `?boat` / `?hanabi` / `?fish` / `?cast` / `?walk` | 流れ星 / 屋形船 / 花火 / 魚が釣れる / 竿の投げ直し / 散歩の人をすぐ出す |
| `?date=YYYY-MM-DD` | トップの「今日」をその日にする。前夜の屋形船なら `?date=2026-12-28&boat` のように前の日にする |
| `?sim=秒` | 乱数を固定し、その秒数ぶん進めた絵を 1 枚描く(タブのタイトルに状態が JSON で出る) |
| `?sim=1&act=tilt` | そのしぐさのまま進めた絵を描く |
| `?sim=1&bench` | 1 コマあたりのミリ秒を測ってタイトルに出す |
| `?eyes=0` / `?shadow=0` / `?sink=数値` | 犬の調整用。閉じた目を描かない / 寝ている犬の下の景色を消さない / 寝ている犬を沈める量 |

### 色

**色は `static/css/style.css` の `:root` のトークンだけで管理する。** canvas もここから読む。新しい色が要るときは、トークンを足す。

- 見出しや補足の文字は `--note`。`--bg` とのコントラストは 4.5:1 以上を保つ。`--fur-dim`(2.4:1)は文字に使わない。
- キーボードで選んでいるところの点線の枠(`:focus-visible`)は消さない。
- 例外として、`static/manifest.json` の `theme_color` / `background_color` と、レイアウトの `<meta name="theme-color">` は、`--bg` と同じ値を直書きしている。`--bg` を変えたら合わせる。

---

## 9. 検索まわり(SEO と AI 向け)

- `static/sitemap.xml` は手書き。サイト内からリンクのあるページだけを載せる(game / oldnews / 20230826 / 404 は載せない)。
- `static/llms.txt` は AI 向けのサイト案内([llmstxt.org](https://llmstxt.org/) の形式)。ライブ予定のような変わりやすい中身は書かず、ページへの案内にとどめる。
- `static/robots.txt` は、AI のクローラーも含めてすべて許可。
- OGP 画像は正方形なので、`twitter:card` は `summary` にしている。横長の画像に替えるときは `summary_large_image` に変える。
- 公式アカウントは `partials/find_us.md`・JSON-LD の `sameAs`・`static/llms.txt` の 3 か所にある。変えるときは全部合わせる。
- トップの JSON-LD(WebSite と Organization)を変えたら、JSON として読めるかを確かめる:

  ```bash
  python -c "import re,json;h=open('dist/index.html',encoding='utf-8').read();json.loads(re.search(r'ld\+json\">(.*?)</script>',h,re.S).group(1))"
  ```

- これからの公演の MusicEvent は、`static/js/shows.js` がページを開いたときに足す。過ぎた回と、会場の書いていない回は出さない。
- Google Search Console は、ドメインプロパティを DNS の TXT で確認済み。サイトマップは `https://` から全部入力する(`sitemap.xml` だけだと「無効」になる)。
- DNS(ムームードメイン)にある以前からの `google-site-verification` の TXT は、Google Workspace の確認用かもしれないので **消さない**。

---

## 10. 公開の流れと CI

### 公開の流れ

1. ブランチを切って作業し、`rm -rf dist && vss build` が通ることを確かめる。
2. 頼まれたらコミット → プッシュ → `gh pr create --base main`。PR の CI はビルドだけで、デプロイはしない。
3. ユーザーの OK が出たら `gh pr merge <番号> --merge --delete-branch` でマージする(マージコミットで残す)。
4. `gh run list --workflow pages.yml --branch main` でデプロイの成功を見て、本番を `curl` やブラウザで確かめる。

### pages.yml(ビルドとデプロイ)

- **ワークフローの権限やアクションの不具合は、PR の CI では見つからない**(デプロイの部分を飛ばすため)。ワークフローを変えたら、マージ後のデプロイの成功を必ず確かめる。失敗しても、前に公開したものが残る。
- `README.md` / `AGENTS.md` / `.claude/**` だけの変更では、デプロイは走らない。
- `upload-pages-artifact` の `include-hidden-files: true` を消さない。消すと `.well-known/security.txt` が本番から消える。

### アクションの固定と更新

- アクションは、タグではなくコミットの SHA で固定する(タグを書き換えられる攻撃への対策)。
  SHA は `gh api repos/<owner>/<repo>/commits/<tag> --jq .sha` で取り、行末に `# vX.Y.Z` を付ける。
- 月 1 回、Dependabot がまとめて更新の PR を作る。破壊的変更を含むことがあるので、**リリースノートを読んでからマージする**。
- `permissions:` は最小にしてある(書かないと全権限が付く)。足りなければ、そのジョブにだけ足す。
- checkout には `persist-credentials: false` を付け、ジョブ内にトークンを残さない。

### 予約マージ(merge-schedule.yml)

- PR 説明に `/schedule 日時`(日本時間)を書くと、その時刻に squash merge される。1 時間ごとに判定し、チェックがすべて成功している PR だけが対象。フォークからの PR は対象外。
- **予約マージでは、デプロイが走らないはず**(GITHUB_TOKEN でのマージは `push` のワークフローを起動しないため。使った記録がなく未確認)。使ったら Actions を見て、走っていなければ pages.yml を手動で実行する。
- 長く動きがないと、GitHub がこのワークフローを止めることがある。使う前に `gh workflow list --all` で見る。

---

## 11. 注意点・落とし穴

- 改行コードは LF と CRLF が混在している(`git ls-files --eol` で見られる)。編集するときは、そのファイルの改行コードを保つ。`sed -i` などで変わると、全行が差分に出る。
- `static/.well-known/security.txt` の `Expires` は 1 年以内が決まり([RFC 9116](https://www.rfc-editor.org/rfc/rfc9116))。**今は 2027-11-08 まで。来る前に延ばす。**
- 404 ページの深い URL での見え方は、手元では確かめられない。公開後に本番で見る。

---

## 12. コードと押さえ方のページ(/chords)

- 曲を流しながら、いまのコードと次のコード、指板(TAB 譜と同じ向き)、ダイアトニックの何番目か、曲全体のコード譜を出す。
- 曲を足す手順、データの書き方、解説の文の調子は、`chords-song` スキル(`.claude/skills/chords-song/SKILL.md`)にまとめてある。
- **音源は 1 分ほどに切り、最後をフェードアウトさせたものだけを置く。未発表の曲は置かない。**
  例外は Telepathy 2(全曲)と丘(サビの終わりの 1:35 まで)。どちらもメンバーが決めた。
- 音源は、再生したところから少しずつ読む。途中から読めない(Range に答えない)サーバーでは、自動で全部読む形に切り替わる。
- Space で再生と一時停止。ただし、Tab で選んだボタンやリンクの上では、それを押すキーのままにする。

---

## 13. 管理人へのひとこと(/note)

- 名前もメールアドレスも聞かない、返事なしの一方通行のフォーム。フッターの「管理人へ →」と、/chords の「ほかの曲のリクエスト →」から開く。トップの「ひとこと」とは別もの。
- 送り先は管理人の Google フォーム(質問は段落 1 つだけ)。回答はフォームの「回答」タブで読む。
  - `layouts/note.html` の `<form>` の `data-action`(`…/formResponse` の URL)と `data-entry`(`entry.番号`)で決まる。フォームを作り直したら、この 2 つを直す。
    番号は、フォームの `viewform` の HTML の `FB_PUBLIC_LOAD_DATA_` にある。
  - 別のサイトからの送信には結果が返らない(no-cors)ので、ページは送ったら「届きました」と出すだけ。届いたかは回答タブで確かめる。
  - フォームの設定で「メールアドレスを収集」と「ログイン必須」をオンにしない。ログインしていない人が送れなくなる。
- いたずら対策は、人には見えない欄(`.hp`)だけ。荒らされたら、Google フォームで回答の受付を止める。
