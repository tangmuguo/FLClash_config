# FlClash 全局智能分流覆写配置

适用于 **FlClash (Windows & Android)** 的跨机场通用 JavaScript 覆写脚本，按平台拆分为两个完全独立的脚本文件，覆盖个人日常高频场景（日区 Google 账号、Firefox 服务默认直连、非 Google AI 工具、韩国 Bybit、低倍率流媒体与社交平台、高校/学术文献），**每次同步订阅自动动态分拣节点，换机器或换协议无需改脚本**。

## 脚本文件说明

| 文件 | 适用平台 | 平台差异说明 |
| :--- | :--- | :--- |
| `FlClash_Override_Windows.js` | Windows 桌面端 | 完整保留桌面端 `.exe` 进程分流、IDM 更新拦截、Windows Update 与 Steam 下载 CDN 直连、系统 Hosts 解析及 **Tailscale TUN / MagicDNS 共存** |
| `FlClash_Override_Android.js` | Android 移动端 | 保持相同策略组结构；移除所有 `.exe` 进程、IDM、Windows Update、Steam 下载 CDN 与全部 Tailscale / `config.tun` 覆写（保留 `GEOSITE,steam` 供手机令牌/商店使用）；关闭 `use-system-hosts` 并补充国产安卓 Wi-Fi 连通性检测域名至 `fake-ip-filter` |

---

## 核心特性

- **动态兼容多机场与节点变更**：不写死节点名与协议参数，自动识别并保留 AnyTLS / Hysteria2 / VLESS / Trojan 等协议；自动剔除流量/到期信息节点及高倍率节点（如 `*8`、`5倍消耗`）。
- **日区 Google 全系锁定 (`🇯🇵 Google JP`)**：将 Google 搜索/账号/Play/Pay、Gmail、Google 学术、YouTube、Gemini、Antigravity 全部统一锁定日本节点，防止账号归属地漂移或支付风控。
- **Firefox 全系独立分流 (`Firefox`)**：将 Mozilla / Firefox 账号同步 (Sync)、插件商店 (Add-ons)、Relay 隐私邮箱、浏览器自动更新 CDN、MDN 及底层 `mozgcp` / `mozaws` 云后端独立成组，**默认直连 (`DIRECT`)** 以避免共享代理 IP 触发 Fastly 人机验证或 TLS 断连，需要时可手动切换代理。
- **Bybit 防封号保护 (`🇰🇷 Bybit`)**：固定走韩国节点；若当前机场无韩国节点，自动回退 `REJECT` 阻断连接，避免误用受限地区 IP 触发风控。
- **防更新死锁与 DNS 防污染**：
  - 将机场订阅更新域名置顶直连，防止旧节点失效时无法拉取新节点；
  - 采用 `Fake-IP` + `#DIRECT` DNS 与全规则 `no-resolve`，消除节点失联时的 DNS 循环依赖死锁；
  - 按 Mozilla 官方金丝雀规范对 `use-application-dns.net` 返回 `NXDOMAIN`（`rcode://name_error`），让 Firefox 自动回退走系统 DNS，避免浏览器内置 DoH 绕过 `Fake-IP` 与校内网/国内分流。
- **Tailscale TUN 共存（仅 Windows 版）**：排除 `100.64.0.0/10` / `fd7a:115c:a1e0::/48` 网段与 `Tailscale` 网卡，`+.ts.net` 跳过 Fake-IP 并定向 `100.100.100.100` MagicDNS（只需不在 Tailscale 中开启 Exit Node，即可与 FlClash TUN 同时运行）。
- **Android 移动端精简适配（仅 Android 版）**：彻底剥离桌面端 `.exe` 进程、IDM、Windows Update 与 Tailscale / `config.tun` 覆写，将 VPN 路由交由 FlClash 客户端原生管理，并补充小米/华为/vivo/OPPO Wi-Fi 连通性检测域名到 `fake-ip-filter` 防止误报无网络。
- **零广告拦截规则**：不加入激进 `REJECT` 广告规则，避免误杀微信小程序、闲鱼、网课视频流。

---

## 策略组结构说明

### 1. 前排 7 个业务分流组（均为手动单选 `select`，互不重叠）

| 策略组 | 接管流量 | 推荐日常选择 |
| :--- | :--- | :--- |
| `Everything Else` | 除下列专用组及直连外的其余海外流量（GitHub、Z-Library、Steam 商店等） | `⚡ Lowest Ping Auto` 或任意自选节点 |
| `AI (Except Google)` | 非 Google 系 AI（ChatGPT、Codex、Claude、OpenRouter、Perplexity、HuggingFace、Cursor、Copilot、Grok），已自动剔除港俄节点 | `🇯🇵⚡ Lowest Ping Auto JP`（默认）或 `🇯🇵 Japan Fallback` / 日/新/美节点 |
| `🇯🇵 Google JP` | Google 全家桶（Search、Account、Play、Pay、Gmail、Scholar、YouTube、Gemini、Antigravity）及 `GEOIP,google` | `🇯🇵⚡ Lowest Ping Auto JP`（默认）或 `🇯🇵 Japan Fallback` / 固定单个日本节点 |
| `Media (Except YouTube)` | 除 YouTube 外的海外流媒体与社交平台（Netflix、X、Telegram、Instagram、Discord、Reddit，含 Telegram 专属 IP 段及 Windows 端 Telegram/Discord 进程兜底） | `💰 Low-Cost Auto`（默认，自动走 `0.1x`/`0.2x` 低倍率节点，也可手切 `⚡ Lowest Ping Auto`） |
| `Firefox` | Mozilla / Firefox 全家桶（账号同步 Sync、插件商店、Relay、自动更新 CDN、MDN、新标签页推荐流及 `GEOSITE,mozilla`） | 默认 `DIRECT`（直连更稳且减少触发 Fastly 验证）；必要时可手切 `Everything Else` 或日区节点 |
| `🇰🇷 Bybit` | `bybit.com` / `bytick.com` 等 | `🇰🇷 韩国`（无韩国节点机场自动 `REJECT`） |
| `Academic Web` | 外文学术期刊库（Nature、RSC、ScienceDirect、Springer、IEEE、Wiley、ACS、arXiv 等） | 校园网保持 `DIRECT`；校外可切 `Everything Else` |

### 2. 后排 5 个底层自动引擎（Fallback 在前，Url-Test 在后）

| 策略组 | 类型 | 作用范围 |
| :--- | :--- | :--- |
| `Global Fallback` | `fallback` | 全机场安全节点按顺序容灾故障转移 |
| `🇯🇵 Japan Fallback` | `fallback` | 仅在日本安全节点内部容灾（平时锁死首个可用节点不跳 IP，断线才切下一台） |
| `⚡ Lowest Ping Auto` | `url-test` | 全机场安全节点（排除高倍率）中自动测速选最低延迟 |
| `🇯🇵⚡ Lowest Ping Auto JP` | `url-test` | 仅在日本安全节点中自动测速选最低延迟（`interval 600s`、`tolerance 100ms`，兼顾低延迟与防小幅抖动频繁换 IP） |
| `💰 Low-Cost Auto` | `url-test` | 仅在 `<1x` 低倍率节点中自动择优 |

---

## 安装与配置指南

### Windows 电脑端

1. **导入脚本**：打开 FlClash -> **「工具 -> 自定义配置资源 -> 脚本」** -> 点 `+` 导入本仓库的 `FlClash_Override_Windows.js`。
2. **绑定订阅**：回到 **「配置」** -> 订阅卡片右键 **「扩展」** -> 模式选 **「脚本」** 并勾选 `FlClash_Override_Windows`。
3. **底层网络开关建议**：
   - **「工具 -> 进阶配置 -> 网络」**：开启 **虚拟网卡 (TUN)**，栈模式选 **`mixed`**，添加覆写项 **`MTU`** 设为 **`1500`**，开启 **绕过私有路由地址**（不要在此手动覆盖排除路由地址，以免冲掉脚本内置的 Tailscale 网段）。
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
