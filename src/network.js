// 两版内核的 DNS 都能匹配完整域名、后缀和 GeoSite。保留规则顺序，避免通用分类抢先命中。
function addDnsPolicies(policy, rules, domestic) {
  var overseas = ["Google JP", "ChatGPT", "Bybit", "Media (Except YouTube)", "Everything Else"];
  rules.forEach(function (rule) {
    var match = /^(DOMAIN|DOMAIN-SUFFIX|GEOSITE),([^,]+),([^,]+)$/.exec(rule);
    if (!match || match[3] === "REJECT") return;
    var prefix = match[1] === "GEOSITE" ? "geosite:" : match[1] === "DOMAIN-SUFFIX" ? "+." : "";
    var key = prefix + match[2];
    if (Object.prototype.hasOwnProperty.call(policy, key)) return;

    // DIRECT、Academic Web 和 Android Firefox 默认直连，保留国内解析。
    if (overseas.indexOf(match[3]) === -1) {
      policy[key] = domestic.slice();
      return;
    }
    var via = "#" + encodeURIComponent(match[3]);
    policy[key] = ["https://1.1.1.1/dns-query" + via, "https://8.8.8.8/dns-query" + via];
  });
}

function buildNetwork(isAndroid, rules) {
  var fakeIpFilter = [
    "*.lan",
    "*.local",
    "*.localhost",
    "*.test",
    "*.invalid",
    "*.localdomain"
  ];

  var localChecks = isAndroid ? [
    "connect.rom.miui.com",
    "connectivitycheck.platform.hicloud.com",
    "wifi.vivo.com.cn",
    "+.coloros.com",
    "+.allawnos.com",
    "+.heytapmobile.com"
  ] : [
    "localhost.ptlogin2.qq.com",
    "localhost.sec.qq.com",
    "+.msftconnecttest.com",
    "+.msftncsi.com"
  ];
  if (!isAndroid) fakeIpFilter = fakeIpFilter.concat(localChecks);

  fakeIpFilter = fakeIpFilter.concat([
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
    "+.126.net"
  ]);
  // @concord
  fakeIpFilter = fakeIpFilter.concat([
    "+.stun.*.*.*.*",
    "+.stun.*.*.*.*.*",
    "*.mcdn.bilivideo.cn"
  ]);
  // @windows
  fakeIpFilter = fakeIpFilter.concat([
    "+.stun.playstation.net",
    "xbox.*.*.microsoft.com",
    "*.*.xboxlive.com",
    "WORKGROUP"
  ]);
  // @endwindows
  // @endconcord

  if (isAndroid) {
    fakeIpFilter.push("+.use-application-dns.net");
  }

  fakeIpFilter.push("+.resolver.arpa");

  if (isAndroid) fakeIpFilter = fakeIpFilter.concat(localChecks);

  var domestic = ["https://doh.pub/dns-query#DIRECT", "https://dns.alidns.com/dns-query#DIRECT"];
  // 节点解析器只继承本地例外，不能经依赖该节点的代理组查询。
  function localPolicy(forProxy) {
    var policy = { "+.ustb.edu.cn": "system", "+.ustb.cn": "system" };
    if (!forProxy) {
      policy["+.resolver.arpa"] = "rcode://name_error";
      if (isAndroid) policy["+.use-application-dns.net"] = "rcode://name_error";
    }
    policy["geosite:private"] = "system";
    return policy;
  }
  var nameserverPolicy = localPolicy(false);
  localChecks.forEach(function (key) { nameserverPolicy[key] = domestic.slice(); });
  addDnsPolicies(nameserverPolicy, rules, domestic);

  var dns = {
    enable: true,
    // @mihomo
    listen: "127.0.0.1:1053",
    // @endmihomo
    "prefer-h3": false,
    ipv6: false,
    "use-hosts": false,
    "use-system-hosts": !isAndroid,
    "respect-rules": false,
    "enhanced-mode": "fake-ip",
    "fake-ip-range": "198.18.0.1/16",
    "fake-ip-filter": fakeIpFilter,
    // 用 IP 形式的 DoH 解析国内 DoH 的主机名，启动时也不依赖明文 DNS。
    "default-nameserver": ["https://223.5.5.5/dns-query", "https://223.6.6.6/dns-query"],
    "proxy-server-nameserver": domestic.slice(),
    "proxy-server-nameserver-policy": localPolicy(true),
    "direct-nameserver": domestic.slice(),
    "direct-nameserver-follow-policy": true,
    nameserver: domestic,
    "nameserver-policy": nameserverPolicy
  };

  var skipDomains = ["Mijia Cloud"];
  if (!isAndroid) {
    skipDomains.push("+.push.apple.com");
  }
  skipDomains.push("+.ustb.edu.cn", "+.ustb.cn");

  var sniffer = {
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
      },
      QUIC: {
        ports: [443]
      }
    },
    "skip-domain": skipDomains
  };

  return {
    dns: dns,
    sniffer: sniffer
  };
}
