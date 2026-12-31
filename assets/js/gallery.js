/* 寻灵镇「世界掠影」数据 —— 首页掠影卡片与灯箱的默认内容。
 * 管理员可在 admin.html 的「世界掠影」标签页编辑并「导出掠影数据」，用导出的文件覆盖本文件即可让所有访客看到新画面。
 * palette: emerald 翠绿 / autumn 深秋 / snow 初雪 / cherry 樱花；seed: 1–9999 的整数，换一个数字就是另一座岛。
 */
window.GALLERY_DATA = {
  version: 1,
  heading: {
    title: "世界掠影",
    subtitle: "四张来自方块宇宙的明信片。点击任意一张，看得更近一点。"
  },
  items: [
    { id: "g1", tag: "主世界", title: "星辉原野 · 晨光", palette: "emerald", seed: 11 },
    { id: "g2", tag: "群系", title: "暮色林地 · 深秋", palette: "autumn", seed: 23 },
    { id: "g3", tag: "冬季", title: "霜白山脉 · 初雪", palette: "snow", seed: 37 },
    { id: "g4", tag: "春日", title: "樱落之岛 · 黄昏", palette: "cherry", seed: 51 }
  ]
};
