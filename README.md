# FlClash 双端分流覆写

Windows 和 Android 共用一份分流逻辑，各自生成能直接导入 FlClash 的独立脚本。Android 同时提供 Concord 与 Mihomo 两份独立产物，升级客户端时互不影响远程同步。使用时只需要本机对应的文件。

| 平台 | 导入文件 | 平台特有行为 |
| --- | --- | --- |
| Windows | [FlClash_Override_Windows.js](./FlClash_Override_Windows.js) | [FlClash 0.9.7-pre.2](https://github.com/concord-net/FlClash/releases/tag/v0.9.7-pre.2)（Concord）。通用与媒体组默认用 Smart（300 秒周期），三个专组默认用 Fallback，CS2、完美和 5E 共用直连开关 |
| Android（Concord） | [FlClash_Override_Android_Concord.js](./FlClash_Override_Android_Concord.js) | [FlClash 0.9.7-pre.2](https://github.com/concord-net/FlClash/releases/tag/v0.9.7-pre.2)（Concord）。通用与媒体组默认用 Smart，三个专组默认用 Fallback，保留 Mozilla 独立分组、手机厂商连通性检测例外与移动端测速间隔 |
| Android（Mihomo） | [FlClash_Override_Android.js](./FlClash_Override_Android.js) | [FlClash 0.9.5](https://github.com/concord-net/FlClash/releases/tag/v0.9.5)（Mihomo）。保留原有远程地址与策略结构，Mozilla 服务独立分组，保留手机厂商连通性检测例外，延长后台测速间隔 |

## 升级与使用

1. 在 FlClash 的「工具 → 脚本」（旧版为「工具 → 进阶配置 → 脚本」）中导入或更新对应的 JS（支持本地导入，或点击右上角 `+` 通过下方 GitHub Raw URL 导入远程脚本，后续在脚本菜单中点击「同步」即可更新），并在订阅的「扩展」中选择「脚本」绑定。菜单名称可能因版本不同略有差异。
   - **Windows**：`https://raw.githubusercontent.com/tangmuguo/FLClash_config/main/FlClash_Override_Windows.js`
   - **Android（Concord）**：`https://raw.githubusercontent.com/tangmuguo/FLClash_config/main/FlClash_Override_Android_Concord.js`
   - **Android（Mihomo）**：`https://raw.githubusercontent.com/tangmuguo/FLClash_config/main/FlClash_Override_Android.js`
2. 选择**规则模式**。客户端的全局或直连模式会绕过分流。检查额外置顶规则，取消与脚本冲突的 DNS、嗅探覆写项。开启 GeoSite、GeoIP 资源自动更新。
3. **Windows 与 Android（Concord）使用 0.9.7-pre.2，Android（Mihomo）使用 0.9.5**，分别同步对应脚本并重新应用配置。FlClash 可能记住同名组的旧选择，按下表核对各组默认项（尤其是 Concord 版使用 Smart 的通用与媒体组，以及使用 Fallback 的三个专组）。要让 Smart 自动选路，请清除 Smart 组内手动固定的节点。
4. 检查连接日志中的匹配规则和最终节点。节点地区根据名称推断，无法验证真实出口、服务可用地区或固定 IP。请核对实际出口及服务使用条件。

**订阅要求**　必须提供内联 `proxies`。混合订阅只用内联节点生成策略组，保留原有 Provider 配置。纯 `proxy-providers`、空列表、无可用节点和重复名称会明确报错。应用失败时，检查客户端当前实际运行的配置。

### 推荐客户端设置

- **Windows**　需要接管非系统代理流量时开启 TUN。Concord 使用内置网络栈，忽略 `tun.stack`。需要进程兜底时将「查找进程」设为 strict 或 always。TUN、MTU、IPv6 和进程查找由客户端控制。
- **Android**　开启 VPN 和 DNS 劫持；Mihomo 版栈模式可选 mixed，0.9.7-pre.2（Concord）使用内置网络栈，忽略 `tun.stack`。进程查找可关闭。关闭「允许应用绕过 VPN」。被访问控制排除的应用不会经过任何脚本规则，包括内置浏览器打开的链接。需要执行专组限制的应用应由 VPN 接管。
- **两端**　关闭「追加系统DNS」，取消冲突的 DNS 覆写。[Concord 0.9.7-pre.2](https://github.com/concord-net/FlClash/blob/v0.9.7-pre.2/lib/common/recipe.dart#L440-L441) 和 [Android 0.9.5](https://github.com/concord-net/FlClash/blob/v0.9.5/lib/common/task.dart#L344-L375) 都可能在脚本执行后追加系统 DNS。脚本不改变系统路由，应用自带的加密 DNS、未被接管的流量仍需单独检查。
- **Steam 与下载**　Concord 版将 `GEOSITE,steam@cn` 国内下载 CDN 归入直连，Steam 客户端的登录、在线连接、商店、社区与海外下载源仍按原规则分流；Android（Mihomo）与其他游戏保持原有通用规则。

### Windows 上用完美或 5E 玩 CS2

1. 同步 Windows 脚本并应用配置，在 FlClash 选**规则模式**，开启 **TUN**，将「查找进程」设为 **always**（也可用 strict）。确认「代理」页出现 **CS2** 组。
2. 打开平台前选好下表中的模式。完美和 5E 都用同一个 `cs2.exe`，脚本无法根据启动来源自动切换。FlClash 可能记住上一次的选择。
3. 从平台启动游戏并进服，在「连接」中查看 `cs2.exe` 的 UDP 流量。用 `DIRECT` 时，比赛连接应经过 CS2 组并以 `DIRECT` 为出口。进程为空时先检查进程查找和 TUN 是否生效。若客户端已提前命中其他规则，检查额外置顶规则。

| CS2 组 | 适用场景 | 对三者新连接的影响 |
| --- | --- | --- |
| `DIRECT`（默认） | 完美、5E 对局 | 识别到的游戏、平台和专用辅助进程的 TCP、UDP 都直连，不依赖代理节点的 UDP 能力或 Smart 切换 |
| `PASS` | 官匹、海外服或停用这项改动 | [继续匹配后面的原有规则](https://github.com/concord-net/concord/blob/08d5aa526c2826c1912b568f7b355cf3b318fb0e/crates/tunnel/src/route.rs#L497-L519)，国内目标仍可直连，其他目标按原策略处理，后台平台连接也一起切换 |

开关覆盖 `cs2.exe`、`5EClient.exe`、`Bucky64.exe`、`完美世界竞技平台.exe`、完美的 pwautil 和 WmgpOptimizer 系列，以及 5E 的 `vibran` 目录下的 `steamlauncher.exe` 和 `steamnet_check.exe`。未识别的进程继续按原规则处理。没有对公共域名、整段 UDP 端口或服务器 IP 统一放行，也不改变 DNS、Fake-IP、嗅探或 TUN 参数。

#### 游戏直连后仍与 Steam 一起掉线

FlClash 0.9.6 可能把 Windows 的 Teredo 隧道地址变化当成网络切换，重置经过内核的连接。TUN 下的 `DIRECT` 也会受影响，FlClash 网卡本身可以一直保持连接。详见[上游问题记录](https://github.com/concord-net/FlClash/issues/3225)和[官方修复](https://github.com/concord-net/FlClash/commit/250ac34443a41bacb0489e3f6c8094e5e6852edd)。

[v0.9.7-pre.1+1 发布说明](https://github.com/concord-net/FlClash/releases/tag/v0.9.7-pre.1%2B1)已列出修复。仅拦截探测包仍可能发生隧道地址变化，因此覆写脚本不再单独处理 Teredo。同步脚本不会改变 Windows 的隧道设置。

如果复现了上述问题、暂时保留 0.9.6 且不用 Xbox 等依赖 Teredo 的服务，可在对局外单独禁用系统 Teredo。该设置会在退出 FlClash 后保留，不关闭普通 IPv6。按 [Microsoft 的 netsh 说明](https://learn.microsoft.com/zh-cn/windows-server/administration/windows-commands/netsh-interface)操作。

1. 用 `netsh interface teredo show state` 记录原来的 `Type`。仅有 `State = offline` 时仍可能重试。
2. 在管理员终端运行 `netsh interface teredo set state type=disabled`，再次核对 `Type = disabled`。
3. 要恢复时，在管理员终端把类型改回第 1 步的值。例如原值为 `natawareclient` 时运行 `netsh interface teredo set state type=natawareclient`。

**开局前应用配置，对局中保持设置不变。** 已建立的连接可能沿用原出口，建议从新连接测试。可先打超过 10 分钟的 5E 死斗，再核对有无停包和同期 Steam 断开。Steam 仍按原规则分流。若另用 UU 加速器，沿用原先的独立用法，先关闭 FlClash 和 TUN，再开加速器。

#### 赛后核对（可选）

在项目根目录用 Node.js 运行。第一条检查今天，第二条按本地日期回查并核对 Windows 中名为 FlClash 的网络事件。日期换成实际比赛日。

```powershell
node scripts/check-cs2.js
node scripts/check-cs2.js --date 2026-01-15 --flclash
```

工具自动查找 Steam 库，读取 `game\csgo\clientconsole.log`（通过启动标记识别 5E）、`game\csgo\pwa_*_YYYYMMDD.log`（完美）和 Steam 的 `logs\connection_log.txt`。找不到时可用 `--steam-dir` 指定 Steam 根目录，或用 `--csgo-dir` 指定 `game\csgo` 目录。单独指定文件请看 `node scripts/check-cs2.js --help`。

报告按连接显示停包、断开原因、同服重连和同期 Steam 断开。长时间无操作被服务器移出（`KICKED_IDLE`）和网络超时（`TIMEDOUT`）分开显示。首次进服时还会列出日志中游戏初始化时的 Steam 登录状态。初始化后可能重新登录，该状态无法直接说明被踢的原因。游戏日志缺少年份，工具根据文件修改日期推断。

加 `--flclash` 会只读检查以下项目，没有权限时跳过相应检查。

- 当前 Windows Teredo 配置，仅表示检查时的设置，不能回推历史状态。
- 连接开始前最近一次及连接期间的 FlClash 网卡事件。
- 推算最后收包前后 2 秒内的 Windows NetworkProfile 4004 通知（`HostNameChanged=true` 且 `NetworkConnectivityLevelChanged=false`）。通知只能辅助对时，无法单独确认 Teredo 或网卡断开。未见告警无法证明实际出口或整局稳定性。

工具只在本机读取，结果显示在终端，不写报告、不上传日志。服务器用编号代替，报告不包含账号、IP、聊天或启动参数。请勿公开原始日志。

## 策略组与回退顺序

表中省略 Android 部分组名前的图标。候选为空的自动组不会生成。

两端的 Bybit 组名均无国旗前缀。更新后请重新核对该组的选择，订阅中的节点名称和旗帜保持原样。

| 业务 | Windows 默认 | Android（Concord）默认 | Android（Mihomo）默认 | 选路范围 |
| --- | --- | --- | --- | --- |
| Everything Else | Global Smart | Global Smart | Lowest Ping Auto | 普通海外流量。Global Smart 优先常规平价节点（港台日新轻微加权），下载专用与高倍率节点软降权兜底 |
| Google JP | Japan Fallback | Japan Fallback | Japan Fallback | 仅日本，含账号、支付、Play、YouTube、Gemini 和 Google Scholar |
| ChatGPT | ChatGPT Fallback | ChatGPT Fallback | ChatGPT Fallback | 地区明确且排除香港、澳门、俄罗斯，同档日本优先 |
| Bybit | Bybit Fallback | Bybit Fallback | Bybit Fallback | 韩国、台湾、马来西亚、越南、泰国、菲律宾、印尼、澳大利亚、新西兰、阿联酋、巴西、阿根廷、墨西哥、土耳其、瑞士 |
| Media (Except YouTube) | Media Smart | Media Smart | Media Fallback 或 Low-Cost Auto | Netflix、X、Telegram、Instagram、Discord、Reddit 等，倍率限制见下文 |
| Academic Web | DIRECT | DIRECT | DIRECT | 外文学术期刊默认直连；Concord 版可手选 Japan Fallback（无日本节点时省略）或 Everything Else，Mihomo 版保留 Everything Else 与前 5 个日本节点。中文期刊和校园网直连 |
| CS2 | DIRECT | 无 | 无 | CS2、完美和 5E 共用，可选 PASS 恢复原分流 |
| Firefox | 无 | DIRECT | DIRECT | 仅 Mozilla 生态域名，包括账号同步和插件商店。浏览器访问其他网站按目标网站归组 |

[Concord Smart](https://github.com/concord-net/concord/blob/main/docs/usage.md#smart-groups) 综合测速延迟和实际连接表现选择节点，在两端的 Concord 版仅用于通用组与媒体组。TCP 会按注册主域记住选择 1 小时，保留 QUIC 原生放行，并通过容差控制、按端区分探测与间歇性慢节点/失败惩罚衰减周期（Windows 300 秒、Android Concord 600 秒）、前置排序候选列表及 `policy-priority` 分层权重兼顾防抖与卡顿规避：同档内轻微偏好港、台、日、新（`1.15`），Media Smart 额外温和偏向非下载低倍率节点（`1.5` / `1.35`），下载专用节点在两组内均大幅降权兜底（`0.15` / `0.12`），Global Smart 中的高倍率节点同样大幅降权（`0.08` / `0.05`）仅作常规节点异常时的兜底。需要严格固定单一出口时，在业务组里直接选择一个节点。

### 节点筛选

- 每个节点只识别一次。名称中的同一地区可以重复出现，如 `🇯🇵 JP 东京`。未知地区和多地区名称如 `日本→香港` 只进入通用池。香港节点仍可参与通用和符合价格要求的媒体选路。Concord 版在组建策略组前会预跳过内核明确不支持的节点协议、传输（如 `kcp` / `mkcp`）、插件、加密及级联 `dialer-proxy`（保留原始 `proxies` 以便客户端仅提示被隔离的节点本身，避免刷出各策略组的连带丢弃警告；某专组地区仅含不支持节点时干净退化为 `REJECT`），并覆盖 `TAILSCALE` 与 `REJECT-*` 变体等新增内核保留名。
- 未标倍率按 1 倍处理。低于 1 倍是低倍率，2 倍及以上是高倍率。支持 `0.2x`、`x5`、`*8`、`×8` 和 `5倍` 等标记。多个数字倍率冲突时采用较高值。价格档内保留订阅顺序。名称格式变化时可在 [src/nodes.js](./src/nodes.js) 调整别名和倍率识别。
- **通用组** 仍可手选 Lowest Ping Auto 或 Global Fallback。这两组有低于 2 倍的节点时只用这一档，否则才放宽至全部有效节点。
- **Google、ChatGPT、Bybit** 只提供符合地区条件的自动组、节点和 REJECT，无合格节点时只提供 REJECT。三个专组旗下的自动选路组（含 Fallback 与日本测速组）会优先排除名称标有「下载 / Download」的下载专用节点（仅在无其他合格节点时兜底放行），组内手选列表及通用、媒体组仍保留下载节点。双端均默认使用对应的 Fallback 组按价格档顺序回退（ChatGPT Fallback 同档日本优先），Bybit 已移除 Korea Fallback，仍可手选韩国节点。
- **媒体** 只考虑地区明确的节点。Concord 版在生成配置时选取全部低于 2 倍的节点（通过权重优先非下载低倍率节点，并将下载专用节点降权置后），仅当这一档为空时才选取 2 倍及以上节点。临时掉线不会跨档。地区均不明确时默认 REJECT。Android（Mihomo）以及 Concord 版可手选的旧媒体策略优先在低于 1 倍的节点中测速，再按顺序尝试 1 倍至低于 2 倍的节点，缺少这两档时默认 REJECT。手选 Everything Else 会脱离媒体限制。

### 健康检查

使用 `https://www.gstatic.com/generate_204`，要求响应码 204，超时 3 秒，开启懒检查。测试地址可达只说明该探测成功。某一业务登不上去时，可再用客户端服务检查或手选已验证节点。

| 类型 | Windows | Android（Concord） | Android（Mihomo） |
| --- | --- | --- | --- |
| smart | 300 秒，连续失败 3 次临时摘除；Global Smart 容差 150 毫秒，Media Smart 容差 200 毫秒 | 600 秒（其余同 Windows） | 无 |
| fallback | 300 秒 | 600 秒 | 600 秒 |
| url-test | 600 秒 | 1,200 秒 | 1,200 秒 |

健康状态有更新间隔，切换不会立即发生。专组不会因为探测失败而放开地区限制。Concord 可能跳过不支持的节点，导入后请检查配置警告和各组实际成员。

## 路由与 DNS

- 先处理 Windows 的 IDM 阻断、订阅更新、内网、回环和校园网。订阅域名直连仅覆盖已列出的地址，换服务商时可在 [src/rules.js](./src/rules.js) 补充。
- Windows 的 CS2 进程规则紧接内网和校园网规则，先于业务域名和通用分流。其他进程仍以已知业务域名优先。Google Scholar 归 Google，Discord 的特定 Google 云存储上传域名归媒体；Concord 版额外将 `GEOSITE,steam@cn` 与 `bilivideo.cn` 提前归入国内直连。Gemini 与 AI Studio 覆盖 `.google.dev`、`.google` 等跨后缀域名，ChatGPT 覆盖 `chat.com` 及核心验证与功能灰度域名以防落入香港等非支持地区。Windows 下微信内打开 ChatGPT 走 ChatGPT，Codex 与 Antigravity 访问 GitHub 走 Everything Else，访问知网直连，未分类的 ChatGPT、Codex、Antigravity（含 `Antigravity.exe` 及安装目录 `resources\bin\` 下的 `language_server.exe`、`agy-desktop-rtc.exe`、`agy-desktop-helper.exe`）请求才由进程规则接管。
- 专组命中后若所选节点不支持 UDP，同条件的阻断规则会拦住该请求，TCP 仍可使用。部分语音或 QUIC 连接可能不可用。
- Telegram 与 Google 的 IP 兜底依赖支持这两个分类的 GeoIP 库，保留 `no-resolve`。[Concord 只读 MMDB](https://github.com/concord-net/concord/blob/main/docs/compatibility.md)，Windows 与 Android（Concord）应更新 `GEOIP.metadb`，单独更新 `GeoIP.dat` 无效。末尾的 `GEOIP,CN,DIRECT` 允许为未知域名触发本地解析，方便长尾国内网站直连，其余请求走通用组。

### DNS 分流

两端保留 Fake-IP（Concord 版额外豁免 4–5 级 STUN 通配与 `*.mcdn.bilivideo.cn`，Windows 另豁免 `WORKGROUP` 及 Xbox / PlayStation NAT 探测域名）。Concord 版由客户端与 TUN 的 `dns-hijack` 直接接管 DNS，脚本不设置 `dns.listen`（避免 0.9.7-pre.2 远程订阅 `inbounds: false` 沙箱剥离入站或本地配置多余占用端口）；Android（Mihomo）保留 `127.0.0.1:1053`。应用拿到 Fake-IP 时，内核可能直接把域名交给代理节点。下表适用于内核需要查询真实记录的情况。

| 查询对象 | DNS 和出口 |
| --- | --- |
| Google、Gemini、YouTube、Google Scholar | 经 `Google JP` 查询海外 DoH |
| ChatGPT、OpenAI | 经 `ChatGPT` 查询海外 DoH |
| Bybit | 经 `Bybit` 查询海外 DoH |
| Netflix、Telegram、Discord 等媒体及 Discord 的 Google 云上传域名 | 经 `Media (Except YouTube)` 查询海外 DoH |
| GitHub、`geosite:geolocation-!cn` 等已归入通用组的域名 | 经 `Everything Else` 查询海外 DoH |
| 国内和未分类域名、订阅更新、学术组、Android 的 Firefox 组、系统连通性检测 | 直连腾讯和阿里 DoH（`doh.pub`、`dns.alidns.com`） |
| 代理节点域名 | 独立直连国内 DoH，避免解析节点时依赖节点自身 |
| 国内 DoH 服务器的主机名 | 用 IP 地址直连阿里 DoH（`223.5.5.5`、`223.6.6.6`） |
| 北科大 `ustb.edu.cn`、`ustb.cn` 及子域、`geosite:private` | 仅使用系统 DNS，包括直连重解析和节点解析。北科大域名还跳过 Fake-IP 和嗅探 |

海外上游为 Cloudflare 和 Google 的 DoH（`1.1.1.1`、`8.8.8.8`）。匹配后只查询该组的两个上游，均失败时不回退到国内 DNS。脚本没有配置明文 UDP 上游。**系统 DNS 例外是否加密取决于设备和当前网络**，校内专用记录仍需系统 DNS 能解析。

DNS 策略复用 `DOMAIN`、`DOMAIN-SUFFIX` 和 `GEOSITE` 的顺序。进程、IP、关键词及 UDP 条件只影响流量，未被其他域名规则识别的目标仍用国内 DoH。手选学术组或 Firefox 的代理不会改变其 DNS。海外查询跟随对应组，Smart 可能为不同连接选择不同节点，手动将通用组切到 `DIRECT` 也会让该组直连海外 DoH。

`resolver.arpa` 和 Android 的 `use-application-dns.net` 保留域名不存在响应，无法阻止所有自定义 DoH。`dns.ipv6: false` 抑制 AAAA 回答，IPv6 实际路径仍由客户端和系统网络决定。

## 构建与测试

修改后从仓库根目录运行以下命令。使用 Node.js 内置模块，无需安装依赖。

```powershell
node build.js
node build.js --check
node --test
```

`--check` 仅检查三个产物与源码是否一致。测试使用模拟订阅，覆盖地区冲突、倍率边界、缺失地区、嵌套组、规则优先级、UDP、DNS 和平台差异。无需读取真实订阅。

Windows 还可用本机 FlClash 0.9.7-pre.2 的 Concord 内核一并检查 Windows 与 Android（Concord）配置。检查通过 `compose` 配方（模拟远程订阅 `inbounds: false, system: false` 并在内核自带 QuickJS 中运行脚本，Android 额外启用 `--android`）调用 `-t`，不会启动代理或切换当前配置，常规用例出现任何警告、隔离用例出现连带策略组警告即失败。

```powershell
node scripts/check-concord.js 'E:\FlClash\FlClashCore.exe'
```

| 源文件 | 职责 |
| --- | --- |
| [src/nodes.js](./src/nodes.js) | 解析与校验内联节点 |
| [src/groups.js](./src/groups.js) | 地区与价格筛选、手选和自动组 |
| [src/rules.js](./src/rules.js) | 按优先级生成规则和平台例外 |
| [src/network.js](./src/network.js) | DNS、Fake-IP、嗅探 |
| [src/main.js](./src/main.js) | FlClash 入口与名称冲突检查 |
| [build.js](./build.js) | 合并源码、筛选平台与内核代码块、检查脚本语法 |
| [scripts/check-concord.js](./scripts/check-concord.js) | 用本机 0.9.7-pre.2 Concord 原生 `compose`（QuickJS + `--android`）检查 Windows 与 Android（Concord）脚本 |
| [scripts/check-cs2.js](./scripts/check-cs2.js) | 只读核对完美、5E 的 CS2 对局、Steam 和可选的 FlClash 网络事件 |

提交时一并保留源码与三个生成文件。不要把真实订阅、节点凭据或客户端数据库放入仓库。
