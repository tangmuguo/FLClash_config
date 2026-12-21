const assert = require("node:assert/strict");
const test = require("node:test");
const vm = require("node:vm");
const { bundle } = require("../build");

// 使用各自的构建结果，让 Android 测试排除仅限 Windows 的代码块。
const contexts = ["Windows", "Android"].map(platform => {
  const context = {};
  vm.runInNewContext(bundle(platform), context, { filename: platform + ".js" });
  return context;
});

const domestic = ["https://doh.pub/dns-query#DIRECT", "https://dns.alidns.com/dns-query#DIRECT"];

function buildNetwork(isAndroid) {
  const networkContext = contexts[isAndroid ? 1 : 0];
  const result = networkContext.buildNetwork(isAndroid, networkContext.buildRules(isAndroid));
  return JSON.parse(JSON.stringify(result));
}

function has(values, expected) {
  assert.ok(values.includes(expected), "expected list to include " + expected);
}

function lacks(values, unexpected) {
  assert.ok(!values.includes(unexpected), "expected list to omit " + unexpected);
}

test("buildNetwork is exposed as a plain script function", () => {
  for (const context of contexts) assert.equal(typeof context.buildNetwork, "function");
  assert.deepEqual(Object.keys(buildNetwork(false)), ["dns", "sniffer"]);
});

test("both platforms route USTB DNS only through system and follow policy", () => {
  [false, true].forEach((isAndroid) => {
    const result = buildNetwork(isAndroid);
    const policy = result.dns["nameserver-policy"];

    assert.equal(result.dns["direct-nameserver-follow-policy"], true);
    assert.equal(policy["+.ustb.edu.cn"], "system");
    assert.equal(policy["+.ustb.cn"], "system");
    const local = { "+.ustb.edu.cn": "system", "+.ustb.cn": "system", "geosite:private": "system" };
    assert.deepEqual(result.dns["proxy-server-nameserver-policy"], local);
    assert.deepEqual(Object.fromEntries(Object.entries(policy).filter(([, v]) => v === "system")), local);
    assert.equal(policy["+.resolver.arpa"], "rcode://name_error");
    assert.ok(Object.keys(policy).indexOf("+.resolver.arpa") < Object.keys(policy).indexOf("geosite:private"));
    for (const key of ["+.ustb.edu.cn", "+.ustb.cn"]) {
      assert.ok(Object.keys(policy).indexOf(key) < Object.keys(policy).indexOf("geosite:cn"));
    }
    has(result.dns["fake-ip-filter"], "+.ustb.edu.cn");
    has(result.dns["fake-ip-filter"], "+.ustb.cn");
    has(result.sniffer["skip-domain"], "+.ustb.edu.cn");
    has(result.sniffer["skip-domain"], "+.ustb.cn");
  });
});

test("国内、未分类、节点和引导解析均使用直连 DoH，不混入明文上游", () => {
  [false, true].forEach((isAndroid) => {
    const dns = buildNetwork(isAndroid).dns;
    const policy = dns["nameserver-policy"];

    assert.equal(dns["enhanced-mode"], "fake-ip");
    assert.equal(dns["respect-rules"], false);
    assert.equal(dns.fallback, undefined);
    assert.deepEqual(dns["default-nameserver"], [
      "https://223.5.5.5/dns-query", "https://223.6.6.6/dns-query"
    ]);
    for (const key of ["nameserver", "direct-nameserver", "proxy-server-nameserver"]) {
      assert.deepEqual(dns[key], domestic, key);
    }
    for (const key of [
      "geosite:cn", "geosite:microsoft@cn", "geosite:category-scholar-cn", "geosite:category-scholar-!cn",
      "+.edu.cn", "+.cnki.net", "+.nature.com", "+.bilibili.com", "+.doh.pub", "+.alidns.com",
      "+.750bet.shop", "+.pqjc.site", "+.0b96e976-9ec3-44c0-aa2b-30bf8b0792ea.com"
    ]) assert.deepEqual(policy[key], domestic, key);
    for (const [key, servers] of Object.entries(policy)) {
      if (servers === "system" || servers === "rcode://name_error") continue;
      assert.ok(servers.length > 0 && servers.every(s => s.startsWith("https://")), key);
    }
    assert.deepEqual(policy["geosite:steam@cn"], domestic);
    assert.deepEqual(policy["+.bilivideo.cn"], domestic);
    lacks(dns["fake-ip-filter"], "+.srv.nintendo.net");
    has(dns["fake-ip-filter"], "+.stun.*.*");
    has(dns["fake-ip-filter"], "+.stun.*.*.*.*");
    has(dns["fake-ip-filter"], "+.stun.*.*.*.*.*");
    has(dns["fake-ip-filter"], "*.mcdn.bilivideo.cn");
  });
});

test("已知海外域名仅经对应业务组查询，精确例外先于宽泛分类", () => {
  const upload = "discord-attachments-uploads-prd.storage.googleapis.com";
  const cases = {
    "Google JP": ["geosite:google", "geosite:google-gemini", "geosite:youtube", "+.googleapis.com",
      "scholar.google.com", "+.googlevideo.com", "+.ai.google.dev", "+.youtube.com"],
    "ChatGPT": ["geosite:openai", "+.chatgpt.com", "+.openai.com", "+.oaistatic.com", "+.chat.com"],
    "Bybit": ["geosite:bybit", "+.bybit.com", "+.bytick.com", "+.bycsi.com"],
    "Media (Except YouTube)": [upload, "geosite:netflix", "geosite:telegram", "+.discord.com", "+.nflxvideo.net"],
    "Everything Else": ["geosite:github", "geosite:geolocation-!cn", "+.z-library.sk"]
  };
  for (const isAndroid of [false, true]) {
    const policy = buildNetwork(isAndroid).dns["nameserver-policy"];
    const keys = Object.keys(policy);
    for (const [group, patterns] of Object.entries(cases)) {
      const via = "#" + encodeURIComponent(group);
      for (const key of patterns) {
        assert.deepEqual(policy[key], [
          "https://1.1.1.1/dns-query" + via, "https://8.8.8.8/dns-query" + via
        ], key);
      }
    }
    assert.ok(keys.indexOf(upload) < keys.indexOf("+.googleapis.com"));
    assert.ok(keys.indexOf("scholar.google.com") < keys.indexOf("geosite:category-scholar-!cn"));
    for (const key of ["+.pqjc.site", "geosite:microsoft@cn", "geosite:openai", "geosite:bybit",
      "geosite:google", "geosite:telegram", "geosite:category-scholar-!cn", "geosite:github"]) {
      assert.ok(keys.indexOf(key) < keys.indexOf("geosite:geolocation-!cn"), key);
    }
    assert.ok(keys.every(k => !/^(?:GEOIP|PROCESS|DOMAIN-KEYWORD|AND|NETWORK|MATCH)|^\+?\*$/i.test(k)));
    assert.equal(policy["+." + upload], undefined);
  }
});

test("Windows retains its hosts, connectivity, Apple and push exceptions", () => {
  const result = buildNetwork(false);
  const filter = result.dns["fake-ip-filter"];
  const policy = result.dns["nameserver-policy"];

  assert.equal(result.dns["use-system-hosts"], true);
  has(filter, "WORKGROUP");
  has(filter, "*.*.xboxlive.com");
  [
    "localhost.ptlogin2.qq.com",
    "localhost.sec.qq.com",
    "+.msftconnecttest.com",
    "+.msftncsi.com"
  ].forEach((item) => has(filter, item));
  assert.deepEqual(policy["geosite:apple-cn"], domestic);
  assert.deepEqual(policy["+.msftconnecttest.com"], domestic);
  assert.equal(policy["geosite:mozilla"], undefined);
  has(result.sniffer["skip-domain"], "+.push.apple.com");
  lacks(filter, "+.use-application-dns.net");
  lacks(filter, "connect.rom.miui.com");
  lacks(result.sniffer["skip-domain"], "+.coloros.com");
  assert.equal(policy["+.use-application-dns.net"], undefined);
});

test("Android retains its Mozilla and device connectivity exceptions", () => {
  const result = buildNetwork(true);
  const filter = result.dns["fake-ip-filter"];
  const policy = result.dns["nameserver-policy"];

  assert.equal(result.dns["use-system-hosts"], false);
  lacks(filter, "WORKGROUP");
  lacks(filter, "*.*.xboxlive.com");
  [
    "+.use-application-dns.net",
    "connect.rom.miui.com",
    "connectivitycheck.platform.hicloud.com",
    "wifi.vivo.com.cn",
    "+.coloros.com",
    "+.allawnos.com",
    "+.heytapmobile.com"
  ].forEach((item) => has(filter, item));
  assert.equal(policy["+.use-application-dns.net"], "rcode://name_error");
  assert.deepEqual(policy["geosite:mozilla"], domestic);
  assert.deepEqual(policy["+.firefox.com"], domestic);
  assert.deepEqual(policy["connect.rom.miui.com"], domestic);
  lacks(filter, "localhost.ptlogin2.qq.com");
  lacks(filter, "+.msftconnecttest.com");
  lacks(result.sniffer["skip-domain"], "+.push.apple.com");
  assert.equal(policy["geosite:apple-cn"], undefined);
});

test("both platforms retain the shared sniffer ports and host exceptions", () => {
  [false, true].forEach((isAndroid) => {
    const sniffer = buildNetwork(isAndroid).sniffer;

    assert.equal(sniffer.enable, true);
    assert.equal(sniffer["force-dns-mapping"], true);
    assert.equal(sniffer["parse-pure-ip"], true);
    assert.equal(sniffer["override-destination"], false);
    assert.deepEqual(sniffer.sniff.HTTP.ports, [80, "8080-8880"]);
    assert.equal(sniffer.sniff.HTTP["override-destination"], true);
    assert.deepEqual(sniffer.sniff.TLS.ports, [443]);
    assert.deepEqual(sniffer.sniff.QUIC.ports, [443]);
    has(sniffer["skip-domain"], "Mijia Cloud");
  });
});

test("each call returns independent mutable configuration objects", () => {
  const first = buildNetwork(true);
  first.dns["fake-ip-filter"].push("first-only.example");
  first.dns["nameserver-policy"]["geosite:cn"].push("first-only-dns");
  first.sniffer["skip-domain"].push("first-only-sniff.example");

  const second = buildNetwork(true);
  lacks(second.dns["fake-ip-filter"], "first-only.example");
  lacks(second.dns["nameserver-policy"]["geosite:cn"], "first-only-dns");
  lacks(second.sniffer["skip-domain"], "first-only-sniff.example");
});
