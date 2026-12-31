# 寻灵镇 XLZ-寻灵镇 · Minecraft 服务器网站

一个以深色星空 + 暖金质感为主视觉的 Minecraft Java 版服务器展示站，风格参考 `habi.scarefree.cn`：顶部公告、玻璃拟态导航、大字 Hero、浮空岛主视觉、卡片式内容、公告弹窗、FAQ 与页脚。另含发红包演示页和内容管理面板。

纯静态站点，**零依赖、零构建**，所有视觉素材由代码生成（SVG 等距像素场景 + Canvas 星空），不依赖外部图片或 CDN。

> **本站不展示服务器地址。** 访客通过 QQ 群公告获取地址与进服说明；config.js 和页面里都不包含服务器地址。

![桌面端首屏](preview.png)

## 目录结构

```
minecraft-server-site/
├─ index.html                     页面结构（文案在这里改）
├─ redpacket.html                 发红包页面（前端演示）
├─ admin.html                     内容管理面板（公告、顶部横条、世界掠影）
├─ preview.png                    桌面端预览截图
├─ preview-redpacket.png          发红包页预览截图
├─ preview-admin.png              管理员面板预览截图
├─ preview-admin-gallery.png      管理员面板「世界掠影」预览截图
├─ preview-admin-login.png        管理员登录页预览截图
├─ README.md
├─ CONTENT-GUIDE.md               内容修改速查（详细版见「内容修改指南」文档）
├─ DEPLOY.md                      上线部署速查（详细版见「上线指南」文档）
└─ assets/
   ├─ css/style.css               主题、布局、响应式、动画
   ├─ css/redpacket.css           发红包页专用样式
   ├─ css/admin.css               管理员面板专用样式
   └─ js/
      ├─ config.js                你的服务器配置（改这里）
      ├─ announcements.js         顶部公告 + 公告数据（可由管理员面板导出覆盖）
      ├─ gallery.js               世界掠影数据（可由管理员面板导出覆盖）
      ├─ admin-config.js          管理密钥哈希与会话/存储配置
      ├─ voxel.js                 等距像素场景生成器（浮空岛）
      ├─ main.js                  配置注入、复制、弹窗、公告与掠影渲染、星空
      ├─ redpacket.js             发红包页表单校验、随机拆分、记录（localStorage）
      └─ admin.js                 管理员登录、公告/掠影增删改、导出数据文件
```

## 本地预览

直接双击 `index.html` 即可；或在本目录打开终端运行：

```bash
python -m http.server 8765
# 打开 http://127.0.0.1:8765/
```

> 剪贴板 API 在 `http://localhost` 或 HTTPS 下工作最完整；`file://` 下复制群号会自动退回到兼容模式。

## 先改成你的服务器

打开 `assets/js/config.js`，改这些：

| 字段 | 说明 |
|---|---|
| `name` / `nameEn` | 服务器名称、英文名（导航和标题自动更新） |
| `version` | 版本范围，如 `Java 1.20 – 1.21.4` |
| `mode` | 验证模式，如 `正版 / 离线双模式` |
| `qqGroup` | QQ 群号；页面上所有「复制 QQ 群号」按钮会复用它 |
| `launchDate` | 开服日期 `YYYY-MM-DD`，用于计算「稳定运行 N 天」 |
| `demo` | 演示数据：在线人数、上限、注册冒险者、方块数 |

```js
// 示例
name: "拾光方块",
nameEn: "SHIGUANG",
qqGroup: "987654321",
launchDate: "2026-06-01",
```

页面上的在线人数等目前是 `demo` 里的展示用数据（页面有「演示数据」标注）。网站刻意不保存服务器地址，因此没有接入需要地址的实时状态查询；如需真实在线人数，需要另接一个不暴露地址的后端代理。

## 想改文案 / 公告 / 功能卡片

静态文案主要在 `index.html` 里，搜索对应标题即可：

- **顶部公告 / 公告**：推荐用 `admin.html` 面板编辑。顶部横条和公告卡片由 `assets/js/announcements.js` 渲染；`index.html` 里保留的旧公告 HTML 只作禁用 JS 时的兜底，日常不用改
- **Hero / 加入区 / FAQ / 页脚**：搜索对应文字
- **功能卡片**：搜索 `class="feature-card`（6 张，`data-no` 是右上角编号）
- **玩法介绍**：搜索 `class="world-card`（3 张）
- **FAQ**：搜索 `class="faq-item`（`<details>` 标签，想加一条复制一组即可）
- **页脚**：搜索 `site-footer`
- **世界掠影**：推荐用 `admin.html` 的「世界掠影」标签页编辑；页面由 `assets/js/gallery.js` 渲染。每张卡片可改标签、标题、配色和种子，并支持新增 / 删除卡片

更详细的分步操作（含搜索词、字段表、常见问题）见 `CONTENT-GUIDE.md` 与「寻灵镇网站-内容修改指南」文档。

## 发红包页（前端演示）

顶部导航的「红包」或 `redpacket.html` 进入：

- 两个类型：贡献点红包 / 抽奖红包，金额单位为贡献点；
- 拼手气（随机）或普通（等额），普通红包要求总金额能被份数整除；
- 口令、祝福语可选；发送后弹窗展示拆分预览；
- 「红包记录」保存在当前浏览器的 `localStorage`（键名 `xlz_redpackets_v1`），可单条删除/清空；
- 旧版红包记录会自动迁移，不再支持的类型会被清理；
- **不会真正扣除贡献点或发放奖励**，也不联网。正式运营要接服务器后端 API 与账号系统。

改红包页文字/类型/默认值：编辑 `redpacket.html` 与 `assets/js/redpacket.js`；改样式：`assets/css/redpacket.css`。

## 管理员面板（公告与世界掠影）

入口：`admin.html`，首页与红包页页脚都有「管理入口」小链接；页面带 `noindex`。当前默认密钥见下载目录里的《寻灵镇网站-管理员密钥.txt》（**没有放进站点压缩包**），公开部署前建议更换。

已实现：

- 密钥登录 / 退出（输入错误有提示，密钥输入框可切换显示）；
- 顶部公告编辑：开头强调词、公告内容、版本标签、显示开关；
- 公告新增 / 修改 / 删除、置顶、分类标签、日期、摘要与正文；
- 正文支持简单格式：空行或换行分段、`## 小标题`、`- 列表项`；其余内容按纯文本显示，不执行 HTML；
- 「世界掠影」标签页：编辑区块标题与副标题，新增 / 修改 / 删除掠影卡片，调整标签、标题、场景配色（翠绿 / 深秋 / 初雪 / 樱花）和 1–9999 的种子，编辑器实时显示场景预览；
- 「导出公告数据」下载 `announcements.js`，「导出掠影数据」下载 `gallery.js`；对应区块的「恢复默认」清掉浏览器里的修改。

**关于「发布」：**这是纯静态站点，面板没有服务器权限。保存的改动只写入当前浏览器的 `localStorage`：公告与顶部横条用键名 `xlz_announcements_v1`，掠影用 `xlz_gallery_v1`；刷新当前浏览器首页即可看到。要让所有访客看到，必须在对应标签页点「导出…」，用下载的 `announcements.js` 或 `gallery.js` 覆盖站点里的 `assets/js/` 同名文件，再重新上传站点文件夹。

**关于安全：**密钥只在前端做 SHA-256 哈希比对（`assets/js/admin-config.js`），会话保存在 `sessionStorage`。它只能挡住普通访客，懂技术的人仍可查看/绕过源码，**不能当作真正的服务器权限控制**；不要把管理员面板当成多人后台。

**更换密钥：**在浏览器控制台运行下面的代码，把新密钥生成的 64 位十六进制结果填到 `assets/js/admin-config.js` 的 `keyHash` 字段，保存后刷新：

```js
crypto.subtle.digest("SHA-256", new TextEncoder().encode("你的新密钥"))
  .then(buf => console.log([...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("")));
```

`sessionStorage` 与当前 `keyHash` 绑定，换密钥后旧会话会自动失效，需要重新登录。

## 换配色 / 场景

- 主题色在 `assets/css/style.css` 顶部的 `:root` 变量：`--gold`、`--gold-light`、`--teal`、`--bg` 等。
- 场景是 `assets/js/voxel.js` 里纯 SVG 生成的。想换轮廓改掠影卡片里的种子 `seed`（1–9999），想换季节改 `palette`（`emerald` / `autumn` / `snow` / `cherry`）；调色盘都在 `PALETTES` 对象里。
- 字体使用系统中文字体（Noto Serif SC / 宋体 / 微软雅黑等）和 Consolas；没有外链字体，离线打开也一致。

## 部署

上传整个文件夹到任意静态空间即可（GitHub Pages、Netlify、Vercel、对象存储、Nginx 都行）。例如 Nginx：

```nginx
server {
    listen 80;
    server_name mc.example.com;
    root /var/www/minecraft-server-site;
    index index.html;
    location / { try_files $uri $uri/ /index.html; }
}
```

## 已经包含的交互

- 复制 QQ 群号（带 Toast 提示）；页头、Hero、加入区都能一键复制
- 在线状态点（展示数据）、稳定运行天数自动计算
- 公告「阅读全文」详情弹窗、世界掠影灯箱、FAQ 折叠
- 发红包页：类型/方式切换、金额校验、随机拆分预览、localStorage 记录
- 管理员面板：密钥登录、公告与顶部公告、公告增删改、掠影区块文案与卡片增删改、实时场景预览、恢复默认、导出 `announcements.js` / `gallery.js`
- 移动端汉堡菜单、滚动出现动画、回到顶部
- 星空 Canvas 背景（尊重系统「减少动态效果」设置）
- 关闭 JS 时页面内容仍然可读（无动画）

## 说明

- 页面中的 QQ 群号、在线人数、注册人数、公告与掠影内容均为**演示数据**，请替换为你的真实信息后再公开使用。
- 本站不公开服务器地址，入服地址请加入 QQ 群后查看群公告。
- 本站是玩家自建服务器展示页。Minecraft 名称及相关内容为 Mojang Studios / Microsoft 所有；页面已包含：
  `NOT AN OFFICIAL MINECRAFT PRODUCT. NOT APPROVED BY OR ASSOCIATED WITH MOJANG OR MICROSOFT.`
- 网站主体不需要后端；管理员面板只是前端密钥门槛 + 浏览器本地存储。若想让公告对所有访客实时发布、支持多管理员协作并防止篡改，需要再接一个带账号权限的服务器后端。
