// note.md のフォーム。送り先は Google フォーム(返事はできない、一方通行のひとこと)。
// form の data-action に formResponse の URL、data-entry に質問の entry.番号 を入れる。
// Google フォームは別のサイトからの送信に中身を返さないので(no-cors)、送れたかどうかは分からない。送ったら「届きました」と出す。
const form = document.querySelector("form.note");
if (form) {
    const box = form.querySelector("textarea"), btn = form.querySelector("button"), note = form.querySelector(".sent");
    const say = (t) => { note.textContent = t; note.classList.add("on"); };
    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const text = box.value.trim();
        if (!text) return;
        // 見えない欄が埋まっていたら、送ったふりだけする
        if (form.querySelector(".hp").value) { box.value = ""; say("届きました。ありがとう"); return; }
        const { action, entry } = form.dataset;
        if (!action || !entry) return;
        btn.disabled = true;
        try {
            await fetch(action, { method: "POST", mode: "no-cors", body: new URLSearchParams({ [entry]: text }) });
            box.value = "";
            say("届きました。ありがとう");
        } catch (err) {
            say("送れませんでした。少しあとでもう一度");
        } finally {
            btn.disabled = false;
        }
    });
}
