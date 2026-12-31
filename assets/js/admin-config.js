/* 管理员面板配置
 * 当前为纯静态站点的前端密钥校验：只保存密钥的 SHA-256 哈希，不保存明文。
 * 注意：前端校验只能挡住普通访客；懂技术的人仍可查看/绕过源码，不能当成真正的服务器安全。
 * 要修改管理密钥，把下面 keyHash 换成新密钥的 SHA-256（方法见 README「管理员面板」）。
 */
window.ADMIN_CONFIG = {
  sessionKey: "xlz_admin_session_v1",
  announcementStorageKey: "xlz_announcements_v1",
  galleryStorageKey: "xlz_gallery_v1",
  keyHash: "8d90ee81749609dcaaa41c02fb133aecf165f0a74070e5ef42f64b9c4a1c18ec"
};
