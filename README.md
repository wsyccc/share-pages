# 分享资料

[分享站](https://wsyccc.github.io/share-pages/) 使用 GitHub Pages 的免费公开仓库，从 `main` 直接发布。

## 发布公开页面

将独立的 UTF-8 HTML 存到 `public/<slug>/index.html` 后提交到 `main`。页面地址为 `https://wsyccc.github.io/share-pages/public/<slug>/`。如需从站点首页访问，给仓库根目录的 `index.html` 加一个链接。

## 发布口令页面

1. 打开[口令页面生成器](https://wsyccc.github.io/share-pages/tools/lock/)，选择独立 HTML，生成随机口令并保存。
2. 下载生成的 `locked-page.html`，将它作为 `locked/<slug>/index.html` 提交到 `main`。原始 HTML、口令以及需要保密的标题请保存在仓库外。
3. 分享 `https://wsyccc.github.io/share-pages/locked/<slug>/`，另发口令给收件人。

工具在浏览器本地以 AES-GCM 加密，PBKDF2-SHA-256 按口令派生密钥。收件人也在浏览器本地解密。解锁后的页面可以使用内嵌 CSS、JavaScript 和数据图片。相对路径、远程图片、API 调用及远程脚本不适用于这类独立加密页。

这个仓库和密文可被任何人下载，因此请用生成器给出的随机口令。短数字 PIN 容易被离线猜测。旧密文及已解锁的内容可以被收件人留存。GitHub Pages 不提供逐人访问、撤回或过期控制。
