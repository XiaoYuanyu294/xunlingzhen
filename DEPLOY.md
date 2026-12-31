# 寻灵镇网站 · 上线指南（速查版）

> 纯静态站点：把文件夹传到静态空间/服务器即可，无需构建。**本站不公开服务器地址**；入服地址只放在 QQ 群公告。

## 1. 上线前 3 分钟

1. `assets/js/config.js`：改 `name / nameEn / version / mode / qqGroup / launchDate / demo`。
2. `index.html`：替换 Hero、玩法/世界卡片、FAQ、页脚里的示例文案；公告、顶部公告和世界掠影可在 `admin.html` 里改。
3. 顶部公告右侧的版本标签在管理员面板「右侧版本标签」或 `assets/js/announcements.js` 的 `banner.extra` 中，和 `config.version` 保持一致。
4. 确认页面没有任何真实入服地址 / IP / 端口；
5. 替换成真实信息后，把页脚 `.disclaimer` 的「演示数据」说明改成自己的声明（保留 Mojang 非官方声明）。
6. 本地预览：双击 `index.html` 或 `python -m http.server 8765` → `http://127.0.0.1:8765/`。
7. 点一遍：复制 QQ 群号、公告弹窗、FAQ、世界掠影灯箱、手机菜单、发红包页、管理员登录与掠影预览。
8. 更换管理员密钥：见 README「管理员面板」；默认密钥只在下载目录的密钥文件里，不要放进站点。

需要上传的文件：`index.html`、`redpacket.html`、`admin.html` + `assets/`。`preview*.png`、`README.md`、`CONTENT-GUIDE.md`、本文件可传可不传。**只传单个 index.html 会导致红包页、管理页和样式缺失。**

### 管理员面板（纯静态）

- 管理地址是 `admin.html`；默认密钥见下载目录的《寻灵镇网站-管理员密钥.txt》，该文件不在站点压缩包里，不要上传。
- 密钥只在前端做 SHA-256 校验，能被懂技术的人查看/绕过，不能当真正的服务器后台权限。公开部署前建议换密钥。
- 在面板保存公告/掠影只写入当前浏览器的 `localStorage`；要让所有访客看到，必须导出对应文件（`announcements.js` 或 `gallery.js`），覆盖站点的 `assets/js/` 同名文件后重新上传。
- 上线后从另一个未登录管理面板的浏览器检查新公告和掠影，确认发布流程有效。

## 2. 选路线

| 方案 | 费用 | 适合 |
|---|---|---|
| GitHub Pages | 免费，需要 GitHub 账号 | 试用/分享，自动 HTTPS；国内访问可能不稳 |
| Cloudflare Pages / Netlify Drop | 免费，需要账号 | 拖拽上传，自动 HTTPS，可绑域名；国内速度视网络 |
| 国内云服务器 + Nginx | 服务器/月起（以官网为准） | 国内访问最稳；大陆域名需 ICP 备案 |
| 国内对象存储 + CDN | 按量，通常很便宜 | 静态站、抗流量；大陆自定义域名一般需备案 |

## 3. GitHub Pages

1. 新建 Public 仓库 → Add file → Upload files → 拖入 `index.html` 和 `assets/` → Commit。
2. Settings → Pages → Source: Deploy from a branch → Branch: main，目录 `/ (root)` → Save。
3. 等 1～3 分钟，网址是 `https://你的用户名.github.io/仓库名/`（若仓库名是你的用户名.github.io，则直接是 `https://你的用户名.github.io/`）。
4. 更新：覆盖上传同名文件并 commit，或：

```bash
git init
git add index.html redpacket.html admin.html assets
git commit -m "发布寻灵镇网站"
git branch -M main
git remote add origin https://github.com/你的用户名/仓库名.git
git push -u origin main
```

5. 自定义域名（可选）：Settings → Pages → Custom domain；到域名商 DNS 加 CNAME（www → 你的用户名.github.io），裸域按 GitHub 官方文档加 A 记录；生效后勾 Enforce HTTPS。

## 4. Cloudflare Pages / Netlify Drop

**Cloudflare Pages**：登录 → Workers & Pages → Create → Pages → Upload assets → 填项目名 → 拖入整个站点文件夹 → Deploy → 得到 `https://项目名.pages.dev`。更新时再建一次部署。绑定域名在 Custom domains。

**Netlify Drop**：打开 `app.netlify.com/drop` → 拖入站点文件夹 → 得到 `https://随机名.netlify.app`；Site settings 改站点名；Domain management 绑域名。

> 这些都是海外平台，部分网络下访问慢；面向国内请用下面方案 C。

## 5. 国内云服务器 + Nginx

Ubuntu 为例：

```bash
sudo apt update && sudo apt install -y nginx

# 本地上传（PowerShell 自带 scp）
scp -r minecraft-server-site/* ubuntu@你的服务器公网IP:/tmp/site/

# 登录服务器后
sudo mkdir -p /var/www/minecraft-server-site
sudo cp -r /tmp/site/* /var/www/minecraft-server-site/
sudo chown -R www-data:www-data /var/www/minecraft-server-site
```

`/etc/nginx/sites-available/minecraft-server-site`：

```nginx
server {
    listen 80;
    listen [::]:80;
    server_name 你的网站域名;

    root /var/www/minecraft-server-site;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }
    location /assets/ {
        expires 7d;
        add_header Cache-Control "public, max-age=604800";
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/minecraft-server-site /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx

# HTTPS（Let's Encrypt 免费证书，自动续期）
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d 你的网站域名
```

- 云厂商安全组放行入站 80、443。
- 大陆服务器绑定域名需先 ICP 备案；不想备案可用免费平台二级域名，或选择香港/海外服务器。
- 以后更新：覆盖 `/var/www/minecraft-server-site/` 下文件，Ctrl+F5 即可，不用重启 Nginx。
- 宝塔面板：上传文件 → 建站绑域名 → SSL → Let's Encrypt 一键申请。

## 6. DNS 与 HTTPS 速览

- **CNAME**：平台域名（GitHub/Cloudflare/Netlify 的地址）。
- **A 记录**：指向自己网站服务器的公网 IP（不是 Minecraft 入服地址）。
- DNS 生效一般几分钟～24 小时。
- 免费平台自带 HTTPS；自建 Nginx 用 certbot；**复制按钮在 HTTPS 或 localhost 下才最完整**。

## 7. 上线后检查

- [ ] 首页星空/浮空岛/Hero 正常显示
- [ ] 点「复制 QQ 群号」→ 顶部提示「已复制 QQ 群号」
- [ ] 公告「阅读全文」弹窗、FAQ 展开、世界掠影灯箱可用
- [ ] 红包页可打开，控制台无报错
- [ ] 管理入口可打开，密钥登录、保存公告、导出公告数据正常
- [ ] 管理面板「世界掠影」可改区块文案和卡片，场景预览、保存、导出掠影数据正常
- [ ] 用另一个未登录的浏览器确认访客能看到公告（如已发布）
- [ ] 用另一个未登录的浏览器确认访客能看到掠影修改（如已发布）
- [ ] 手机打开：不横向滚动，右上角菜单可展开
- [ ] 页面没有任何真实入服地址/IP/端口
- [ ] F12 → Console 无红色报错，Network 里 css/js 均 200
- [ ] 地址栏有 HTTPS 锁

## 8. 以后更新

- 改好本地文件先预览；保持 UTF-8。
- GitHub Pages：重新上传/commit/push，等 1～2 分钟。
- Cloudflare Pages / Netlify：新建部署/重新拖入文件夹。
- Nginx：覆盖文件 → Ctrl+F5。
- 管理面板：保存后先导出对应数据文件（`announcements.js` / `gallery.js`），覆盖 `assets/js/` 同名文件，再按上面的方式重新上传。
- 接了 CDN：更新后到 CDN 控制台 purge 缓存。
- 每次大改前把站点文件夹压缩备份一份。

## 9. 常见问题

| 现象 | 处理 |
|---|---|
| 404 / Not Found | `index.html` 不在根目录，或 Pages 的 Branch/Folder 没选对；等 1～3 分钟 |
| 有字没样式/星空 | `assets/` 没传或层级不对；路径区分大小写；F12 Network 看 css/js 是否 404 |
| 中文乱码 | 保存为 UTF-8 后重新上传 |
| 复制没反应 | 必须 HTTPS（或 localhost）；否则按提示手动复制 |
| 内容没更新 | Ctrl+F5；GitHub Pages 等 1～2 分钟；CDN purge 缓存 |
| 管理面板改了掠影，其他访客看不到 | 保存只写当前浏览器；在「世界掠影」标签页导出 `gallery.js`，覆盖站点文件并重新上传 |
| 海外平台很慢/打不开 | 换网络试；或迁移到国内云服务器/已备案域名 |
| 域名打不开 | DNS 没生效/记录错；安全组 80/443 没开；`sudo nginx -t`、`systemctl status nginx` |
| HTTPS 不安全 | 证书没签发完；大陆服务器先备案；`certbot --nginx` 重新申请 |

## 10. 安全与隐私

- 不要把真实入服地址/IP、管理后台地址放进网页、config.js、图片文件名或公开仓库。
- 不要把备份、个人文件、密码上传到网站目录或公开仓库。
- GitHub 公开仓库里的所有文件都是公开的。
- QQ 群开启加群验证；群公告放入服说明并定期检查管理员权限。
- 本站主体无数据库/后端的业务接口；管理员面板的密钥校验和内容存储都在浏览器本地。若要让公告与掠影对所有人实时发布、支持多管理员协作并防止篡改，需要另接带账号权限的服务器后端。
- 管理员面板不是安全边界：不要把真正的密码、密钥、备份或个人文件上传到公开站点目录。

详细图文版见《寻灵镇网站-上线指南.docx / .pdf》。
