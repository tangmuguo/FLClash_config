var test = require("node:test");
var assert = require("node:assert/strict");
var fs = require("node:fs");
var path = require("node:path");
var vm = require("node:vm");

var sourcePath = path.join(__dirname, "..", "src", "rules.js");
var source = fs.readFileSync(sourcePath, "utf8");
var sandbox = {};
vm.runInNewContext(source, sandbox, { filename: sourcePath });

var buildRules = sandbox.buildRules;

function indexOfRule(rules, expected) {
  var index = rules.indexOf(expected);
  assert.notEqual(index, -1, "缺少规则 " + expected);
  return index;
}

function countOfRule(rules, expected) {
  return rules.filter(function (rule) {
    return rule === expected;
  }).length;
}

function getPolicy(rule) {
  var parts = rule.split(",");
  if (parts[0] === "AND" || parts[0] === "NETWORK" || parts[0] === "MATCH") {
    return null;
  }
  return parts[parts.length - 1] === "no-resolve"
    ? parts[parts.length - 2]
    : parts[parts.length - 1];
}

test("returns ES5 rule arrays with platform-specific policy names", function () {
  var windows = buildRules(false);
  var android = buildRules(true);

  assert.equal(Array.isArray(windows), true);
  assert.equal(Array.isArray(android), true);
  assert.ok(windows.indexOf("DOMAIN-SUFFIX,bybit.com,Bybit") >= 0);
  assert.ok(android.indexOf("DOMAIN-SUFFIX,bybit.com,Bybit") >= 0);
  assert.ok(windows.indexOf("DOMAIN,pay.google.com,Google JP") >= 0);
  assert.ok(android.indexOf("DOMAIN,pay.google.com,Google JP") >= 0);
  assert.equal(windows.some(function (rule) {
    return rule.indexOf("Google JP or HK") >= 0;
  }), false);
  assert.equal(android.some(function (rule) {
    return rule.indexOf("Google JP or HK") >= 0;
  }), false);
  assert.ok(windows.indexOf("GEOSITE,apple-cn,DIRECT") >= 0);
  assert.equal(android.indexOf("GEOSITE,apple-cn,DIRECT"), -1);
});

test("keeps Steam, game domains and generic game categories on the original routes while routing steam@cn direct", function () {
  [false, true].forEach(function (android) {
    var rules = buildRules(android);
    var general = rules.filter(function (rule) {
      return getPolicy(rule) !== "CS2" && rule !== "GEOSITE,steam@cn,DIRECT";
    });
    assert.doesNotMatch(general.join("\n"), /steam|category-games|st\.dl\.(eccdnx\.com|bscstorage\.net)|5eplay|wmpvp|perfectworld|cs2\.exe/i);
    assert.ok(indexOfRule(rules, "GEOSITE,steam@cn,DIRECT") < indexOfRule(rules, "GEOSITE,geolocation-!cn,Everything Else"));
    assert.ok(indexOfRule(rules, "DOMAIN-SUFFIX,bilivideo.cn,DIRECT") < indexOfRule(rules, "GEOSITE,geolocation-!cn,Everything Else"));
    indexOfRule(rules, "GEOSITE,geolocation-!cn,Everything Else");
    indexOfRule(rules, "GEOSITE,cn,DIRECT");
    indexOfRule(rules, "GEOIP,CN,DIRECT");
    assert.equal(rules[rules.length - 1], "MATCH,Everything Else");
  });
});

test("leaves Teredo probes on the normal routes on both platforms", function () {
  [false, true].forEach(function (android) {
    assert.doesNotMatch(buildRules(android).join("\n"), /Teredo|3544|win1910\.ipv6\.microsoft\.com/i);
  });
});

test("Windows CS2 routes only the game and platform processes before business and UDP rules", function () {
  var rules = buildRules(false);
  var game = rules.filter(function (rule) { return getPolicy(rule) === "CS2"; });
  var names = [
    "cs2.exe", "5EClient.exe", "Bucky64.exe", "完美世界竞技平台.exe",
    "pwautil.exe", "pwautil64.exe", "WmgpOptimizer.exe", "WmgpOptimizer_x64.exe"
  ];
  assert.equal(game.length, names.length + 1);
  names.forEach(function (name) {
    assert.equal(countOfRule(game, "PROCESS-NAME," + name + ",CS2"), 1);
  });
  assert.ok(indexOfRule(rules, "IP-CIDR6,2001:da8::/32,DIRECT,no-resolve") < rules.indexOf(game[0]));
  var last = rules.indexOf(game[game.length - 1]);
  ["GEOSITE,deepseek,DIRECT", "GEOSITE,geolocation-!cn,Everything Else",
    "GEOIP,google,Google JP,no-resolve", "NETWORK,udp,Everything Else"].forEach(function (rule) {
    assert.ok(last < indexOfRule(rules, rule));
  });
  assert.doesNotMatch(buildRules(true).join("\n"), /,CS2$|^PROCESS-/im);
});

test("5E launcher helpers must be in the vibran directory and never match Steam itself", function () {
  var rule = buildRules(false).find(function (item) { return item.startsWith("PROCESS-PATH-REGEX,") && item.endsWith(",CS2"); });
  assert.ok(rule);
  var pattern = rule.split(",")[1];
  assert.ok(pattern.startsWith("(?i)"));
  var matches = new RegExp(pattern.slice(4), "i");
  assert.match("D:\\5EClient\\vibran\\steamlauncher.exe", matches);
  assert.match("C:/Games/5E/Vibran/SteamNet_Check.exe", matches);
  ["steam.exe", "steamwebhelper.exe", "steamservice.exe", "steamlauncher.exe", "steamnet_check.exe"].forEach(function (name) {
    assert.doesNotMatch("C:\\Steam\\" + name, matches);
  });
  assert.doesNotMatch("C:\\elsewhere\\notvibran\\steamlauncher.exe", matches);
  assert.doesNotMatch("D:\\5E\\vibran\\steamlauncher.exe.bak", matches);
});

test("keeps subscription domains unique and IDM blocking Windows-only", function () {
  var windows = buildRules(false);
  var android = buildRules(true);
  var subscriptionDomains = [
    "DOMAIN-SUFFIX,750bet.shop,DIRECT",
    "DOMAIN-SUFFIX,pqjc.site,DIRECT",
    "DOMAIN-SUFFIX,0b96e976-9ec3-44c0-aa2b-30bf8b0792ea.com,DIRECT"
  ];

  subscriptionDomains.forEach(function (rule) {
    assert.equal(countOfRule(windows, rule), 1);
    assert.equal(countOfRule(android, rule), 1);
  });
  assert.equal(windows[0], "DOMAIN-SUFFIX,internetdownloadmanager.com,REJECT");
  assert.equal(windows[1], "DOMAIN-SUFFIX,tonec.com,REJECT");
  assert.equal(android.indexOf("DOMAIN-SUFFIX,internetdownloadmanager.com,REJECT"), -1);
  assert.equal(android.indexOf("DOMAIN-SUFFIX,tonec.com,REJECT"), -1);
});

test("prioritizes known business domains over Windows process fallback", function () {
  var rules = buildRules(false);
  var wechat = indexOfRule(rules, "PROCESS-NAME,WeChat.exe,DIRECT");
  var codex = indexOfRule(rules, "PROCESS-NAME,codex.exe,ChatGPT");
  var chatDesktop = indexOfRule(rules, "PROCESS-NAME,chatgpt-desktop.exe,ChatGPT");
  var antigravity = indexOfRule(rules, "PROCESS-NAME,Antigravity.exe,Google JP");

  assert.ok(indexOfRule(rules, "DOMAIN-SUFFIX,google.com,Google JP") < wechat);
  assert.ok(indexOfRule(rules, "DOMAIN-SUFFIX,chatgpt.com,ChatGPT") < wechat);
  assert.ok(indexOfRule(rules, "DOMAIN-SUFFIX,bybit.com,Bybit") < wechat);
  assert.ok(indexOfRule(rules, "DOMAIN-SUFFIX,cnki.net,DIRECT") < codex);
  assert.ok(indexOfRule(rules, "GEOSITE,github,Everything Else") < codex);
  assert.ok(indexOfRule(rules, "GEOSITE,github,Everything Else") < antigravity);
  assert.ok(indexOfRule(rules, "DOMAIN-SUFFIX,nature.com,Academic Web") < codex);
  assert.ok(indexOfRule(rules, "DOMAIN-SUFFIX,chatgpt.com,ChatGPT") < codex);
  assert.ok(indexOfRule(rules, "DOMAIN-SUFFIX,chat.com,ChatGPT") < chatDesktop);
  assert.ok(indexOfRule(rules, "DOMAIN-SUFFIX,ai.google.dev,Google JP") < antigravity);

  assert.equal(buildRules(true).some(function (rule) {
    return rule.indexOf("PROCESS-NAME,") === 0 || rule.indexOf("PROCESS-PATH-REGEX,") === 0;
  }), false);

  var agyHelperRule = rules.find(function (item) {
    return item.startsWith("PROCESS-PATH-REGEX,") && item.endsWith(",Google JP");
  });
  assert.ok(agyHelperRule);
  assert.ok(indexOfRule(rules, "GEOSITE,github,Everything Else") < rules.indexOf(agyHelperRule));
  assert.ok(indexOfRule(rules, "DOMAIN-SUFFIX,cnki.net,DIRECT") < rules.indexOf(agyHelperRule));
  var agyPattern = new RegExp(agyHelperRule.split(",")[1].slice(4), "i");
  [
    "C:\\Users\\sunmu\\AppData\\Local\\Programs\\antigravity\\resources\\bin\\language_server.exe",
    "C:/Program Files/Antigravity/resources/bin/agy-desktop-rtc.exe",
    "D:\\Antigravity\\resources\\bin\\agy-desktop-helper.exe"
  ].forEach(function (exePath) {
    assert.match(exePath, agyPattern);
  });
  [
    "C:\\Users\\sunmu\\AppData\\Local\\Programs\\cursor\\resources\\bin\\language_server.exe",
    "D:\\OtherIDE\\language_server.exe",
    "C:\\Antigravity\\language_server.exe"
  ].forEach(function (exePath) {
    assert.doesNotMatch(exePath, agyPattern);
  });
});

test("covers ChatGPT and Gemini cross-TLD and feature-gate domains without overbroad third-party rules", function () {
  [false, true].forEach(function (android) {
    var rules = buildRules(android);
    [
      "DOMAIN-KEYWORD,alkalimakersuite-pa,Google JP",
      "DOMAIN-SUFFIX,ai.google.dev,Google JP",
      "DOMAIN-SUFFIX,ai.google,Google JP",
      "DOMAIN-SUFFIX,gemini.google,Google JP",
      "DOMAIN-SUFFIX,deepmind.google,Google JP",
      "DOMAIN-SUFFIX,deepmind.com,Google JP",
      "DOMAIN-SUFFIX,aistudio.google.com,Google JP",
      "DOMAIN-SUFFIX,makersuite.google.com,Google JP",
      "DOMAIN-SUFFIX,gemini.google.com,Google JP",
      "DOMAIN-SUFFIX,bard.google.com,Google JP",
      "DOMAIN-SUFFIX,notebooklm.google.com,Google JP",
      "DOMAIN-SUFFIX,chat.com,ChatGPT",
      "DOMAIN-SUFFIX,openaiapi-site.azureedge.net,ChatGPT",
      "DOMAIN-SUFFIX,client-api.arkoselabs.com,ChatGPT",
      "DOMAIN-SUFFIX,events.statsigapi.net,ChatGPT",
      "DOMAIN-SUFFIX,featuregates.org,ChatGPT"
    ].forEach(function (expected) {
      indexOfRule(rules, expected);
    });
    assert.doesNotMatch(rules.join("\n"), /auth0\.com|intercom(?:cdn)?\.(?:io|com)|identrust\.com|DOMAIN-KEYWORD,openai\b/i);
  });
});

test("keeps Google Scholar and Discord upload exceptions ahead of broad rules", function () {
  var rules = buildRules(false);

  assert.ok(indexOfRule(rules, "DOMAIN,scholar.google.com,Google JP") <
    indexOfRule(rules, "DOMAIN-SUFFIX,google.com,Google JP"));
  assert.ok(indexOfRule(rules, "DOMAIN,scholar.google.com,Google JP") <
    indexOfRule(rules, "GEOSITE,category-scholar-!cn,Academic Web"));
  assert.ok(indexOfRule(rules,
    "DOMAIN,discord-attachments-uploads-prd.storage.googleapis.com,Media (Except YouTube)") <
    indexOfRule(rules, "DOMAIN-SUFFIX,googleapis.com,Google JP"));
});

test("places domain and GeoIP categories before process rules and CN IP fallback after them", function () {
  var rules = buildRules(false);
  var processIndex = indexOfRule(rules, "PROCESS-NAME,WeChat.exe,DIRECT");

  assert.ok(indexOfRule(rules, "GEOSITE,geolocation-!cn,Everything Else") < processIndex);
  assert.ok(indexOfRule(rules, "GEOSITE,cn,DIRECT") < processIndex);
  assert.ok(indexOfRule(rules, "GEOIP,telegram,Media (Except YouTube),no-resolve") < processIndex);
  assert.ok(indexOfRule(rules, "GEOIP,google,Google JP,no-resolve") < processIndex);
  assert.ok(processIndex < indexOfRule(rules, "GEOIP,CN,DIRECT"));
  assert.ok(indexOfRule(rules, "GEOIP,telegram,Media (Except YouTube),no-resolve") <
    indexOfRule(rules, "GEOIP,google,Google JP,no-resolve"));
});

test("pairs every protected policy route with an adjacent UDP reject rule", function () {
  var platforms = [
    { rules: buildRules(false), bybit: "Bybit" },
    { rules: buildRules(true), bybit: "Bybit" }
  ];

  platforms.forEach(function (platform) {
    var rules = platform.rules;
    var protectedPolicies = ["Google JP", "ChatGPT", platform.bybit];
    var index;
    var policy;

    for (index = 0; index < rules.length; index++) {
      policy = getPolicy(rules[index]);
      if (protectedPolicies.indexOf(policy) >= 0) {
        var parts = rules[index].split(",");
        var condition = parts.slice(0, 2).join(",");
        if (parts[parts.length - 1] === "no-resolve") {
          condition += ",no-resolve";
        }
        assert.equal(
          rules[index + 1],
          "AND,((NETWORK,udp),(" + condition + ")),REJECT",
          "missing adjacent UDP reject for " + rules[index]
        );
      }
    }
  });
});

test("uses service GeoIP rules without Telegram CIDR literals and preserves CN fallback", function () {
  [buildRules(false), buildRules(true)].forEach(function (rules) {
    assert.ok(rules.indexOf("GEOIP,telegram,Media (Except YouTube),no-resolve") >= 0);
    assert.ok(rules.indexOf("GEOIP,google,Google JP,no-resolve") >= 0);
    assert.ok(rules.indexOf("GEOIP,CN,DIRECT") >= 0);
    assert.equal(rules.some(function (rule) {
      return /(?:91\.108\.|149\.154\.|185\.76\.151\.|2001:b28:f23|2001:67c:4e8)/.test(rule);
    }), false);
  });
});

test("tries the generic UDP policy before rejecting UDP and ends with MATCH", function () {
  [buildRules(false), buildRules(true)].forEach(function (rules) {
    assert.deepEqual(
      Array.prototype.slice.call(rules, -3),
      ["NETWORK,udp,Everything Else", "NETWORK,udp,REJECT", "MATCH,Everything Else"]
    );
  });
});
