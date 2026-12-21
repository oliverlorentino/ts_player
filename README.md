# Still · iPhone 私人播放器

采用 React Native 自定义界面，支持 iOS AVPlayer 和 MobileVLCKit 两种播放内核。为个人 iPhone 16 Pro Max 与 Jellyfin 媒体库设计，日常开发可以使用 Windows。

## 当前状态

Still 0.2.1 支持 Jellyfin 登录、媒体库与文件夹浏览、搜索、分页、图片阅读、继续观看、自定义播放手势、码率与网络缓冲、音轨和字幕选择、播放进度同步。[源码仓库](https://github.com/oliverlorentino/ts_player)公开可见。

Windows 本机安装包保存在 `E:\ts_player\build\Still-unsigned.ipa`，版本、校验值和升级步骤见 [INSTALL_IPHONE.md](INSTALL_IPHONE.md)。`dist/` 存放供 iOS 使用的 JavaScript/Hermes 资源。

[iPhone 真机 Release 构建](https://github.com/oliverlorentino/ts_player/actions/runs/50726808084)已完成，安装包通过了 SHA-256、ZIP 完整性、arm64 架构、VLC 框架、iOS 视频组件、图片模块和内置 Hermes 包检查。

本版通过了 TypeScript 检查、27 项自动化测试、Expo 依赖版本检查和 iOS Hermes 导出。测试用模拟接口和触摸事件验证目录请求次数、翻页与拖动。手势手感、实际加载速度和解码兼容性仍需在连接真实 Jellyfin 的 iPhone 上验收。Expo Doctor 通过 16 项检查，剩余 1 项是原有依赖的兼容性元数据警告，详见下文。

## Windows 本地开发

安装 Node.js 22 LTS，然后在当前目录执行：

```powershell
npm ci
npm run check
```

- `npm run typecheck`：TypeScript 类型检查。
- `npm test`：接口协商、URL 安全、进度上报、文件夹查询和滑动计算测试。
- `npm run build`：生成 iOS JavaScript/Hermes 包，不生成 IPA。
- `npm start`：给已安装的开发构建提供热更新服务；不适用于普通 Expo Go。

VLC 是自定义原生模块，**不能用 Expo Go 测试这个播放器**。侧载 Release 包不依赖电脑上的开发服务器，手机能访问 Jellyfin 即可播放。

## 不购买 Mac、不付苹果开发者年费的安装路线

1. 把项目提交到你自己的 GitHub 仓库；不要提交 `node_modules`、凭据或构建产物。项目 `.gitignore` 已排除这些文件。
2. 在 GitHub 的 Actions 中选择 **Build iPhone IPA for personal sideloading**，点击 Run workflow。
3. 工作流在 macOS runner 上安装依赖、测试、生成 Xcode 项目、编译 arm64 真机 Release 包，再上传 `Still-iPhone-unsigned` 制品。它不需要 Apple ID、证书或签名密钥。
4. 下载制品并解压，得到 `Still-unsigned.ipa`。未签名 IPA 本身不能直接安装。
5. 如果本机已经有 AltServer，可以按 [安装说明](INSTALL_IPHONE.md) 直接选择 IPA 侧载。需要使用手机端 AltStore 时，按 [AltStore Windows 官方安装说明](https://faq.altstore.io/altstore-classic/how-to-install-altstore-windows) 在 Windows 安装 AltServer，并把 AltStore Classic 装到 iPhone。按其要求配置 iTunes/iCloud、信任电脑与设备开发者模式。
6. 将 IPA 传到 iPhone“文件”中，用 AltStore 的 My Apps → `+` 选择文件，用你自己的免费 Apple ID 签名安装。Apple ID 只输入到你信任的签名工具，**不要发到聊天、仓库或工作流里**。
7. 免费签名通常 7 天到期，需要刷新；AltStore 可以在与 AltServer 连接条件满足时自动刷新。免费账号还有同时安装 App 数量限制，详见 [AltStore 官方说明](https://faq.altstore.io/altstore-classic/your-altstore)。

这条路线免苹果开发者年费，但 GitHub macOS 构建额度/费用取决于你的 GitHub 套餐与仓库设置。未越狱 iPhone 不能跳过签名。工作流已完成首次真实云构建；后续修改主分支中的源码或构建配置会自动重新构建，也可手动运行。GitHub 制品保留 7 天，本机可保留下载的 IPA。

如果已经有付费开发者账号，可用 `eas.json` 的 `development` 或 `preview` 构建，通过 EAS 进行签名与设备分发；先在自己的终端完成 EAS 登录、项目关联和设备注册，再运行 `npm run ios:build`。此路线不作为免费侧载的前置要求。

## 使用

连接页填写完整的 Jellyfin 地址（支持局域网 HTTP、HTTPS 与 `/jellyfin` 子路径）、用户名和密码。允许 iOS 的“本地网络”权限。密码只用于登录，不落盘；访问令牌保存在 iOS 钥匙串。HTTPS 使用系统证书校验，不自动忽略不可信证书。

媒体库首页对应 Jellyfin 的用户视图；进入后使用 `ParentId`、`Recursive=false` 逐层浏览。呈现的是 Jellyfin 管理的媒体层级，不保证和服务器操作系统目录一一对应。搜索会包含当前文件夹下的子目录。网格/列表可切换。

### 文件夹与图片

关闭播放器后，列表会保留当前分页、搜索内容和滚动位置，同时在本机更新「接着上次看」。返回上层目录时优先恢复之前的列表。要查看服务器刚新增或删除的内容，请下拉刷新。

点开 Jellyfin 已识别为图片的项目，即可在当前文件夹或当前搜索结果中按顺序阅读，跳过文件夹和视频。可以左右滑动翻页，也可以点右侧看下一张、点左侧看上一张，点中央收放工具栏。双指捏合可放大至 5 倍，放大时可平移查看细节，恢复原比例后继续翻页。顶部返回键回到目录。

阅读器优先加载宽度上限为 2560 像素、高度上限为 4096 像素的预览，加载失败再尝试下载原图。原图受服务器下载权限与手机解码能力限制。封面和阅读图使用内存及磁盘缓存，缓存按用户与请求地址区分。页码后的 `+` 表示还有目录条目未读取。接近末尾会预取下一页，若中间有多页视频，可点「继续查找下一张」。

### 播放手势

正常播放、暂停和双击都不显示进度条。只有横向拖动时才出现 1.5 点细线，松手或取消立即隐藏。

| 操作 | 行为 |
| --- | --- |
| 左右拖动画面 | 按设置的灵敏度相对快进或后退，松手只跳转一次，不暂停也不弹出控件 |
| 双击左 / 右半侧 | 默认后退 / 快进 10 秒，不显示提示；步长可调整 |
| 单击画面 | 切换自定义控件，4 秒自动隐藏 |
| 在屏幕底部横向拖动 | 根据手指的横向位置跳转到全片对应位置，轻触不会跳转 |
| 播放设置 | 倍速、内嵌音轨/字幕、外挂字幕与兼容转码 |
| 横屏按钮 / 转动手机 | 播放时可横竖屏；退出恢复竖屏 |

### 播放内核和起播耗时

默认「自动」模式下，Jellyfin 允许直放、仅有一条 H.264 视频轨和一条 AAC 音轨、无字幕和外部轨道的 MP4/M4V 使用 iOS AVPlayer，加载时就设置续播位置。界面和拖动手势仍由 Still 控制。系统内核报告加载错误或持续播放请求 12 秒未收到首帧或有效播放进度时，自动使用原播放地址回退到 VLC。

在播放画面单击，左上区域显示当前内核。打开右上角「…」查看 Jellyfin 播放协商耗时和从点击到首帧的总耗时。总耗时包含协商，无需相加。VLC 以及未收到首帧事件的 iOS 播放会显示首次进度时间，两种指标不能直接等同。重试和重新选择播放模式时会重新计时。计时信息仅在当前播放器内显示。

要比较同一视频的两种内核，请在设置中切换「自动」与「仅 VLC」，在相同网络和相近位置交替测试。若「自动」没有显示快速直放，请先查看 Jellyfin 是否选择了转码，或视频是否包含额外音轨和字幕。

VLC 内核可直放 MKV、MP4、HEVC、H.264、DTS 等常见组合。不兼容或无法播放时自动尝试一次 Jellyfin H.264/AAC HLS 转码，也可以手动切换。播放位置每 10 秒、暂停、跳转和退出时同步；本机保留短期进度用于网络失败后的恢复。

iOS 快速直放由系统管理缓冲。VLC 网络缓冲设置为 `network-caching`，默认 1500 毫秒，可改成 500/3000/5000。保留 VLC 自动硬件解码选择、HTTP 重连，拖动松手后才请求跳转。**尚未实现整片离线下载、磁盘分片缓存或预测预读**；这些设置不能保证未缓存的远距离跳转零等待。片源码率、服务器磁盘、网络与关键帧间隔都会影响跳转。

## 架构与兼容性说明

- `App.tsx`：会话、设置与原生全屏播放入口。
- `src/lib/jellyfin.ts`：设备能力协商、直放/转码、文件夹 API 和播放会话上报。
- `src/screens/Library.tsx` 和 `src/lib/media.ts` 负责目录栈、分页去重和本地进度。
- `src/screens/PhotoReader.tsx` 负责图片翻页、缩放和加载恢复。
- `src/screens/Player.tsx`、`src/screens/FastVideo.tsx` 和 `src/screens/SeekSurface.tsx` 负责双内核播放、手势预览和轨道切换。
- `src/lib/storage.ts`：钥匙串令牌、本机偏好和恢复点。
- `.github/workflows/ios-unsigned.yml`：macOS 构建未签名真机 IPA。
- `scripts/patch-vlc.cjs`：安装后对锁定版本的 iOS 桥接代码做小范围修复；校验原文防止升级时悄悄失效。

目前锁定 Expo SDK 54 / React Native 0.81 的旧架构，因为 VLC 桥接库未声明新架构兼容。不要直接升级到强制新架构的 SDK。Expo Doctor 的 React Native Directory 检查可能仍报告 VLC 未测试新架构及其旧图标依赖缺少元数据；这不是原生编译通过的证明。

底层修复包括初始化参数类型、播放音频会话、进入后台暂停、出错回调、释放委托以及关闭可能包含媒体访问令牌的 VLC 调试日志。iOS 桥接发出的时间值是**毫秒**，界面和 Jellyfin 进度使用秒/100ns ticks，已做转换。

## 必须完成的真机验收

参见 [DEVICE_TESTS.md](DEVICE_TESTS.md)。目前不承诺杜比视界、HDR 色彩、所有封装/字幕、4K 高码率流畅度、AirPlay、画中画或后台播放。AirPlay、画中画、离线下载尚未实现；后台策略是暂停。内嵌 ASS/PGS 交给 VLC；外挂文本字幕目前通过 Jellyfin 转成 VTT，样式可能丢失，外挂图片字幕尚未验证。

## 参考

- [VLC React Native 播放器及 Expo 集成](https://github.com/razorRun/react-native-vlc-media-player)
- [Expo 自定义原生开发构建](https://docs.expo.dev/develop/development-builds/introduction/)
- [Jellyfin 格式与转码说明](https://jellyfin.org/docs/general/clients/codec-support/)

项目引入的第三方组件保留各自许可证；VLC/VLCKit 的许可证与分发义务需要在对外分发前核实，当前目标为个人自用开发。
