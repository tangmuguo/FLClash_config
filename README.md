# FlClash 双端分流覆写

Windows 和 Android 共用一份分流逻辑，各自生成能直接导入 FlClash 的独立脚本。使用时只需要本机对应的文件。

| 平台 | 导入文件 | 平台特有行为 |
| --- | --- | --- |
| Windows | [FlClash_Override_Windows.js](./FlClash_Override_Windows.js) | 面向 [FlClash 0.9.6](https://github.com/concord-net/FlClash/releases/tag/v0.9.6) 的 Concord 内核，通用与媒体组默认用 Smart 选路，三个专组默认用 Fallback 顺序回退，业务域名优先于进程规则 |
| Android | [FlClash_Override_Android.js](./FlClash_Override_Android.js) | Mozilla 服务独立分组，保留手机厂商连通性检测例外，延长后台测速间隔 |

## 升级与使用

1. 在 FlClash 的「工具 → 进阶配置 → 脚本」中导入或更新对应的 JS（支持本地导入，或点击右上角 `+` 通过下方 GitHub Raw URL 导入远程脚本，后续在脚本菜单中点击「同步」即可更新），并在订阅的「扩展」中选择「脚本」绑定。菜单名称可能因版本不同略有差异。
   - **Windows**：`https://raw.githubusercontent.com/tangmuguo/FLClash_config/main/FlClash_Override_Windows.js`
   - **Android**：`https://raw.githubusercontent.com/tangmuguo/FLClash_config/main/FlClash_Override_Android.js`
2. 选择**规则模式**。客户端的全局或直连模式会绕过分流。检查额外置顶规则，取消与脚本冲突的 DNS、嗅探覆写项。开启 GeoSite、GeoIP 资源自动更新。
3. **Windows 先升级到 0.9.6 再同步原地址**。不保证兼容旧版 Mihomo。FlClash 可能记住同名组的旧选择，按下表核对各组默认项（尤其是保留 Smart 的通用与媒体组，以及使用 Fallback 的三个专组）。要让 Smart 自动选路，请清除 Smart 组内手动固定的节点。
4. 检查连接日志中的匹配规则和最终节点。节点地区根据名称推断，无法验证真实出口、服务可用地区或固定 IP。请核对实际出口及服务使用条件。

**订阅要求**　必须提供内联 `proxies`。混合订阅只用内联节点生成策略组，保留原有 Provider 配置。纯 `proxy-providers`、空列表、无可用节点和重复名称会明确报错。应用失败时，检查客户端当前实际运行的配置。

### 推荐客户端设置

- **Windows**　需要接管非系统代理流量时开启 TUN。Concord 使用内置网络栈，忽略 `tun.stack`。需要进程兜底时将「查找进程」设为 strict 或 always。TUN、MTU、IPv6 和进程查找由客户端控制。
- **Android**　开启 VPN 和 DNS 劫持，栈模式可选 mixed。进程查找可关闭。关闭「允许应用绕过 VPN」。被访问控制排除的应用不会经过任何脚本规则，包括内置浏览器打开的链接。需要执行专组限制的应用应由 VPN 接管。
- **两端**　脚本不改变系统路由。若客户端覆盖 DNS、启用额外 DNS 或系统外的加密解析，需单独核查实际解析路径。
- **游戏与下载**　两端均按通用规则处理游戏平台流量，不设专用分流或 DNS 例外。Steam 下载可能消耗代理流量，大文件下载前可在连接列表检查实际出口。使用 UU 加速器玩 CS2 时，先关闭 FlClash 并确认 TUN 已停用，再开启 UU 加速，启动 Steam 和完美或 5E 平台。

## 策略组与回退顺序

表中省略 Android 部分组名前的图标。候选为空的自动组不会生成。

两端的 Bybit 组名均无国旗前缀。更新后请重新核对该组的选择，订阅中的节点名称和旗帜保持原样。

| 业务 | Windows 默认 | Android 默认 | 选路范围 |
| --- | --- | --- | --- |
| Everything Else | Global Smart | Lowest Ping Auto | 普通海外流量。Global Smart 优先常规平价节点（港台日新轻微加权），下载专用与高倍率节点软降权兜底 |
| Google JP | Japan Fallback | Japan Fallback | 仅日本，含账号、支付、Play、YouTube、Gemini 和 Google Scholar |
| ChatGPT | ChatGPT Fallback | ChatGPT Fallback | 地区明确且排除香港、澳门、俄罗斯，同档日本优先 |
| Bybit | Bybit Fallback | Bybit Fallback | 韩国、台湾、马来西亚、越南、泰国、菲律宾、印尼、澳大利亚、新西兰、阿联酋、巴西、阿根廷、墨西哥、土耳其、瑞士 |
| Media (Except YouTube) | Media Smart | Media Fallback 或 Low-Cost Auto | Netflix、X、Telegram、Instagram、Discord、Reddit 等，倍率限制见下文 |
| Academic Web | DIRECT | DIRECT | 外文学术期刊可手选 Everything Else 或日本节点。中文期刊和校园网直连 |
| Firefox | 无 | DIRECT | 仅 Mozilla 生态域名，包括账号同步和插件商店。浏览器访问其他网站按目标网站归组 |

[Concord Smart](https://github.com/concord-net/concord/blob/main/docs/usage.md#smart-groups) 综合测速延迟和实际连接表现选择节点，在 Windows 仅用于通用组与媒体组。TCP 会按注册主域记住选择 1 小时，保留 QUIC 原生放行，并通过增大容差、延长探测/惩罚衰减周期（600 秒）、前置排序候选列表及 `policy-priority` 分层权重减少频繁切节点：同档内轻微偏好港、台、日、新（`1.15`），Media Smart 额外温和偏向非下载低倍率节点（`1.5` / `1.35`），下载专用节点在两组内均大幅降权兜底（`0.15` / `0.12`），Global Smart 中的高倍率节点同样大幅降权（`0.08` / `0.05`）仅作常规节点异常时的兜底。需要严格固定单一出口时，在业务组里直接选择一个节点。

### 节点筛选

- 每个节点只识别一次。名称中的同一地区可以重复出现，如 `🇯🇵 JP 东京`。未知地区和多地区名称如 `日本→香港` 只进入通用池。香港节点仍可参与通用和符合价格要求的媒体选路。
- 未标倍率按 1 倍处理。低于 1 倍是低倍率，2 倍及以上是高倍率。支持 `0.2x`、`x5`、`*8`、`×8` 和 `5倍` 等标记。多个数字倍率冲突时采用较高值。价格档内保留订阅顺序。名称格式变化时可在 [src/nodes.js](./src/nodes.js) 调整别名和倍率识别。
- **通用组** 仍可手选 Lowest Ping Auto 或 Global Fallback。这两组有低于 2 倍的节点时只用这一档，否则才放宽至全部有效节点。
- **Google、ChatGPT、Bybit** 只提供符合地区条件的自动组、节点和 REJECT，无合格节点时只提供 REJECT。三个专组旗下的自动选路组（含 Fallback 与日本测速组）会优先排除名称标有「下载 / Download」的下载专用节点（仅在无其他合格节点时兜底放行），组内手选列表及通用、媒体组仍保留下载节点。双端均默认使用对应的 Fallback 组按价格档顺序回退（ChatGPT Fallback 同档日本优先），Bybit 已移除 Korea Fallback，仍可手选韩国节点。
- **媒体** 只考虑地区明确的节点。Windows 在生成配置时选取全部低于 2 倍的节点（通过权重优先非下载低倍率节点，并将下载专用节点降权置后），仅当这一档为空时才选取 2 倍及以上节点。临时掉线不会跨档。地区均不明确时默认 REJECT。Android 以及 Windows 可手选的旧媒体策略优先在低于 1 倍的节点中测速，再按顺序尝试 1 倍至低于 2 倍的节点，缺少这两档时默认 REJECT。手选 Everything Else 会脱离媒体限制。

### 健康检查

使用 `https://www.gstatic.com/generate_204`，要求响应码 204，超时 3 秒，开启懒检查。测试地址可达只说明该探测成功。某一业务登不上去时，可再用客户端服务检查或手选已验证节点。

| 类型 | Windows | Android |
| --- | --- | --- |
| smart | 600 秒，连续失败 3 次临时摘除；Global Smart 容差 150 毫秒，Media Smart 容差 200 毫秒 | 无 |
| fallback | 300 秒 | 600 秒 |
| url-test | 600 秒 | 1,200 秒 |

健康状态有更新间隔，切换不会立即发生。专组不会因为探测失败而放开地区限制。Concord 可能跳过不支持的节点，导入后请检查配置警告和各组实际成员。

## 路由与 DNS

- 先处理 Windows 的 IDM 阻断、订阅更新、内网、回环和校园网。订阅域名直连仅覆盖已列出的地址，换服务商时可在 [src/rules.js](./src/rules.js) 补充。
- 已知业务域名优先于进程规则。Google Scholar 归 Google，Discord 的特定 Google 云存储上传域名归媒体。Gemini 与 AI Studio 覆盖 `.google.dev`、`.google` 等跨后缀域名，ChatGPT 覆盖 `chat.com` 及核心验证与功能灰度域名以防落入香港等非支持地区。Windows 下微信内打开 ChatGPT 走 ChatGPT，Codex 与 Antigravity 访问 GitHub 走 Everything Else，访问知网直连，未分类的 ChatGPT、Codex、Antigravity 请求才由进程规则接管。
- 专组命中后若所选节点不支持 UDP，同条件的阻断规则会拦住该请求，TCP 仍可使用。部分语音或 QUIC 连接可能不可用。
- Telegram 与 Google 的 IP 兜底依赖支持这两个分类的 GeoIP 库，保留 `no-resolve`。[Concord 只读 MMDB](https://github.com/concord-net/concord/blob/main/docs/compatibility.md)，Windows 应更新 `GEOIP.metadb`，单独更新 `GeoIP.dat` 无效。末尾的 `GEOIP,CN,DIRECT` 允许为未知域名触发本地解析，方便长尾国内网站直连，其余请求走通用组。
- DNS 使用 Fake-IP，监听 `127.0.0.1:1053`。北科大 `ustb.edu.cn`、`ustb.cn` 及其子域跳过 Fake-IP 和嗅探，仅使用系统 DNS，直连重解析和节点域名解析也遵守该例外。校内专用记录需要当前系统 DNS 能解析。
- 保留 `resolver.arpa` 和 Android 的 Mozilla 金丝雀域名响应策略。它们无法阻止所有自定义 DoH。`dns.ipv6: false` 抑制 AAAA 回答，IPv6 实际路径仍由客户端和系统网络决定。

## 构建与测试

修改后从仓库根目录运行以下命令。使用 Node.js 内置模块，无需安装依赖。

```powershell
node build.js
node build.js --check
node --test
```

`--check` 仅检查两个产物与源码是否一致。测试使用模拟订阅，覆盖地区冲突、倍率边界、缺失地区、嵌套组、规则优先级、UDP、DNS 和平台差异。无需读取真实订阅。

Windows 还可用本机 FlClash 0.9.6 的内核检查模拟配置。将路径换成实际安装位置。检查使用 `-t`，不会启动代理或切换当前配置，出现警告即失败。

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
| [build.js](./build.js) | 合并源码、筛选 `@windows` 和 `@android` 平台代码块、检查脚本语法 |
| [scripts/check-concord.js](./scripts/check-concord.js) | 用本机 Concord 检查 Windows 脚本生成的模拟配置 |

提交时一并保留源码与两个生成文件。不要把真实订阅、节点凭据或客户端数据库放入仓库。
