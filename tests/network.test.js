const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const sourcePath = path.join(__dirname, "..", "src", "network.js");
const source = fs.readFileSync(sourcePath, "utf8");
const networkContext = {};
vm.runInNewContext(source, networkContext, { filename: sourcePath });

function buildNetwork(isAndroid) {
  const result = networkContext.buildNetwork(isAndroid);
  return JSON.parse(JSON.stringify(result));
}

function has(values, expected) {
  assert.ok(values.includes(expected), "expected list to include " + expected);
}

function lacks(values, unexpected) {
  assert.ok(!values.includes(unexpected), "expected list to omit " + unexpected);
}

test("buildNetwork is exposed as a plain script function", () => {
  assert.equal(typeof networkContext.buildNetwork, "function");
  assert.deepEqual(Object.keys(buildNetwork(false)), ["dns", "sniffer"]);
});

test("both platforms route USTB DNS only through system and follow policy", () => {
  [false, true].forEach((isAndroid) => {
    const result = buildNetwork(isAndroid);
    const policy = result.dns["nameserver-policy"];

    assert.equal(result.dns["direct-nameserver-follow-policy"], true);
    assert.equal(policy["+.ustb.edu.cn"], "system");
    assert.equal(policy["+.ustb.cn"], "system");
    assert.deepEqual(result.dns["proxy-server-nameserver-policy"], {
      "+.ustb.edu.cn": "system", "+.ustb.cn": "system"
    });
    for (const key of ["+.ustb.edu.cn", "+.ustb.cn"]) {
      assert.ok(Object.keys(policy).indexOf(key) < Object.keys(policy).indexOf("geosite:cn"));
    }
    has(result.dns["fake-ip-filter"], "+.ustb.edu.cn");
    has(result.dns["fake-ip-filter"], "+.ustb.cn");
    has(result.sniffer["skip-domain"], "+.ustb.edu.cn");
    has(result.sniffer["skip-domain"], "+.ustb.cn");
  });
});

test("shared domestic, proxy-node and default DNS paths are preserved", () => {
  const expectedDirectServers = [
    "https://doh.pub/dns-query#DIRECT",
    "https://dns.alidns.com/dns-query#DIRECT",
    "system"
  ];
  const expectedNodeServers = [
    "223.5.5.5#DIRECT",
    "119.29.29.29#DIRECT",
    "https://doh.pub/dns-query#DIRECT",
    "https://dns.alidns.com/dns-query#DIRECT",
    "system"
  ];
  const expectedDomesticPolicy = [
    "https://doh.pub/dns-query#DIRECT",
    "https://dns.alidns.com/dns-query#DIRECT",
    "system"
  ];

  [false, true].forEach((isAndroid) => {
    const dns = buildNetwork(isAndroid).dns;
    const policy = dns["nameserver-policy"];

    assert.deepEqual(dns["direct-nameserver"], expectedDirectServers);
    assert.deepEqual(dns["proxy-server-nameserver"], expectedNodeServers);
    assert.deepEqual(policy["geosite:cn"], expectedDomesticPolicy);
    assert.equal(policy["geosite:steam@cn"], undefined);
    lacks(dns["fake-ip-filter"], "+.srv.nintendo.net");
    has(dns["fake-ip-filter"], "+.stun.*.*");
    assert.deepEqual(policy["geosite:microsoft@cn"], expectedDomesticPolicy);
    assert.deepEqual(dns.nameserver, [
      "https://doh.pub/dns-query#DIRECT",
      "https://dns.alidns.com/dns-query#DIRECT",
      "223.5.5.5#DIRECT"
    ]);
  });
});

test("Windows retains its hosts, connectivity, Apple and push exceptions", () => {
  const result = buildNetwork(false);
  const filter = result.dns["fake-ip-filter"];
  const policy = result.dns["nameserver-policy"];

  assert.equal(result.dns["use-system-hosts"], true);
  [
    "localhost.ptlogin2.qq.com",
    "localhost.sec.qq.com",
    "+.msftconnecttest.com",
    "+.msftncsi.com"
  ].forEach((item) => has(filter, item));
  assert.deepEqual(policy["geosite:apple-cn"], [
    "https://doh.pub/dns-query#DIRECT",
    "https://dns.alidns.com/dns-query#DIRECT",
    "system"
  ]);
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
