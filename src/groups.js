// 地区先决定资格。专组按价格档排序，每档保留订阅顺序，健康状态由内核运行时判断。
function buildGroups(nodes, isAndroid) {
  var ui = [];
  var fallbacks = [];
  var tests = [];
  var japan = isAndroid ? "🇯🇵 Japan Fallback" : "Japan Fallback";
  var bybit = "Bybit";
  var fastest = isAndroid ? "⚡ Lowest Ping Auto" : "Lowest Ping Auto";
  var fastestJP = isAndroid ? "🇯🇵⚡ Lowest Ping Auto JP" : "Lowest Ping Auto JP";
  var cheap = isAndroid ? "💰 Low-Cost Auto" : "Low-Cost Auto";
  var general = "Everything Else";
  var media = "Media (Except YouTube)";
  var ai = "ChatGPT Fallback";
  var mediaBackup = "Media Fallback";
  var qure = "https://fastly.jsdelivr.net/gh/Koolson/Qure@master/IconSet/Color/";
  var icons = "https://fastly.jsdelivr.net/npm/@lobehub/icons-static-png@latest/light/";
  var emoji = "https://fastly.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/";
  var chatIcon = icons + "openai.png";
  var mediaIcon = emoji + "Clapper%20board/3D/clapper_board_3d.png";
  var bybitIcon = qure + "Cryptocurrency_1.png";

  function names(pool) {
    return pool.map(function (node) { return node.name; });
  }

  function standard(node) { return !node.high; }

  function byPrice(pool) {
    return pool.filter(standard).concat(pool.filter(function (node) { return node.high; }));
  }

  // 专组自动选路优先排除下载专用节点，无其他合格节点时回退原池避免断流。
  function nonDownload(pool) {
    var regular = pool.filter(function (node) { return !node.download; });
    return regular.length ? regular : pool;
  }

  // 通用测速在订阅中没有平价节点时才放宽倍率。
  function autoPool(pool) {
    var normal = pool.filter(standard);
    return names(normal.length ? normal : pool);
  }

  function group(name, type, proxies, icon) {
    var entry = { name: name, type: type, proxies: proxies };
    if (!isAndroid || name === "ChatGPT") entry.icon = icon;
    return entry;
  }

  function select(name, candidates, icon) {
    ui.push(group(name, "select", candidates, icon));
  }

  function probe(name, candidates, icon, tolerance) {
    if (!candidates.length) return;
    var speed = tolerance !== undefined;
    var entry = group(name, speed ? "url-test" : "fallback", candidates, icon);
    entry.url = "https://www.gstatic.com/generate_204";
    entry["expected-status"] = "204";
    entry.interval = (speed ? 600 : 300) * (isAndroid ? 2 : 1);
    entry.timeout = 3000;
    entry.lazy = true;
    if (speed) entry.tolerance = tolerance;
    (speed ? tests : fallbacks).push(entry);
  }

  // 三个专组及其下级组只能引用合格节点，无候选时只提供 REJECT。
  function restricted(name, pool, automatic, icon) {
    select(name, pool.length ? automatic.concat(names(pool), "REJECT") : ["REJECT"], icon);
  }

  var jp = byPrice(nodes.filter(function (node) { return node.region === "JP"; }));
  var bybitRegions = ["KR", "TW", "MY", "VN", "TH", "PH", "ID", "AU", "NZ", "AE", "BR", "AR", "MX", "TR", "CH"];
  var bybitPool = byPrice(nodes.filter(function (node) { return bybitRegions.indexOf(node.region) !== -1; }));
  // 2026-12-21 核对 https://help.openai.com/en/articles/7947663
  // 仅收录解析器已识别且整区支持的地区。UA 有地区例外，节点名称无法核实。
  var chatRegions = [
    "AE", "AR", "AT", "AU", "BD", "BE", "BH", "BR", "CA", "CH", "CZ", "DE", "DK",
    "EG", "ES", "FI", "FR", "GB", "GR", "ID", "IE", "IL", "IN", "IS", "IT", "JP",
    "KH", "KR", "KW", "KZ", "LA", "MM", "MX", "MY", "NL", "NO", "NZ", "PH", "PK",
    "PL", "QA", "RO", "SA", "SE", "SG", "TH", "TR", "TW", "US", "UZ", "VN", "ZA"
  ];
  var chatJapan = chatRegions.indexOf("JP") !== -1 ? jp : [];
  var chatOthers = nodes.filter(function (node) {
    return node.region !== "JP" && chatRegions.indexOf(node.region) !== -1;
  });
  var chat = byPrice(chatJapan.concat(chatOthers));
  var jpAuto = nonDownload(jp);
  var chatAuto = nonDownload(chat);
  var bybitAuto = nonDownload(bybitPool);
  var jpOptions = jp.length ? [japan, fastestJP] : [];
  var affordable = nodes.filter(function (node) { return node.region && !node.high; });
  var low = names(affordable.filter(function (node) { return node.low; }));
  var normal = names(affordable.filter(function (node) { return !node.low; }));

  select(general, [fastest, "Global Fallback"].concat(jpOptions, names(nodes), "DIRECT"), qure + "Global.png");
  restricted("ChatGPT", chat, [ai].concat(chatJapan.length ? jpOptions : []), chatIcon);
  restricted("Google JP", jp, jpOptions, icons + "google-color.png");

  // 低倍率组内测速，整个低倍率组失效后才尝试普通节点。手选通用组是显式退出价格限制。
  var mediaDefault = normal.length ? mediaBackup : low.length ? cheap : "REJECT";
  select(media, [mediaDefault].concat(low, normal, general), mediaIcon);
  if (isAndroid) select("Firefox", ["DIRECT", general].concat(jpOptions, names(jp)));
  restricted(bybit, bybitPool, ["Bybit Fallback"], bybitIcon);
  select("Academic Web", ["DIRECT"].concat(jp.length ? [japan] : [], general), qure + "Scholar.png");

  probe("Global Fallback", autoPool(nodes), "https://img.icons8.com/fluency/96/shield.png");
  probe(japan, names(jpAuto), qure + "Japan.png");
  probe(ai, names(chatAuto), chatIcon);
  probe("Bybit Fallback", names(bybitAuto), bybitIcon);
  if (normal.length) probe(mediaBackup, (low.length ? [cheap] : []).concat(normal), mediaIcon);
  probe(fastest, autoPool(nodes), qure + "Auto.png", 50);
  probe(fastestJP, autoPool(jpAuto), qure + "Japan.png", 100);
  probe(cheap, low, emoji + "Coin/3D/coin_3d.png", 80);
  // @windows

  // PASS 让新连接从下一条规则继续匹配，保留原来的国内外分流。
  select("CS2", ["DIRECT", "PASS"], qure + "Game.png");
  // @endwindows

  // 仅通用与媒体组使用 Smart。三个专组继续按顺序回退。
  var smart = [];
  var apac = ["HK", "TW", "JP", "SG"];
  function isApac(node) { return apac.indexOf(node.region) !== -1; }

  // Concord 解析 policy-priority 时先按分号切分并对模式做一次反斜杠反转义，再编译正则。
  function escapePriority(name) {
    return name.replace(/[\\^$.|?*+()[\]{};:]/g, function (ch) {
      if (ch === "\\") return "\\\\\\\\";
      if (ch === ";") return "\\\\x3b";
      if (ch === ":") return "\\\\x3a";
      return "\\\\" + ch;
    });
  }

  function preferSmart(parent, name, pool, tolerance, weightOf) {
    if (!pool.length) return;
    var selector = ui.filter(function (entry) { return entry.name === parent; })[0];
    var eligible = Object.create(null);
    pool.forEach(function (node) { eligible[node.name] = true; });
    var ordered = nodes.filter(function (node) { return eligible[node.name]; });
    var tiers = [];
    var buckets = Object.create(null);
    ordered.forEach(function (node) {
      var weight = weightOf(node);
      var key = String(weight);
      if (!buckets[key]) {
        buckets[key] = [];
        tiers.push(weight);
      }
      buckets[key].push(node.name);
    });
    tiers.sort(function (a, b) { return b - a; });
    var candidates = [];
    var priorities = [];
    tiers.forEach(function (weight) {
      var list = buckets[String(weight)];
      candidates = candidates.concat(list);
      if (tiers.length > 1 && weight !== 1) {
        priorities.push("^(?:" + list.map(escapePriority).join("|") + ")$:" + weight);
      }
    });
    var entry = group(name, "smart", candidates, selector.icon);
    entry.url = "https://www.gstatic.com/generate_204";
    entry["expected-status"] = "204";
    entry.interval = 300 * (isAndroid ? 2 : 1);
    entry.timeout = 3000;
    entry["max-failed-times"] = 3;
    entry.lazy = true;
    entry.tolerance = tolerance;
    if (priorities.length) entry["policy-priority"] = priorities.join(";");
    selector.proxies.unshift(name);
    smart.push(entry);
  }

  var hasStandardRegular = nodes.some(function (node) { return !node.high && !node.download; });
  var hasStandard = nodes.some(standard);
  var hasGlobalRegular = nodes.some(function (node) { return !node.download; });
  preferSmart(general, "Global Smart", nodes, 150, function (node) {
    if (hasStandardRegular) {
      if (node.high) return node.download ? 0.05 : 0.08;
      if (node.download) return 0.15;
      return isApac(node) ? 1.15 : 1;
    }
    if (hasStandard) {
      if (node.high) return node.download ? 0.35 : 0.5;
      return isApac(node) ? 1.15 : 1;
    }
    if (hasGlobalRegular && node.download) return 0.15;
    return isApac(node) ? 1.15 : 1;
  });
  // 只在生成配置时放宽倍率。低价节点临时离线不会让高价节点进入媒体池。
  var mediaPool = affordable.length ? affordable : nodes.filter(function (node) {
    return node.region && node.high;
  });
  var hasMediaRegular = mediaPool.some(function (node) { return !node.download; });
  var hasMediaNormal = mediaPool.some(function (node) { return !node.low && !node.download; });
  preferSmart(media, "Media Smart", mediaPool, 200, function (node) {
    if (hasMediaRegular && node.download) return 0.12;
    if (hasMediaNormal && node.low) return isApac(node) ? 1.5 : 1.35;
    return isApac(node) ? 1.15 : 1;
  });
  return ui.concat(smart, fallbacks, tests);
}
