# FlClash 全局智能分流覆写配置

适用于 **FlClash (Windows & Android)** 的跨机场通用 JavaScript 覆写脚本，按平台拆分为两个完全独立的脚本文件，覆盖个人日常高频场景（日区 Google 账号、Android 端 Firefox 默认直连、ChatGPT 专区、韩国 Bybit、低倍率流媒体与社交平台、高校/学术文献），**每次同步订阅自动动态分拣节点，换机器或换协议无需改脚本**。

## 脚本文件说明

| 文件 | 适用平台 | 平台差异说明 |
| :--- | :--- | :--- |
| `FlClash_Override_Windows.js` | Windows 桌面端 | 保留桌面端常用 `.exe` 进程分流（含微信、QQ、腾讯会议、B站、网盘、远程控制等直连及 ChatGPT/Codex 进程分流）、IDM 更新拦截、Windows Update 与 Steam 下载 CDN 直连及系统 Hosts 解析；不覆写 `config.tun`（由客户端原生管理 TUN 路由）；移除 `Firefox` 策略组与 Mozilla 分流/DoH 金丝雀配置，将 `ChatGPT` 策略组统一精简为 OpenAI/ChatGPT/Codex 专组，并为全部 13 个策略组配置了透明底彩色 PNG 图标；采用桌面端测速周期（`300s`/`600s` + `3s` 超时）、收敛 DNS 监听至 `127.0.0.1:1053`、拦截 `+.resolver.arpa` 防浏览器自动升级 DoH、开启 `QUIC (443)` 嗅探与 `GEOIP,CN` 解析兜底 |
| `FlClash_Override_Android.js` | Android 移动端 | 保留 `Firefox` 策略组与 Mozilla 全系分流及 DoH 金丝雀配置，并将非 Google AI 组精简为带原生官方图标的 `ChatGPT` 专组（仅接管 OpenAI/ChatGPT 全系含语音 `livekit.cloud` 与 `sora.com`）；移除所有 `.exe` 进程、IDM 与 Windows Update（保留 `steam@cn` / `microsoft@cn` 直连与 `GEOSITE,steam` 代理）；采用省电测速周期（`600s`/`1200s` + `3s` 超时）、收敛 DNS 监听至 `127.0.0.1:1053`、拦截 `+.resolver.arpa` 防浏览器自动升级 DoH、开启 `QUIC (443)` 嗅探与 `GEOIP,CN` 解析兜底；关闭 `use-system-hosts` 并修复补齐 OPPO ColorOS (`+.coloros.com` / `+.allawnos.com` / `+.heytapmobile.com`) 等国产安卓 Wi-Fi 连通性检测域名至 `fake-ip-filter` |

---

## 核心特性

Windows 版策略组名称不带表情前缀，仍显示独立的彩色图标；下文含表情的组名适用于 Android 版，Windows 版对应名称去掉表情即可。

- **动态兼容多机场与节点变更**：不写死节点名与协议参数，自动识别并保留 AnyTLS / Hysteria2 / VLESS / Trojan 等协议；自动剔除流量/到期信息节点及高倍率节点（如 `*8`、`5倍消耗`）。
- **Google 全系定向 (`Google JP or HK`)**：将 Google 搜索/账号/Play/Pay、Gmail、Google 学术、YouTube、Gemini、Antigravity 全部统一归口管理（双端均默认日本节点，并额外提供 `🇭🇰⚡ Lowest Ping Auto HK`、`🇭🇰 HK Fallback` 及香港各节点以便按需切换香港线路）。
- **Firefox 全系独立分流 (`Firefox`，仅 Android 版)**：将 Mozilla / Firefox 账号同步 (Sync)、插件商店 (Add-ons)、Relay 隐私邮箱、浏览器自动更新 CDN、MDN 及底层 `mozgcp` / `mozaws` 云后端独立成组，**默认直连 (`DIRECT`)** 以避免共享代理 IP 触发 Fastly 人机验证或 TLS 断连，需要时可手动切换代理。
- **Bybit 防封号保护 (`🇰🇷 Bybit`)**：固定走韩国节点；若当前机场无韩国节点，自动回退 `REJECT` 阻断连接，避免误用受限地区 IP 触发风控。
- **防更新死锁与 DNS 防污染**：
  - 将机场订阅更新域名置顶直连，防止旧节点失效时无法拉取新节点；
  - 采用 `Fake-IP` + `#DIRECT` DNS，消除节点失联时的 DNS 循环依赖死锁（双端均对海外 IP 规则保留 `no-resolve`，仅对 `GEOIP,CN,DIRECT` 开启 `#DIRECT` 国内 DoH 动态解析兜底，避免未入 `geosite:cn` 的长尾国内域名误走代理）；
  - 双端均拦截 `+.resolver.arpa`（RFC 9462 DDR，返回 `rcode://name_error` 并加入 `fake-ip-filter`）以防 Chrome / Edge 等浏览器自动升级 DoH 绕过 `Fake-IP` 与校内网/国内分流；Android 版额外按 Mozilla 官方金丝雀规范对 `use-application-dns.net` 返回 `NXDOMAIN`。
- **Android 移动端精简与省电适配（仅 Android 版）**：彻底剥离桌面端 `.exe` 进程、IDM 与 Windows Update，关闭 `use-system-hosts`；拉长后台测速间隔至 `600s`（Fallback）/ `1200s`（Url-Test）并配 `3000ms` 超时以降低息屏 5G 唤醒耗电；收敛 DNS 监听至 `127.0.0.1:1053`、开启 `QUIC (443)` 嗅探，并修复补齐 OPPO ColorOS / 小米 / 华为 / vivo Wi-Fi 连通性检测域名到 `fake-ip-filter` 防止误报无网络。
- **零广告拦截规则**：不加入激进 `REJECT` 广告规则，避免误杀微信小程序、闲鱼、网课视频流。

---

## 策略组结构说明

### 1. 前排业务分流组（Windows 6 个 / Android 7 个，均为手动单选 `select`，互不重叠）

| 策略组 | 接管流量 | 推荐日常选择 |
| :--- | :--- | :--- |
| `Everything Else` | 除下列专用组及直连外的其余海外流量（GitHub、Claude/Grok 等未单独成组的海外站点、Z-Library、Steam 商店等） | `⚡ Lowest Ping Auto` 或任意自选节点 |
| `ChatGPT` | 双端均附带原生 ChatGPT 策略组图标并自动剔除港俄节点，统一精简为仅接管 OpenAI / ChatGPT 全系（含实时语音 `livekit.cloud` 与 `sora.com`，Windows 端额外覆盖 `ChatGPT.exe` 及 `codex*.exe` 桌面进程） | `🇯🇵⚡ Lowest Ping Auto JP`（默认）或 `🇯🇵 Japan Fallback` / 日/新/美节点 |
| `Google JP or HK` | Google 全家桶（Search、Account、Play、Pay、Gmail、Scholar、YouTube、Gemini、Antigravity）及 `GEOIP,google` | `🇯🇵⚡ Lowest Ping Auto JP`（默认）或 `🇯🇵 Japan Fallback` / 固定单个日本节点；同时内置 `🇭🇰⚡ Lowest Ping Auto HK`、`🇭🇰 HK Fallback` 及香港各节点（日本节点在前、香港节点在后） |
| `Media (Except YouTube)` | 除 YouTube 外的海外流媒体与社交平台（Netflix、X、Telegram、Instagram、Discord、Reddit，含 Telegram 专属 IP 段、Instagram `fbcdn.net` 视频流 CDN 及 Windows 端 Telegram/Discord 进程兜底） | `💰 Low-Cost Auto`（默认，自动走 `0.1x`/`0.2x` 低倍率节点，也可手切 `⚡ Lowest Ping Auto`） |
| `Firefox`（仅 Android 版） | Mozilla / Firefox 全家桶（账号同步 Sync、插件商店、Relay、自动更新 CDN、MDN、新标签页推荐流及 `GEOSITE,mozilla`） | 默认 `DIRECT`（直连更稳且减少触发 Fastly 验证）；必要时可手切 `Everything Else` 或日区节点 |
| `🇰🇷 Bybit` | `bybit.com` / `bytick.com` 等 | `🇰🇷 韩国`（无韩国节点机场自动 `REJECT`） |
| `Academic Web` | 外文学术期刊库（Nature、RSC、ScienceDirect、Springer、IEEE、Wiley、ACS、arXiv 等） | 校园网保持 `DIRECT`；校外可切 `Everything Else` |

### 2. 后排底层自动引擎（双端均 7 个，Fallback 在前，Url-Test 在后）

| 策略组 | 类型 | 作用范围 |
| :--- | :--- | :--- |
| `Global Fallback` | `fallback` | 全机场安全节点按顺序容灾故障转移（Windows `300s` / Android 省电 `600s`、`timeout 3000ms`） |
| `🇯🇵 Japan Fallback` | `fallback` | 仅在日本安全节点内部容灾（平时锁死首个可用节点不跳 IP，断线才切下一台；Windows `300s` / Android `600s`、`timeout 3000ms`） |
| `🇭🇰 HK Fallback` | `fallback` | 仅在香港安全节点内部容灾（Windows `300s` / Android `600s`、`timeout 3000ms`） |
| `⚡ Lowest Ping Auto` | `url-test` | 全机场安全节点（排除高倍率）中自动测速选最低延迟（Windows `600s` / Android 省电 `1200s`、`timeout 3000ms`） |
| `🇯🇵⚡ Lowest Ping Auto JP` | `url-test` | 仅在日本安全节点中自动测速选最低延迟（Windows `600s` / Android `1200s`、`timeout 3000ms`、`tolerance 100ms`，兼顾低延迟与防小幅抖动频繁换 IP） |
| `🇭🇰⚡ Lowest Ping Auto HK` | `url-test` | 仅在香港安全节点中自动测速选最低延迟（Windows `600s` / Android `1200s`、`timeout 3000ms`、`tolerance 100ms`） |
| `💰 Low-Cost Auto` | `url-test` | 仅在 `<1x` 低倍率节点中自动择优（Windows `600s` / Android `1200s`、`timeout 3000ms`） |

---

## 安装与配置指南

### Windows 电脑端

1. **导入脚本**：打开 FlClash -> **「工具 -> 自定义配置资源 -> 脚本」** -> 点 `+` 导入本仓库的 `FlClash_Override_Windows.js`。
2. **绑定订阅**：回到 **「配置」** -> 订阅卡片右键 **「扩展」** -> 模式选 **「脚本」** 并勾选 `FlClash_Override_Windows`。
3. **底层网络开关建议**：
   - **「工具 -> 进阶配置 -> 网络」**：开启 **虚拟网卡 (TUN)**，栈模式选 **`mixed`**，添加覆写项 **`MTU`** 设为 **`1500`**，开启 **绕过私有路由地址**。
   - **「工具 -> 进阶配置 -> 常规」**：开启 **查找进程**、**自动关闭连接**，并在 **内核 -> 添加覆写项** 中开启 **`IPv6`**（配合脚本 `dns.ipv6: false` 防止泄漏移动/宽带原生 IPv6）。
   - **「工具 -> 进阶配置 -> DNS」**：保持覆写关闭，直接沿用脚本配置。
   - **「工具 -> 资源」**：开启 **自动更新**，定期同步 GeoIP / GeoSite 数据库。

### Android 手机端

1. 将 `FlClash_Override_Android.js` 发送至手机，在 **「工具 -> 脚本」** 导入并在订阅 **「覆写 -> 脚本」** 中选中启用。
2. **「工具 -> 网络」**：
   - 开启 **VPN**、**IPv6**、**DNS劫持**，栈模式选 **`mixed`**。
   - **关闭「允许应用绕过VPN」**（防止 Google Play 服务自行绕开隧道走 5G 漏 IP 导致日区掉区）。
3. **「工具 -> 访问控制」**：开启黑名单模式（**拒绝已选应用**），勾选微信、支付宝、云闪付、手机银行、淘宝、闲鱼、B站、学习通等国内 App 绕过 VPN（**切勿勾选** `Google Play 商店`、`Google Play 服务`、`YouTube`、`Chrome`、`Firefox`、`Gmail`、`ChatGPT`、`Bybit`）。
4. **「工具 -> 常规」**：开启 **统一延迟**、**TCP并发**、**自动关闭连接**、**内核 IPv6**、**Geo低内存模式**；关闭 **查找进程**。
5. *注意*：未 Root 安卓同一时间仅支持单个 VPN 运行，开启 UU 手游加速器或手机端 Tailscale 时系统会暂时断开 FlClash。

---

## 日常维护

- **机场换机器 / 换协议 / 新增节点**：直接在 FlClash **「配置」** 页点击订阅的 **「同步」** 即可全自动适配，无需修改脚本。
- **修改本仓库脚本后生效**：在对应设备的 FlClash 中删除旧脚本并重新导入更新后的 `FlClash_Override_Windows.js` 或 `FlClash_Override_Android.js`（或直接在编辑器内保存触发重编译）。
