# FlClash 双端分流覆写

Windows 和 Android 共用一份分流逻辑，各自生成能直接导入 FlClash 的独立脚本。使用时只需要本机对应的文件。

| 平台 | 导入文件 | 平台特有行为 |
| --- | --- | --- |
| Windows | [FlClash_Override_Windows.js](./FlClash_Override_Windows.js) | 业务域名优先于进程规则，保留 IDM 更新阻断、Windows Update 直连、系统 Hosts 和桌面图标 |
| Android | [FlClash_Override_Android.js](./FlClash_Override_Android.js) | Mozilla 服务独立分组，保留手机厂商连通性检测例外，延长后台测速间隔 |

## 升级与使用

1. 在 FlClash 的「工具 → 进阶配置 → 脚本」中导入或更新对应的 JS（支持本地导入，或点击右上角 `+` 通过下方 GitHub Raw URL 导入远程脚本，后续在脚本菜单中点击「同步」即可更新），并在订阅的「扩展」中选择「脚本」绑定。菜单名称可能因版本不同略有差异。
   - **Windows**：`https://raw.githubusercontent.com/tangmuguo/FLClash_config/main/FlClash_Override_Windows.js`
   - **Android**：`https://raw.githubusercontent.com/tangmuguo/FLClash_config/main/FlClash_Override_Android.js`
2. 选择**规则模式**。客户端的全局或直连模式会绕过分流。检查额外置顶规则，取消与脚本冲突的 DNS、嗅探覆写项。开启 GeoSite、GeoIP 资源自动更新。
3. 更新后检查策略组的当前选择。原 `Google JP or HK` 已改名为 `Google JP`，两个独立香港组已移除。FlClash 可以记住同名组以前的选择。要启用新回退策略，请按下表选回自动组。
4. 检查连接日志中的匹配规则和最终节点。节点地区根据名称推断，无法验证真实出口、服务可用地区或固定 IP。请核对实际出口及服务使用条件。

**订阅要求**　必须提供内联 `proxies`。混合订阅只用内联节点生成策略组，保留原有 Provider 配置。纯 `proxy-providers`、空列表、无可用节点和重复名称会明确报错。应用失败时，检查客户端当前实际运行的配置。

### 推荐客户端设置

- **Windows**　需要接管非系统代理流量时开启 TUN，栈模式可选 mixed。需要进程兜底时将「查找进程」设为 strict 或 always。TUN、MTU、IPv6 和进程查找由客户端控制。
- **Android**　开启 VPN 和 DNS 劫持，栈模式可选 mixed。进程查找可关闭。关闭「允许应用绕过 VPN」。被访问控制排除的应用不会经过任何脚本规则，包括内置浏览器打开的链接。需要执行专组限制的应用应由 VPN 接管。
- **两端**　脚本不改变系统路由。若客户端覆盖 DNS、启用额外 DNS 或系统外的加密解析，需单独核查实际解析路径。
- **游戏与下载**　两端均按通用规则处理游戏平台流量，不设专用分流或 DNS 例外。Steam 下载可能消耗代理流量，大文件下载前可在连接列表检查实际出口。使用 UU 加速器玩 CS2 时，先关闭 FlClash 并确认 TUN 已停用，再开启 UU 加速，启动 Steam 和完美或 5E 平台。

## 策略组与回退顺序

表中省略 Android 部分组名前的图标。候选为空的自动组不会生成。

| 业务 | 默认选择 | 行为 |
| --- | --- | --- |
| Everything Else | Lowest Ping Auto | 普通海外流量。自动组优先使用低于 2 倍的节点，订阅完全没有此档节点时才使用高倍率。可手选节点、Global Fallback 或 DIRECT |
| Google JP | Japan Fallback | 仅日本。含账号、支付、Play、YouTube、Gemini、Google Scholar。可手选日本节点或日本测速组 |
| ChatGPT | ChatGPT Fallback | 地区明确且排除港澳俄。低于 2 倍的日本 → 同档其他允许地区 → 高倍率日本 → 高倍率其他允许地区 |
| Bybit | Android：Bybit Fallback；Windows：Korea Fallback | Android 支持韩国、台湾、马来西亚、越南、泰国、菲律宾、印尼、澳大利亚、新西兰、阿联酋、巴西、阿根廷、墨西哥、土耳其和瑞士；Windows 仅韩国。无合格节点时只提供 REJECT |
| Media (Except YouTube) | Media Fallback 或 Low-Cost Auto | Netflix、X、Telegram、Instagram、Discord、Reddit 等。先在低于 1 倍的节点中测速，全挂后按顺序尝试 1 倍至低于 2 倍的普通节点 |
| Academic Web | DIRECT | 外文学术期刊默认直连，校外可手选 Everything Else 或日本节点。中文期刊和校园网直连 |
| Firefox（仅 Android） | DIRECT | 仅 Mozilla 生态域名，包括账号同步和插件商店。浏览器访问的其他网站按目标网站归组 |

### 节点筛选

- 每个节点只识别一次。名称中的同一地区可以重复出现，如 `🇯🇵 JP 东京`。未知地区和多地区名称如 `日本→香港` 只进入通用池。香港节点仍可参与通用和符合价格要求的媒体选路。
- 未标倍率按 1 倍处理。低于 1 倍是低倍率，2 倍及以上是高倍率。支持 `0.2x`、`x5`、`*8`、`×8` 和 `5倍` 等标记。多个数字倍率冲突时采用较高值。价格档内保留订阅顺序。名称格式变化时可在 [src/nodes.js](./src/nodes.js) 调整别名和倍率识别。
- **Google、ChatGPT、Bybit** 只提供符合地区条件的自动组、节点和 REJECT。无合格节点时阻断。默认故障回退组会在低价节点全部失效时尝试高倍率，低价恢复后切回。手动固定节点后不会自动切换。
- **媒体** 只有低倍率节点时直接使用 Low-Cost Auto，只有普通节点时按顺序回退。没有低于 2 倍且地区明确的节点时默认阻断。手动选择 Everything Else 会脱离媒体组的倍率限制。

### 健康检查

使用 `https://www.gstatic.com/generate_204`，要求响应码 204，超时 3 秒，开启懒检查。测试地址可达只说明该探测成功。某一业务登不上去时，可再用客户端服务检查或手选已验证节点。

| 类型 | Windows | Android |
| --- | --- | --- |
| fallback | 300 秒 | 600 秒 |
| url-test | 600 秒 | 1,200 秒 |

健康状态有更新间隔，切换不会立即发生。所有候选同时失效时，Mihomo 的 fallback 仍可能尝试列表第一项。专组不会因此放开地区限制。

## 路由与 DNS

- 先处理 Windows 的 IDM 阻断、订阅更新、内网、回环和校园网。订阅域名直连仅覆盖已列出的地址，换服务商时可在 [src/rules.js](./src/rules.js) 补充。
- 已知业务域名优先于进程规则。Google Scholar 归 Google，Discord 的特定 Google 云存储上传域名归媒体。Windows 下微信内打开 ChatGPT 走 ChatGPT，Codex 访问 GitHub 走 Everything Else，访问知网直连，未分类的 Codex 请求才由进程规则接管。
- 专组命中后若所选节点不支持 UDP，同条件的阻断规则会拦住该请求，TCP 仍可使用。部分语音或 QUIC 连接可能不可用。
- Telegram 与 Google 的 IP 兜底依赖支持这两个分类的 GeoIP 库，保留 `no-resolve`。不再把整个 `91.108.0.0/16` 当作 Telegram。末尾的 `GEOIP,CN,DIRECT` 允许为未知域名触发本地解析，方便长尾国内网站直连，其余请求走通用组。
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

| 源文件 | 职责 |
| --- | --- |
| [src/nodes.js](./src/nodes.js) | 解析与校验内联节点 |
| [src/groups.js](./src/groups.js) | 地区与价格筛选、手选和自动组 |
| [src/rules.js](./src/rules.js) | 按优先级生成规则和平台例外 |
| [src/network.js](./src/network.js) | DNS、Fake-IP、嗅探 |
| [src/main.js](./src/main.js) | FlClash 入口与名称冲突检查 |
| [build.js](./build.js) | 合并源码、写入平台标记、检查脚本语法 |

提交时一并保留源码与两个生成文件。不要把真实订阅、节点凭据或客户端数据库放入仓库。
