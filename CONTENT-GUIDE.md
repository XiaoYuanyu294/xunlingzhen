# 寻灵镇网站 · 内容修改速查

> 本站**不展示服务器地址**，访客通过 QQ 群公告获取地址与进服说明。  
> 改之前先备份整个站点文件夹（或保留最初的压缩包）。推荐 VS Code / 记事本；打开页面按 `Ctrl+F` 搜索，改完 `Ctrl+S`，浏览器 `Ctrl+F5` 强刷。

## 文件地图

| 文件 | 管什么 |
|---|---|
| `assets/js/config.js` | 名字、版本、验证模式、QQ 群、开服日期、演示数据 —— **先改这个** |
| `index.html` | 页面静态文案：标题、玩法、FAQ、页脚；也是禁用 JS 时公告的兜底 |
| `admin.html` | 内容管理面板（公告、顶部横条、世界掠影；密钥登录） |
| `assets/js/announcements.js` | 顶部公告和公告卡片的数据源（管理员面板导出后覆盖它） |
| `assets/js/gallery.js` | 首页「世界掠影」数据源（管理员面板导出后覆盖它） |
| `assets/js/admin-config.js` | 管理密钥哈希、会话、公告与掠影存储键 |
| `redpacket.html` | 发红包页面 |
| `assets/css/style.css` | 颜色、字体、标题大小（进阶） |
| `assets/js/voxel.js` | 浮空岛场景配色与形状（进阶） |
| `assets/js/main.js` | 复制、弹窗、公告与掠影渲染、菜单、星空背景（一般不动） |

## config.js 字段

| 字段 | 示例 | 说明 |
|---|---|---|
| `name` / `nameEn` | `寻灵镇` / `XLZ-寻灵镇` | 中文名 / 英文名 |
| `version` | `Java 1.20.1(随后续版本更新改动)` | 版本范围 |
| `mode` | `正版验证模式` | 验证模式 |
| `qqGroup` | `362695734` | QQ 群号；所有「复制群号」按钮都用它 |
| `launchDate` | `2025-11-15` | 开服日期（自动算运行天数） |
| `demo` | `{ online:128, max:500, registered:3842, blocks:"12.6M" }` | 页面展示用的演示数据 |

注意：只改冒号后面的值，保留英文引号 `"` 和逗号 `,`，不要改成中文引号。  
**本页不需要、也不包含服务器地址**；访客先加 QQ 群再看群公告。

## 首页（index.html）搜索关键词

| 想改什么 | Ctrl+F 搜索 |
|---|---|
| 顶部公告 | 推荐用管理员面板；静态兜底搜 `id="site-announce"`（会被 `announcements.js` 覆盖） |
| 公告右侧版本标签 | 管理员面板的「右侧版本标签」，数据在 `announcements.js` 的 `banner.extra` |
| Hero 大标题 | `id="hero-title"`（两行，第二行 gold 是金色渐变） |
| Hero 说明 | `class="hero-lead"`（含“服务器地址不在此页公开”提示） |
| Hero 主按钮 | `data-copy="qq"`（复制 QQ 群号） |
| Hero 其他按钮 | `探索玩法` / `查看公告` |
| Hero 小胶囊 | `class="hero-chips"`（前两个自动取 version / mode） |
| 数据带标签 | `class="stat-label"`（数字在 config.demo 与 launchDate） |
| 主视觉角标 | `7×24 稳定运行` / `星辉信标` |
| 向下探索提示 | `scroll-hint` |

带 `data-cfg="..."` 的 span 会自动从 config.js 取值，**不要手改它们**（刷新会被覆盖）；改 config.js 即可。目前页面里的 `host`/服务器地址占位已全部移除。

## 世界卡片 / 玩法卡片

- 世界卡片：搜 `class="world-card`（3 张）：`world-index` 小字、`h3`、`p`、`.tag` 标签。
- 玩法卡片：搜 `class="feature-card`（6 张）：`data-no="01"` 编号、`feature-icon`（inline SVG）、`h3`、`p`、`tags`。复制整段 `article` 可新增，删除整段可移除。

## 世界掠影

推荐打开 `admin.html`，切到「世界掠影」标签页：

- 区块标题和副标题可以直接改；
- 左侧列表可选中、新建、删除掠影卡片；
- 每张卡片可改左上角标签、标题、场景配色和随机种子；
- 编辑器内会按配色与种子实时生成场景预览，保存后在首页生效；
- `palette`：`emerald` 翠绿 / `autumn` 深秋 / `snow` 初雪 / `cherry` 樱花；`seed` 取 1–9999 的整数，换一个就是另一座岛。

数据在 `assets/js/gallery.js` 的 `heading` 与 `items` 中；`index.html` 里的 `.gallery-card` 只是禁用 JS 时的兜底，日常不直接改。保存后只写入当前浏览器的 `localStorage`（键 `xlz_gallery_v1`）；要让所有访客看到，需点「导出掠影数据」，用下载的 `gallery.js` 覆盖 `assets/js/gallery.js` 再重新上传。

## 公告、世界掠影与管理面板

推荐直接打开 `admin.html`，用密钥登录后管理内容。当前默认密钥见下载目录里的《寻灵镇网站-管理员密钥.txt》（不在站点压缩包里）。

面板能做什么：

- 改顶部公告（强调词、内容、版本标签、显示开关）；
- 新建 / 修改 / 置顶 / 删除公告；
- 填分类、日期、标题、摘要、正文；正文支持空行/换行分段、`## 小标题`、`- 列表项`，其余按纯文本显示；
- 「世界掠影」标签页：改区块标题/副标题，新建、修改、删除掠影卡片，改标签/标题/配色/种子并实时预览；
- 导出 `announcements.js` / `gallery.js`、恢复默认、退出登录。

**只在浏览器里保存：**公告与顶部横条写入当前浏览器的 `localStorage`（键 `xlz_announcements_v1`），掠影写入 `xlz_gallery_v1`，刷新当前浏览器首页能看见。要让所有访客看到，必须在对应标签页点「导出…」，用下载的 `announcements.js` 或 `gallery.js` 覆盖 `assets/js/` 同名文件，再重新上传站点。

公告数据结构在 `assets/js/announcements.js`：`banner` 管顶部横条，`news` 数组管公告卡片，每条有 `id / tag / date / title / excerpt / body / pinned`。直接用文本编辑器改也可以，但管理员面板更方便；`index.html` 里保留的 `news-card` 只是禁用 JS 时的兜底，日常不需要改。

**安全提醒：**管理密钥仅在浏览器端校验（SHA-256 哈希），懂技术的人可查看或绕过源码，不能等同于服务器权限控制，也不能阻止别人改自己浏览器里的显示。真正防止篡改、让所有人实时看到公告，需要后端账号与发布接口。

## 加入区 / FAQ / 页脚

- 加入区：搜 `id="join"`；说明文字在 `.join-copy p`；QQ 群号框自动取 config 的 `qqGroup`，按钮是「复制群号」；
- 三步说明在 `class="step"`：1 复制 QQ 群号 → 2 在群公告获取服务器地址 → 3 打开 Minecraft 添加服务器。
- FAQ：搜 `class="faq-item"`（`<details>`），改 `<summary>` 问题文字和 `.faq-answer` 答案；整段复制可新增。
- 页脚：搜 `class="site-footer"`；说明文字 `.footer-brand p`；联系方式自动取 config（QQ 群、版本、入服方式）；上线后把 `.disclaimer` 里「演示数据」相关提示改成自己的声明，**保留下一行英文 Mojang 声明**。

## 发红包页（redpacket.html）

- 入口：顶部导航「红包」或页脚「发红包」；文件：`redpacket.html` + `assets/css/redpacket.css` + `assets/js/redpacket.js`。
- 文案/类型：在 `redpacket.html` 搜索 `贡献点红包 / 抽奖红包`、`拼手气红包 / 普通红包` 等。
- 逻辑：`assets/js/redpacket.js` 顶部 `TYPE_META` 管类型名与单位（贡献点）；校验、随机拆分、`localStorage` 记录键 `xlz_redpackets_v1`。旧版记录会自动迁移或清理。
- 这是**前端演示**：不会真的扣贡献点或发奖励，记录只存在当前浏览器；正式使用需接后端 API。清理演示记录可在页面「红包记录 → 清空记录」，或清浏览器站点数据。

## 管理员面板（admin.html）

- 入口：`admin.html`（页脚「管理入口」）；默认密钥看下载目录的《寻灵镇网站-管理员密钥.txt》；
- 公告与顶部横条的标题 / 摘要 / 正文等文案都在面板里填，不需要改 HTML；
- 「世界掠影」标签页可改区块文案、卡片标签/标题/配色/种子，并支持新增、删除和实时预览；
- 保存后只影响当前浏览器；导出 `announcements.js` 或 `gallery.js` 覆盖站点文件并重新上传后，才对所有访客生效；
- 改密钥：见 README「管理员面板」里的控制台代码，把生成的哈希填到 `assets/js/admin-config.js` 的 `keyHash`；
- 密钥只做前端校验，页面已明确标注这不是完整的服务器权限控制。

## 换配色 / 字体（style.css）

顶部 `:root`：

```css
:root {
  --bg: #080706;
  --text: #eee2c9;
  --gold: #d7a65c;
  --gold-light: #f4d391;
  --teal: #49d8c5;
}
```

只改颜色值，不改变量名。标题大小：搜索 `.hero h1` 的 `font-size: clamp(36px, 4.5vw, 66px)`。

## 检查清单

1. 保存为 **UTF-8**，否则中文乱码。
2. `Ctrl+F5` 强刷。
3. 检查顶部在线胶囊、Hero 标签、统计数字、加入区 QQ 群、页脚是否同步。
4. 公告弹窗、FAQ、世界掠影灯箱、手机菜单都点一遍。
5. 管理面板发布后：确认导出了 `announcements.js` / `gallery.js` 且已覆盖上传；换一个浏览器（不登录管理面板）验证新公告和掠影对访客可见。
6. 修改语法出错导致样式丢失：`Ctrl+Z` 撤销并保存，或从备份恢复对应文件。
7. 上线并换上真实信息后：把页脚「演示数据」提示改成自己的声明（保留 Mojang 非官方声明）。

## 常见问题

| 现象 | 处理 |
|---|---|
| 配置改了没生效 | 强刷；检查 `config.js` 有没有漏英文逗号/引号；F12 → Console 看报错 |
| 中文乱码 | 用 UTF-8 重新保存 |
| 复制没反应 | 用 localhost/https 打开；页面会提示手动复制 |
| 在线人数是固定的 128 | 目前是 `demo` 演示数据；本项目不保存服务器地址，未接实时查询 |
| 管理面板改了公告，别的电脑看不到 | 这是纯前端本地保存；导出 `announcements.js`，覆盖站点文件并重新上传 |
| 世界掠影改了别的电脑看不到 | 导出 `gallery.js`，覆盖 `assets/js/gallery.js` 并重新上传 |
| 掠影卡片保存后首页画面没变 | 确认改了配色/种子且点了「保存掠影」；`Ctrl+F5` 强刷；其他访客要看到需导出上传 |
| 管理面板改了但本机首页没变 | `Ctrl+F5` 强刷；确认访问的是同一浏览器/同一个站点地址，并检查是否点了「保存公告」 |
| 点开公告无正文 | 公告正文为空或数据文件有误；到管理面板重新填写并保存 |
| 加了卡片不显示 | 检查 `</article>` / `</details>` 是否闭合、class 是否写对 |

## 发布

把整个 `minecraft-server-site` 文件夹上传到任意静态空间，根目录直接放 `index.html`、`redpacket.html`、`admin.html` 和 `assets/` 即可，无需构建。
