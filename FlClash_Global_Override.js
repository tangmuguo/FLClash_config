// FlClash 全局智能分流覆写脚本
// 覆盖：Google日区(全系)、Firefox日区(Mozilla全系)、AI专区(非Google系去港俄)、Bybit(韩国)、Media (Except YouTube)(低倍率流媒体与社交)、Academic Web、Tailscale共存、DNS防污染与Sniffer

function uniq(arr) {
  var seen = {};
  var out = [];
  for (var i = 0; i < arr.length; i++) {
    var item = arr[i];
    if (item && !seen[item]) {
      seen[item] = true;
      out.push(item);
    }
  }
  return out;
}

function main(config) {
  if (!config || !Array.isArray(config.proxies) || config.proxies.length === 0) {
    return config;
  }

  var infoRegex = /(剩余|流量|到期|重置|套餐|官网|网址|订阅|群|失联|不限时|已用|总共|expire|traffic)/i;
  var highMultRegex = /(高倍率|\*\s*(?:[2-9]|\d{2,})(?:\.\d+)?|(?:^|[^0-9.])(?:[2-9]|\d{2,})(?:\.\d+)?\s*(?:倍|x\b))/i;
  var lowMultRegex = /(低倍率|(?:\*\s*|(?:^|[^0-9]))0\.\d+\s*(?:倍|x)?)/i;

  var hkRegex = /(香港|澳门|澳門|港|(?:^|[^a-z])(?:hk|mo)(?:$|[^a-z])|hong\s*kong|macau|🇭🇰|🇲🇴)/i;
  var jpRegex = /(日本|东京|東京|大阪|埼玉|(?:^|[^a-z])jp(?:$|[^a-z])|japan|tokyo|osaka|🇯🇵)/i;
  var krRegex = /(韩国|韓國|首尔|首爾|(?:^|[^a-z])kr(?:$|[^a-z])|korea|seoul|🇰🇷)/i;
  var ruRegex = /(俄罗斯|俄羅斯|莫斯科|(?:^|[^a-z])ru(?:$|[^a-z])|russia|moscow|🇷🇺)/i;

  var allNames = config.proxies.map(function (p) { return p.name; }).filter(Boolean);
  var validNodes = allNames.filter(function (n) { return !infoRegex.test(n); });
  if (validNodes.length === 0) {
    return config;
  }

  var safeNodes = validNodes.filter(function (n) { return !highMultRegex.test(n); });
  if (safeNodes.length === 0) {
    safeNodes = validNodes.slice();
  }

  var aiSafeNodes = safeNodes.filter(function (n) { return !hkRegex.test(n) && !ruRegex.test(n); });
  if (aiSafeNodes.length === 0) {
    aiSafeNodes = safeNodes.slice();
  }

  var jpSafeNodes = safeNodes.filter(function (n) { return jpRegex.test(n); });
  var krSafeNodes = safeNodes.filter(function (n) { return krRegex.test(n); });
  var lowMultNodes = safeNodes.filter(function (n) { return lowMultRegex.test(n); });

  var groups = [];

  var mainProxies = ["Lowest Ping Auto", "Global Fallback"];
  if (jpSafeNodes.length > 0) {
    mainProxies.push("🇯🇵⚡ Lowest Ping Auto JP", "Japan Fallback");
  }
  mainProxies = mainProxies.concat(validNodes).concat(["DIRECT"]);

  groups.push({
    name: "Everything Else",
    type: "select",
    proxies: uniq(mainProxies)
  });

  var aiProxies = [];
  if (jpSafeNodes.length > 0) {
    aiProxies.push("🇯🇵⚡ Lowest Ping Auto JP", "Japan Fallback");
    aiProxies = aiProxies.concat(jpSafeNodes);
  }
  aiProxies = aiProxies.concat(aiSafeNodes.filter(function (n) { return jpSafeNodes.indexOf(n) === -1; }));
  aiProxies.push("Everything Else");

  groups.push({
    name: "🇯🇵 AI (Except Google)",
    type: "select",
    proxies: uniq(aiProxies)
  });

  var googleJpProxies = jpSafeNodes.length > 0
    ? ["🇯🇵⚡ Lowest Ping Auto JP", "Japan Fallback"].concat(jpSafeNodes).concat(["Everything Else"])
    : ["Everything Else"];

  groups.push({
    name: "🇯🇵 Google JP",
    type: "select",
    proxies: uniq(googleJpProxies)
  });

  var mediaProxies = lowMultNodes.length > 0
    ? ["Low-Cost Auto"].concat(lowMultNodes).concat(["Everything Else", "Lowest Ping Auto"]).concat(safeNodes.filter(function (n) { return lowMultNodes.indexOf(n) === -1; }))
    : ["Everything Else", "Lowest Ping Auto"].concat(safeNodes);

  groups.push({
    name: "Media (Except YouTube)",
    type: "select",
    proxies: uniq(mediaProxies)
  });

  var firefoxJpProxies = jpSafeNodes.length > 0
    ? ["🇯🇵⚡ Lowest Ping Auto JP", "Japan Fallback"].concat(jpSafeNodes).concat(["Everything Else"])
    : ["Everything Else"];

  groups.push({
    name: "🇯🇵 Firefox JP",
    type: "select",
    proxies: uniq(firefoxJpProxies)
  });

  var bybitProxies = krSafeNodes.length > 0
    ? krSafeNodes.concat(["REJECT", "Everything Else"])
    : ["REJECT", "Everything Else"];

  groups.push({
    name: "🇰🇷 Bybit",
    type: "select",
    proxies: uniq(bybitProxies)
  });

  var scholarProxies = ["DIRECT", "Everything Else"].concat(jpSafeNodes.slice(0, 5));
  groups.push({
    name: "Academic Web",
    type: "select",
    proxies: uniq(scholarProxies)
  });

  groups.push({
    name: "Global Fallback",
    type: "fallback",
    url: "https://www.gstatic.com/generate_204",
    interval: 300,
    lazy: true,
    proxies: uniq(safeNodes)
  });

  if (jpSafeNodes.length > 0) {
    groups.push({
      name: "Japan Fallback",
      type: "fallback",
      url: "https://www.gstatic.com/generate_204",
      interval: 300,
      lazy: true,
      proxies: uniq(jpSafeNodes)
    });
  }

  groups.push({
    name: "Lowest Ping Auto",
    type: "url-test",
    url: "https://www.gstatic.com/generate_204",
    interval: 600,
    tolerance: 50,
    lazy: true,
    proxies: uniq(safeNodes)
  });

  if (jpSafeNodes.length > 0) {
    groups.push({
      name: "🇯🇵⚡ Lowest Ping Auto JP",
      type: "url-test",
      url: "https://www.gstatic.com/generate_204",
      interval: 600,
      tolerance: 100,
      lazy: true,
      proxies: uniq(jpSafeNodes)
    });
  }

  if (lowMultNodes.length > 0) {
    groups.push({
      name: "Low-Cost Auto",
      type: "url-test",
      url: "https://www.gstatic.com/generate_204",
      interval: 600,
      tolerance: 80,
      lazy: true,
      proxies: uniq(lowMultNodes)
    });
  }

  config["proxy-groups"] = groups;

  // DNS 防泄漏与防污染重构（Fake-IP + #DIRECT 防死锁，不依赖代理节点存活）
  config.dns = {
    enable: true,
    listen: "0.0.0.0:1053",
    "prefer-h3": false,
    ipv6: false,
    "use-hosts": false,
    "use-system-hosts": true,
    "respect-rules": false,
    "enhanced-mode": "fake-ip",
    "fake-ip-range": "198.18.0.1/16",
    "fake-ip-filter": [
      "*.lan",
      "*.local",
      "*.localhost",
      "*.test",
      "*.invalid",
      "*.localdomain",
      "localhost.ptlogin2.qq.com",
      "localhost.sec.qq.com",
      "+.msftconnecttest.com",
      "+.msftncsi.com",
      "+.ts.net",
      "+.tailscale.com",
      "+.tailscale.io",
      "+.stun.*.*",
      "+.stun.*.*.*",
      "stun.*.*",
      "+.ustb.edu.cn",
      "+.ustb.cn",
      "time.*.com",
      "time.*.gov",
      "ntp.*.com",
      "+.pool.ntp.org",
      "+.music.163.com",
      "+.126.net",
      "+.srv.nintendo.net",
      "+.use-application-dns.net"
    ],
    "default-nameserver": [
      "223.5.5.5",
      "119.29.29.29",
      "tls://223.5.5.5",
      "tls://119.29.29.29"
    ],
    "proxy-server-nameserver": [
      "223.5.5.5#DIRECT",
      "119.29.29.29#DIRECT",
      "https://doh.pub/dns-query#DIRECT",
      "https://dns.alidns.com/dns-query#DIRECT",
      "system"
    ],
    "direct-nameserver": [
      "https://doh.pub/dns-query#DIRECT",
      "https://dns.alidns.com/dns-query#DIRECT",
      "system"
    ],
    nameserver: [
      "https://doh.pub/dns-query#DIRECT",
      "https://dns.alidns.com/dns-query#DIRECT",
      "223.5.5.5#DIRECT"
    ],
    "nameserver-policy": {
      "+.use-application-dns.net": "rcode://name_error",
      "+.ts.net": "100.100.100.100",
      "+.ustb.edu.cn": ["system", "https://doh.pub/dns-query#DIRECT"],
      "+.ustb.cn": ["system", "https://doh.pub/dns-query#DIRECT"],
      "geosite:private": "system",
      "geosite:cn": [
        "https://doh.pub/dns-query#DIRECT",
        "https://dns.alidns.com/dns-query#DIRECT",
        "system"
      ],
      "geosite:steam@cn": [
        "https://doh.pub/dns-query#DIRECT",
        "https://dns.alidns.com/dns-query#DIRECT",
        "system"
      ],
      "geosite:microsoft@cn": [
        "https://doh.pub/dns-query#DIRECT",
        "https://dns.alidns.com/dns-query#DIRECT",
        "system"
      ],
      "geosite:apple-cn": [
        "https://doh.pub/dns-query#DIRECT",
        "https://dns.alidns.com/dns-query#DIRECT",
        "system"
      ]
    }
  };

  // 域名嗅探（仅嗅探标准 80/443，避开 Hysteria2 的 8443 等非标端口）
  config.sniffer = {
    enable: true,
    "force-dns-mapping": true,
    "parse-pure-ip": true,
    "override-destination": false,
    sniff: {
      HTTP: {
        ports: [80, "8080-8880"],
        "override-destination": true
      },
      TLS: {
        ports: [443]
      }
    },
    "skip-domain": [
      "Mijia Cloud",
      "+.push.apple.com",
      "+.ts.net",
      "+.tailscale.com",
      "+.ustb.edu.cn"
    ]
  };

  // TUN 路由排除（兼容 Tailscale CGNAT 与本地网段）
  config.tun = config.tun || {};
  var baseExcludes = Array.isArray(config.tun["route-exclude-address"]) ? config.tun["route-exclude-address"] : [];
  config.tun["route-exclude-address"] = uniq(baseExcludes.concat([
    "0.0.0.0/8",
    "10.0.0.0/8",
    "100.64.0.0/10",
    "127.0.0.0/8",
    "169.254.0.0/16",
    "172.16.0.0/12",
    "192.168.0.0/16",
    "224.0.0.0/4",
    "255.255.255.255/32",
    "fc00::/7",
    "fd7a:115c:a1e0::/48",
    "fe80::/10",
    "ff00::/8"
  ]));
  var baseExIf = Array.isArray(config.tun["exclude-interface"]) ? config.tun["exclude-interface"] : [];
  config.tun["exclude-interface"] = uniq(baseExIf.concat(["Tailscale"]));

  // 全局有序分流规则（无广告拦截，本地回环置顶防进程误伤，Google 与 Mozilla/Firefox 全系锁定日区）
  config.rules = [
    // 0. 阻止 IDM 自动更新与联网检查
    "DOMAIN-SUFFIX,internetdownloadmanager.com,REJECT",
    "DOMAIN-SUFFIX,tonec.com,REJECT",

    // 1. 局域网 / 回环 / Tailscale / 机场订阅更新域名直连（防节点挂掉后无法拉新订阅）
    "DOMAIN-SUFFIX,750bet.shop,DIRECT",
    "DOMAIN-SUFFIX,pqjc.site,DIRECT",
    "DOMAIN-SUFFIX,0b96e976-9ec3-44c0-aa2b-30bf8b0792ea.com,DIRECT",
    "GEOSITE,private,DIRECT",
    "DOMAIN-SUFFIX,ts.net,DIRECT",
    "GEOSITE,tailscale,DIRECT",
    "IP-CIDR,127.0.0.0/8,DIRECT,no-resolve",
    "IP-CIDR,10.0.0.0/8,DIRECT,no-resolve",
    "IP-CIDR,172.16.0.0/12,DIRECT,no-resolve",
    "IP-CIDR,192.168.0.0/16,DIRECT,no-resolve",
    "IP-CIDR,100.64.0.0/10,DIRECT,no-resolve",
    "IP-CIDR,169.254.0.0/16,DIRECT,no-resolve",
    "IP-CIDR,224.0.0.0/4,DIRECT,no-resolve",
    "IP-CIDR6,::1/128,DIRECT,no-resolve",
    "IP-CIDR6,fc00::/7,DIRECT,no-resolve",
    "IP-CIDR6,fe80::/10,DIRECT,no-resolve",

    // 2. 北科大校内网与教育网直连
    "DOMAIN-SUFFIX,ustb.edu.cn,DIRECT",
    "DOMAIN-SUFFIX,ustb.cn,DIRECT",
    "DOMAIN-SUFFIX,edu.cn,DIRECT",
    "IP-CIDR,202.204.48.0/20,DIRECT,no-resolve",
    "IP-CIDR6,2001:da8::/32,DIRECT,no-resolve",

    // 3. 桌面进程分流（回环规则之后）
    "PROCESS-NAME,Typeless.exe,DIRECT",
    "PROCESS-NAME,tailscaled.exe,DIRECT",
    "PROCESS-NAME,tailscale.exe,DIRECT",
    "PROCESS-NAME,tailscale-ipn.exe,DIRECT",
    "PROCESS-NAME,Weixin.exe,DIRECT",
    "PROCESS-NAME,WeChat.exe,DIRECT",
    "PROCESS-NAME,WeChatAppEx.exe,DIRECT",
    "PROCESS-NAME,WXWork.exe,DIRECT",
    "PROCESS-NAME,QQ.exe,DIRECT",
    "PROCESS-NAME,GameViewer.exe,DIRECT",
    "PROCESS-NAME,GameViewerServer.exe,DIRECT",
    "PROCESS-NAME,GameViewerService.exe,DIRECT",
    "PROCESS-NAME,ToDesk.exe,DIRECT",
    "PROCESS-NAME,ToDesk_Service.exe,DIRECT",
    "PROCESS-NAME,localsend_app.exe,DIRECT",
    "PROCESS-NAME,OCS Desktop.exe,DIRECT",
    "PROCESS-NAME,Questionlib.exe,DIRECT",
    "PROCESS-NAME,BaiduNetdisk.exe,DIRECT",
    "PROCESS-NAME,aDrive.exe,DIRECT",
    "PROCESS-NAME,quark.exe,DIRECT",
    "PROCESS-NAME,wps.exe,DIRECT",
    "PROCESS-NAME,wpscloudsvr.exe,DIRECT",
    "PROCESS-NAME,wemeetapp.exe,DIRECT",
    "PROCESS-NAME,HuyaClient.exe,DIRECT",
    "PROCESS-NAME,HuyaSvc.exe,DIRECT",
    "PROCESS-NAME,aTrustAgent.exe,DIRECT",
    "PROCESS-NAME,aTrustXtunnel.exe,DIRECT",
    "PROCESS-NAME,uu.exe,DIRECT",
    "PROCESS-NAME,uu_launcher.exe,DIRECT",

    // 4. 国产大模型直连
    "GEOSITE,deepseek,DIRECT",
    "DOMAIN-SUFFIX,deepseek.com,DIRECT",
    "DOMAIN-SUFFIX,qianwenai.com,DIRECT",
    "DOMAIN-SUFFIX,moonshot.cn,DIRECT",
    "DOMAIN-SUFFIX,doubao.com,DIRECT",

    // 5. 金融定向与 Google 全系统一日区（防日区谷歌账号飘移与支付风控）
    "DOMAIN,payments.google.com,🇯🇵 Google JP",
    "DOMAIN,wallet.google.com,🇯🇵 Google JP",
    "DOMAIN,pay.google.com,🇯🇵 Google JP",
    "DOMAIN-SUFFIX,payments.googleapis.com,🇯🇵 Google JP",
    "DOMAIN,tokenized.play.google.com,🇯🇵 Google JP",
    "DOMAIN-SUFFIX,antigravity.google,🇯🇵 Google JP",
    "DOMAIN-SUFFIX,antigravity-unleash.goog,🇯🇵 Google JP",
    "DOMAIN-KEYWORD,cloudcode-pa,🇯🇵 Google JP",
    "DOMAIN,aistudio.google.com,🇯🇵 Google JP",
    "DOMAIN,makersuite.google.com,🇯🇵 Google JP",
    "DOMAIN,generativelanguage.googleapis.com,🇯🇵 Google JP",
    "DOMAIN,proactivebackend-pa.googleapis.com,🇯🇵 Google JP",
    "DOMAIN,gemini.google.com,🇯🇵 Google JP",
    "DOMAIN,notebooklm.google.com,🇯🇵 Google JP",
    "DOMAIN-SUFFIX,notebooklm.google,🇯🇵 Google JP",
    "DOMAIN,jules.google.com,🇯🇵 Google JP",
    "DOMAIN-SUFFIX,labs.google,🇯🇵 Google JP",
    "GEOSITE,google-gemini,🇯🇵 Google JP",
    "DOMAIN,scholar.google.com,🇯🇵 Google JP",
    "DOMAIN,scholar.google.com.hk,🇯🇵 Google JP",
    "DOMAIN-SUFFIX,scholar.googleusercontent.com,🇯🇵 Google JP",
    "GEOSITE,youtube,🇯🇵 Google JP",
    "DOMAIN-SUFFIX,googlevideo.com,🇯🇵 Google JP",
    "DOMAIN-SUFFIX,youtube.com,🇯🇵 Google JP",
    "DOMAIN-SUFFIX,ytimg.com,🇯🇵 Google JP",
    "DOMAIN-SUFFIX,youtu.be,🇯🇵 Google JP",
    "DOMAIN-SUFFIX,google.co.jp,🇯🇵 Google JP",
    "DOMAIN-SUFFIX,google.com,🇯🇵 Google JP",
    "DOMAIN-SUFFIX,googleapis.com,🇯🇵 Google JP",
    "DOMAIN-SUFFIX,gstatic.com,🇯🇵 Google JP",
    "DOMAIN-SUFFIX,googleusercontent.com,🇯🇵 Google JP",
    "DOMAIN-SUFFIX,ggpht.com,🇯🇵 Google JP",
    "DOMAIN-SUFFIX,1e100.net,🇯🇵 Google JP",
    "DOMAIN-SUFFIX,gmail.com,🇯🇵 Google JP",
    "DOMAIN-SUFFIX,googlemail.com,🇯🇵 Google JP",
    "DOMAIN-SUFFIX,googleapis.cn,🇯🇵 Google JP",
    "DOMAIN-SUFFIX,gstatic.cn,🇯🇵 Google JP",
    "DOMAIN-SUFFIX,recaptcha.net,🇯🇵 Google JP",
    "DOMAIN-SUFFIX,gvt1.com,🇯🇵 Google JP",
    "DOMAIN-SUFFIX,gvt2.com,🇯🇵 Google JP",
    "DOMAIN-SUFFIX,gvt3.com,🇯🇵 Google JP",
    "DOMAIN-SUFFIX,g.co,🇯🇵 Google JP",
    "DOMAIN-SUFFIX,goo.gl,🇯🇵 Google JP",
    "DOMAIN-SUFFIX,xn--ngstr-lra8j.com,🇯🇵 Google JP",
    "GEOSITE,google,🇯🇵 Google JP",
    "GEOSITE,bybit,🇰🇷 Bybit",
    "DOMAIN-SUFFIX,bybit.com,🇰🇷 Bybit",
    "DOMAIN-SUFFIX,bytick.com,🇰🇷 Bybit",
    "DOMAIN-SUFFIX,bycsi.com,🇰🇷 Bybit",

    // 6. Mozilla / Firefox 官方生态全系统一日区（账号同步、Relay、插件商店、自动更新与底层云后端）
    "DOMAIN-SUFFIX,firefox.com,🇯🇵 Firefox JP",
    "DOMAIN-SUFFIX,mozilla.org,🇯🇵 Firefox JP",
    "DOMAIN-SUFFIX,mozilla.com,🇯🇵 Firefox JP",
    "DOMAIN-SUFFIX,mozilla.net,🇯🇵 Firefox JP",
    "DOMAIN-SUFFIX,firefoxusercontent.com,🇯🇵 Firefox JP",
    "DOMAIN-SUFFIX,mozgcp.net,🇯🇵 Firefox JP",
    "DOMAIN-SUFFIX,mozaws.net,🇯🇵 Firefox JP",
    "DOMAIN-SUFFIX,mozit.cloud,🇯🇵 Firefox JP",
    "DOMAIN-SUFFIX,mozmail.com,🇯🇵 Firefox JP",
    "DOMAIN-SUFFIX,mozilla.ai,🇯🇵 Firefox JP",
    "DOMAIN-SUFFIX,getpocket.com,🇯🇵 Firefox JP",
    "GEOSITE,mozilla,🇯🇵 Firefox JP",

    // 7. AI 专区组（非 Google 系 AI，自动排除港俄节点；置于 Google 规则之后以保 Google 登录走日区）
    "PROCESS-NAME,ChatGPT.exe,🇯🇵 AI (Except Google)",
    "PROCESS-NAME,codex.exe,🇯🇵 AI (Except Google)",
    "PROCESS-NAME,codex-code-mode-host.exe,🇯🇵 AI (Except Google)",
    "GEOSITE,openai,🇯🇵 AI (Except Google)",
    "GEOSITE,anthropic,🇯🇵 AI (Except Google)",
    "GEOSITE,perplexity,🇯🇵 AI (Except Google)",
    "DOMAIN-SUFFIX,chatgpt.com,🇯🇵 AI (Except Google)",
    "DOMAIN-SUFFIX,openai.com,🇯🇵 AI (Except Google)",
    "DOMAIN-SUFFIX,oaistatic.com,🇯🇵 AI (Except Google)",
    "DOMAIN-SUFFIX,oaiusercontent.com,🇯🇵 AI (Except Google)",
    "DOMAIN-SUFFIX,claude.ai,🇯🇵 AI (Except Google)",
    "DOMAIN-SUFFIX,anthropic.com,🇯🇵 AI (Except Google)",
    "DOMAIN-SUFFIX,openrouter.ai,🇯🇵 AI (Except Google)",
    "DOMAIN-SUFFIX,huggingface.co,🇯🇵 AI (Except Google)",
    "DOMAIN-SUFFIX,hf.co,🇯🇵 AI (Except Google)",
    "DOMAIN-SUFFIX,cursor.com,🇯🇵 AI (Except Google)",
    "DOMAIN-SUFFIX,cursor.sh,🇯🇵 AI (Except Google)",
    "DOMAIN,copilot.microsoft.com,🇯🇵 AI (Except Google)",
    "DOMAIN-SUFFIX,githubcopilot.com,🇯🇵 AI (Except Google)",
    "DOMAIN-SUFFIX,x.ai,🇯🇵 AI (Except Google)",
    "DOMAIN-SUFFIX,grok.com,🇯🇵 AI (Except Google)",

    // 8. 学术与文献（Z-Lib 必走代理，中文直连，外文期刊走 Academic Web 默认直连）
    "DOMAIN-SUFFIX,z-library.sk,Everything Else",
    "DOMAIN-SUFFIX,1lib.sk,Everything Else",
    "DOMAIN-SUFFIX,singlelogin.re,Everything Else",
    "DOMAIN-KEYWORD,z-lib,Everything Else",
    "DOMAIN-KEYWORD,sci-hub,Everything Else",
    "PROCESS-NAME,Z-Library.exe,Everything Else",
    "GEOSITE,category-scholar-cn,DIRECT",
    "DOMAIN-SUFFIX,cnki.net,DIRECT",
    "DOMAIN-SUFFIX,wanfangdata.com.cn,DIRECT",
    "DOMAIN-SUFFIX,cqvip.com,DIRECT",
    "DOMAIN-SUFFIX,nature.com,Academic Web",
    "DOMAIN-SUFFIX,springernature.com,Academic Web",
    "DOMAIN-SUFFIX,springer.com,Academic Web",
    "DOMAIN-SUFFIX,rsc.org,Academic Web",
    "DOMAIN-SUFFIX,sciencedirect.com,Academic Web",
    "DOMAIN-SUFFIX,elsevier.com,Academic Web",
    "DOMAIN-SUFFIX,els-cdn.com,Academic Web",
    "DOMAIN-SUFFIX,wiley.com,Academic Web",
    "DOMAIN-SUFFIX,acs.org,Academic Web",
    "DOMAIN-SUFFIX,ieee.org,Academic Web",
    "DOMAIN-SUFFIX,science.org,Academic Web",
    "DOMAIN-SUFFIX,cell.com,Academic Web",
    "DOMAIN-SUFFIX,tandfonline.com,Academic Web",
    "DOMAIN-SUFFIX,mdpi.com,Academic Web",
    "DOMAIN-SUFFIX,iop.org,Academic Web",
    "DOMAIN-SUFFIX,aip.org,Academic Web",
    "DOMAIN-SUFFIX,aps.org,Academic Web",
    "DOMAIN-SUFFIX,oup.com,Academic Web",
    "DOMAIN-SUFFIX,cambridge.org,Academic Web",
    "DOMAIN-SUFFIX,webofscience.com,Academic Web",
    "DOMAIN-SUFFIX,clarivate.com,Academic Web",
    "DOMAIN-SUFFIX,endnote.com,Academic Web",
    "DOMAIN-SUFFIX,arxiv.org,Academic Web",
    "DOMAIN-SUFFIX,researchgate.net,Academic Web",
    "GEOSITE,category-scholar-!cn,Academic Web",

    // 9. 游戏下载 CDN / Windows 更新 / 高频国内非 .cn 域名直连
    "GEOSITE,steam@cn,DIRECT",
    "GEOSITE,category-games@cn,DIRECT",
    "DOMAIN-SUFFIX,steamserver.net,DIRECT",
    "DOMAIN-SUFFIX,steamcontent.com,DIRECT",
    "DOMAIN-SUFFIX,dl.steam.clngaa.com,DIRECT",
    "DOMAIN-SUFFIX,st.dl.eccdnx.com,DIRECT",
    "DOMAIN-SUFFIX,st.dl.bscstorage.net,DIRECT",
    "DOMAIN-SUFFIX,windowsupdate.com,DIRECT",
    "DOMAIN-SUFFIX,delivery.mp.microsoft.com,DIRECT",
    "DOMAIN-SUFFIX,gewulab.com,DIRECT",
    "DOMAIN-SUFFIX,chaoxing.com,DIRECT",
    "DOMAIN-SUFFIX,xuetangx.com,DIRECT",
    "DOMAIN-SUFFIX,icourse163.org,DIRECT",
    "DOMAIN-SUFFIX,jinshuju.net,DIRECT",
    "DOMAIN-SUFFIX,goofish.com,DIRECT",
    "DOMAIN-SUFFIX,xiaohongshu.com,DIRECT",
    "DOMAIN-SUFFIX,xhscdn.com,DIRECT",
    "DOMAIN-SUFFIX,bilibili.com,DIRECT",
    "DOMAIN-SUFFIX,hdslb.com,DIRECT",
    "DOMAIN-SUFFIX,bilivideo.com,DIRECT",
    "DOMAIN-SUFFIX,biliapi.net,DIRECT",
    "DOMAIN-SUFFIX,aliyun.com,DIRECT",
    "DOMAIN-SUFFIX,aliyuncs.com,DIRECT",
    "DOMAIN-SUFFIX,doh.pub,DIRECT",
    "DOMAIN-SUFFIX,alidns.com,DIRECT",
    "GEOSITE,bilibili,DIRECT",
    "GEOSITE,apple-cn,DIRECT",
    "GEOSITE,microsoft@cn,DIRECT",
    "GEOSITE,steam,Everything Else",

    // 10. 海外流媒体与社交平台 Media (Except YouTube)（优先走低倍率节点；x.ai / grok.com 留在上方 AI 组）
    "PROCESS-NAME,Telegram.exe,Media (Except YouTube)",
    "PROCESS-NAME,Discord.exe,Media (Except YouTube)",
    "GEOSITE,netflix,Media (Except YouTube)",
    "DOMAIN-SUFFIX,netflix.com,Media (Except YouTube)",
    "DOMAIN-SUFFIX,netflix.net,Media (Except YouTube)",
    "DOMAIN-SUFFIX,nflxvideo.net,Media (Except YouTube)",
    "DOMAIN-SUFFIX,nflximg.net,Media (Except YouTube)",
    "DOMAIN-SUFFIX,nflximg.com,Media (Except YouTube)",
    "DOMAIN-SUFFIX,nflxext.com,Media (Except YouTube)",
    "DOMAIN-SUFFIX,nflxso.net,Media (Except YouTube)",
    "GEOSITE,twitter,Media (Except YouTube)",
    "DOMAIN-SUFFIX,x.com,Media (Except YouTube)",
    "DOMAIN-SUFFIX,twitter.com,Media (Except YouTube)",
    "DOMAIN-SUFFIX,twimg.com,Media (Except YouTube)",
    "DOMAIN-SUFFIX,t.co,Media (Except YouTube)",
    "GEOSITE,telegram,Media (Except YouTube)",
    "DOMAIN-SUFFIX,t.me,Media (Except YouTube)",
    "DOMAIN-SUFFIX,telegram.org,Media (Except YouTube)",
    "DOMAIN-SUFFIX,telegram.me,Media (Except YouTube)",
    "DOMAIN-SUFFIX,tdesktop.com,Media (Except YouTube)",
    "DOMAIN-SUFFIX,telegra.ph,Media (Except YouTube)",
    "DOMAIN-SUFFIX,telesco.pe,Media (Except YouTube)",
    "GEOSITE,instagram,Media (Except YouTube)",
    "DOMAIN-SUFFIX,instagram.com,Media (Except YouTube)",
    "DOMAIN-SUFFIX,cdninstagram.com,Media (Except YouTube)",
    "DOMAIN-SUFFIX,instagr.am,Media (Except YouTube)",
    "GEOSITE,discord,Media (Except YouTube)",
    "DOMAIN-SUFFIX,discord.com,Media (Except YouTube)",
    "DOMAIN-SUFFIX,discord.gg,Media (Except YouTube)",
    "DOMAIN-SUFFIX,discord.media,Media (Except YouTube)",
    "DOMAIN-SUFFIX,discordapp.com,Media (Except YouTube)",
    "DOMAIN-SUFFIX,discordapp.net,Media (Except YouTube)",
    "GEOSITE,reddit,Media (Except YouTube)",
    "DOMAIN-SUFFIX,reddit.com,Media (Except YouTube)",
    "DOMAIN-SUFFIX,redd.it,Media (Except YouTube)",
    "DOMAIN-SUFFIX,redditmedia.com,Media (Except YouTube)",
    "DOMAIN-SUFFIX,redditstatic.com,Media (Except YouTube)",

    // 11. 通用海外与国内兜底
    "GEOSITE,github,Everything Else",
    "GEOSITE,geolocation-!cn,Everything Else",
    "GEOSITE,cn,DIRECT",
    "IP-CIDR,91.108.0.0/16,Media (Except YouTube),no-resolve",
    "IP-CIDR,149.154.160.0/20,Media (Except YouTube),no-resolve",
    "IP-CIDR,185.76.151.0/24,Media (Except YouTube),no-resolve",
    "IP-CIDR6,2001:b28:f23d::/48,Media (Except YouTube),no-resolve",
    "IP-CIDR6,2001:b28:f23f::/48,Media (Except YouTube),no-resolve",
    "IP-CIDR6,2001:67c:4e8::/48,Media (Except YouTube),no-resolve",
    "GEOIP,telegram,Media (Except YouTube),no-resolve",
    "GEOIP,google,🇯🇵 Google JP,no-resolve",
    "GEOIP,CN,DIRECT,no-resolve",
    "MATCH,Everything Else"
  ];

  return config;
}
