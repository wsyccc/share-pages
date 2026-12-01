"use strict";

async function deriveKey(passphrase, salt, use) {
  const input = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(passphrase), "PBKDF2", false, ["deriveKey"]
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 600_000, hash: "SHA-256" },
    input, { name: "AES-GCM", length: 256 }, false, [use]
  );
}

function fromBase64(encoded) {
  return Uint8Array.from(atob(encoded), char => char.charCodeAt(0));
}

function toBase64(bytes) {
  const chunks = [];
  for (let offset = 0; offset < bytes.length; offset += 16_384) {
    chunks.push(String.fromCharCode(...bytes.subarray(offset, offset + 16_384)));
  }
  return btoa(chunks.join(""));
}

function initUnlock() {
  const form = document.querySelector("#unlock");
  const passphrase = document.querySelector("#code");
  const status = document.querySelector("#status");
  const submit = document.querySelector("#submit");
  const frame = document.querySelector("#content");
  const { salt, iv, ciphertext } = JSON.parse(document.querySelector("#payload").textContent);

  form.addEventListener("submit", async event => {
    event.preventDefault();
    submit.disabled = true;
    status.textContent = "正在解锁…";
    try {
      if (!crypto.subtle) {
        status.textContent = "请通过 HTTPS 在新版浏览器打开此页面。";
        return;
      }
      const key = await deriveKey(passphrase.value, fromBase64(salt), "decrypt");
      const plain = await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: fromBase64(iv) }, key, fromBase64(ciphertext)
      );
      const isolation = "<!doctype html><meta charset=utf-8>" +
        '<meta http-equiv="Content-Security-Policy" content="' +
        "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; " +
        "img-src data: blob:; font-src data:; media-src data: blob:; base-uri 'none'; form-action 'none'" +
        '">';
      frame.srcdoc = isolation + new TextDecoder().decode(plain);
      passphrase.value = "";
      form.closest("main").hidden = true;
      frame.hidden = false;
      frame.focus();
    } catch {
      status.textContent = "无法解锁。请检查口令或重新下载页面。";
      passphrase.select();
    } finally {
      submit.disabled = false;
    }
  });
}

function lockedHtml(payload) {
  const script = [deriveKey, fromBase64, initUnlock].map(fn => fn.toString()).join("\n\n");
  return `<!doctype html>
<html lang="zh-Hans">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:; frame-src about:; base-uri 'none'; form-action 'none'">
<title>口令页面 · Locked page</title>
<style>
:root{font:16px/1.65 system-ui,sans-serif;color:#18312c;background:#f3f5ee}
*{box-sizing:border-box}
body{margin:0}
main{width:min(100% - 2rem,30rem);margin:clamp(3rem,14vw,8rem) auto;padding:1.6rem;background:white;border:1px solid #d5e0d5;border-radius:1.2rem}
h1{font-size:1.75rem;line-height:1.2;margin:0 0 .9rem}
label,input{display:block}
input{width:100%;padding:.6rem;margin:.4rem 0 1rem;border:1px solid #a9bdaf;border-radius:.5rem;font:inherit}
button{padding:.55rem .9rem;border:0;border-radius:.5rem;background:#215b4e;color:white;font:inherit;cursor:pointer}
button:disabled{opacity:.65}
p{color:#445b52;margin:.6rem 0 0}
iframe{width:100%;height:100dvh;border:0;display:block;background:white}
[hidden]{display:none!important}
:focus-visible{outline:3px solid #9e6725;outline-offset:3px}
</style>
</head>
<body>
<main>
  <h1>口令页面 <span lang="en">· Locked page</span></h1>
  <form id="unlock">
    <label for="code">口令 <span lang="en">· Passphrase</span></label>
    <input id="code" type="password" autocomplete="off" required>
    <button id="submit">解锁 <span lang="en">· Unlock</span></button>
    <p id="status" role="status"></p>
  </form>
  <noscript><p>请启用 JavaScript。<span lang="en">Enable JavaScript to unlock.</span></p></noscript>
</main>
<iframe id="content" title="Unlocked page" sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox" referrerpolicy="no-referrer" hidden></iframe>
<script id="payload" type="application/json">${JSON.stringify(payload)}</script>
<script>
${script}
initUnlock();
</script>
</body>
</html>`;
}

const form = document.querySelector("#pack");
const input = document.querySelector("#passphrase");
const fileInput = document.querySelector("#source");
const show = document.querySelector("#show");
const submit = document.querySelector("#download");
const status = document.querySelector("#status");

function updateVisibility() {
  input.type = show.checked ? "text" : "password";
}

show.addEventListener("change", updateVisibility);
document.querySelector("#generate").addEventListener("click", () => {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const chars = Array.from(crypto.getRandomValues(new Uint8Array(24)), byte => alphabet[byte % alphabet.length]);
  input.value = chars.join("").match(/.{6}/g).join("-");
  show.checked = true;
  updateVisibility();
  input.select();
});

form.addEventListener("submit", async event => {
  event.preventDefault();
  const file = fileInput.files[0];
  if (!file || !/\.html?$/i.test(file.name) || input.value.length < 12) {
    status.textContent = "请选择 HTML 文件，并使用至少 12 个字符的口令。";
    return;
  }
  if (!crypto.subtle) {
    status.textContent = "请通过 HTTPS 在新版浏览器打开此工具。";
    return;
  }

  submit.disabled = true;
  status.textContent = "正在本机加密…";
  try {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveKey(input.value, salt, "encrypt");
    const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, await file.arrayBuffer());
    const output = lockedHtml({
      salt: toBase64(salt),
      iv: toBase64(iv),
      ciphertext: toBase64(new Uint8Array(ciphertext)),
    });
    const url = URL.createObjectURL(new Blob([output], { type: "text/html;charset=utf-8" }));
    const download = document.createElement("a");
    download.href = url;
    download.download = "locked-page.html";
    document.body.append(download);
    download.click();
    download.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
    status.textContent = "已生成 locked-page.html。请保存口令，再发布加密后的文件。";
  } catch {
    status.textContent = "未能加密。请检查文件后再试一次。";
  } finally {
    submit.disabled = false;
  }
});
