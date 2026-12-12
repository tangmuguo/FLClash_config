function buildNetwork(isAndroid) {
  var fakeIpFilter = [
    "*.lan",
    "*.local",
    "*.localhost",
    "*.test",
    "*.invalid",
    "*.localdomain"
  ];

  if (!isAndroid) {
    fakeIpFilter = fakeIpFilter.concat([
      "localhost.ptlogin2.qq.com",
      "localhost.sec.qq.com",
      "+.msftconnecttest.com",
      "+.msftncsi.com"
    ]);
  }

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

  if (isAndroid) {
    fakeIpFilter.push("+.use-application-dns.net");
  } else {
    fakeIpFilter.push("+.srv.nintendo.net");
  }

  fakeIpFilter.push("+.resolver.arpa");

  if (isAndroid) {
    fakeIpFilter = fakeIpFilter.concat([
      "connect.rom.miui.com",
      "connectivitycheck.platform.hicloud.com",
      "wifi.vivo.com.cn",
      "+.coloros.com",
      "+.allawnos.com",
      "+.heytapmobile.com"
    ]);
  }

  var doh = ["https://doh.pub/dns-query#DIRECT", "https://dns.alidns.com/dns-query#DIRECT"];
  var domestic = doh.concat("system");
  // 校内单独解析，先于通用 geosite:cn。节点解析器有独立的策略表。
  function campusPolicy() {
    return { "+.ustb.edu.cn": "system", "+.ustb.cn": "system" };
  }
  var nameserverPolicy = campusPolicy();
  nameserverPolicy["+.resolver.arpa"] = "rcode://name_error";
  if (isAndroid) nameserverPolicy["+.use-application-dns.net"] = "rcode://name_error";
  nameserverPolicy["geosite:private"] = "system";
  var domesticSites = ["cn", "steam@cn", "microsoft@cn"];
  if (!isAndroid) domesticSites.push("apple-cn");
  domesticSites.forEach(function (site) {
    nameserverPolicy["geosite:" + site] = domestic.slice();
  });

  var dns = {
    enable: true,
    listen: "127.0.0.1:1053",
    "prefer-h3": false,
    ipv6: false,
    "use-hosts": false,
    "use-system-hosts": !isAndroid,
    "respect-rules": false,
    "enhanced-mode": "fake-ip",
    "fake-ip-range": "198.18.0.1/16",
    "fake-ip-filter": fakeIpFilter,
    "default-nameserver": [
      "223.5.5.5",
      "119.29.29.29",
      "tls://223.5.5.5",
      "tls://119.29.29.29"
    ],
    "proxy-server-nameserver": ["223.5.5.5#DIRECT", "119.29.29.29#DIRECT"].concat(domestic),
    "proxy-server-nameserver-policy": campusPolicy(),
    "direct-nameserver": domestic,
    "direct-nameserver-follow-policy": true,
    nameserver: doh.concat("223.5.5.5#DIRECT"),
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
