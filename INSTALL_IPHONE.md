# 把 Still 装到自己的 iPhone

新版是包含 VLC 的原生 Release 包，不依赖电脑运行开发服务器。未签名 IPA 需要用自己的 Apple 账号通过侧载工具签名。

## 从旧版升级

1. 保留手机上的 Still，将 iPhone 连到电脑并解锁，启动 Windows 上的 AltServer。
2. 按住 Shift 点击任务栏右下角的 AltServer 菱形图标，选择 **Sideload .ipa…**，选择自己的 iPhone 和下方的 IPA 文件。详见 [AltServer 直接侧载说明](https://faq.altstore.io/release-notes/altserver)。
3. 使用上次成功安装 Still 的同一个 Apple 账号签名。直接侧载需要定期手动重装。若出现签名冲突，先核对账号，避免直接卸载丢失数据。
4. 打开 Still 的设置，确认底部显示「Still 0.2.1」，检查登录状态和续播位置。

## 安装包

- Windows 本机 `E:\ts_player\build\Still-unsigned.ipa`。
- 在 [GitHub 构建记录](https://github.com/oliverlorentino/ts_player/actions/runs/50726808084) 下方的 Artifacts 中选择 `Still-iPhone-unsigned`。下载 ZIP 后解压得到 IPA。云端保留 7 天，本机文件不受此期限影响。
- 版本 0.2.1，arm64 真机，最低 iOS 15.1，包标识 `com.still.personalplayer`。
- IPA 的 SHA-256 为 `9320f21335001175bfb940ddd1cd1581f28017d64e91a60bed375e6f11d7c964`。
- 旧版备份保存在 `E:\ts_player\build\0.2.0\Still-unsigned.ipa`。

## 通过手机上的 AltStore Classic 安装

1. 如果手机上还没有 AltStore Classic，按 [AltStore 的 Windows 官方安装说明](https://faq.altstore.io/altstore-classic/how-to-install-altstore-windows) 配置 AltServer、iTunes/iCloud，并安装 AltStore 到手机。使用官方来源；按照设备提示信任电脑、开发者证书并开启开发者模式。
2. 将 `Still-unsigned.ipa` 传入 iPhone 的“文件”App。也可以在 iPhone 上登录 GitHub 后下载上述构建制品，再解压 ZIP。
3. 打开 AltStore → My Apps → `+`，选择 IPA，由 AltStore 使用你的 Apple ID 签名安装。账号和密码只输入签名工具，不放进源码、GitHub 或聊天。
4. 打开 Still，填写 Jellyfin 地址、用户名和密码。局域网连接时允许本地网络权限。

免费签名通常 7 天到期，需要通过 AltStore 刷新；自动刷新依赖 AltServer 的可连接状态。免费账号同时侧载的 App 数量受限制，见 [官方说明](https://faq.altstore.io/altstore-classic/your-altstore)。这一步不能通过直接点开 IPA 来跳过。

## 第一轮体验检查

先在长目录里播放一个 MP4 和一个 MKV，检查播放时没有常驻进度条、横拖出现细线、松手隐藏、返回后仍停在原列表位置。再点开一张照片，试试左右划、点右侧翻页、点中央隐藏工具栏、双指缩放。单击画面核对当前播放内核，点「…」查看协商耗时与起播总耗时。自动模式下符合条件的 MP4 使用 iOS 快速直放，可在设置选择「仅 VLC」对照。VLC 默认网络缓冲为 1.5 秒，可在设置调整。

本版尚未在你的 iPhone 上实测安装、图片翻页、HDR 显示或拖动性能。详细检查项见 [DEVICE_TESTS.md](DEVICE_TESTS.md)。
