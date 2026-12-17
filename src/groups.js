// 地区先决定资格。专组按价格档排序，每档保留订阅顺序，健康状态由内核运行时判断。
function buildGroups(nodes, isAndroid) {
  var ui = [];
  var fallbacks = [];
  var tests = [];
  var japan = isAndroid ? "🇯🇵 Japan Fallback" : "Japan Fallback";
  // @android
  var korea = isAndroid ? "🇰🇷 Korea Fallback" : "Korea Fallback";
  // @endandroid
  var bybit = isAndroid ? "🇰🇷 Bybit" : "Bybit";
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
  // @android
  var kr = byPrice(nodes.filter(function (node) { return node.region === "KR"; }));
  // @endandroid
  var bybitRegions = ["KR", "TW", "MY", "VN", "TH", "PH", "ID", "AU", "NZ", "AE", "BR", "AR", "MX", "TR", "CH"];
  var bybitPool = byPrice(nodes.filter(function (node) { return bybitRegions.indexOf(node.region) !== -1; }));
  var aiOthers = nodes.filter(function (node) {
    return node.region && ["JP", "HK", "MO", "RU"].indexOf(node.region) === -1;
  });
  var chat = byPrice(jp.concat(aiOthers));
  var jpOptions = jp.length ? [japan, fastestJP] : [];
  var affordable = nodes.filter(function (node) { return node.region && !node.high; });
  var low = names(affordable.filter(function (node) { return node.low; }));
  var normal = names(affordable.filter(function (node) { return !node.low; }));

  select(general, [fastest, "Global Fallback"].concat(jpOptions, names(nodes), "DIRECT"), qure + "Global.png");
  restricted("ChatGPT", chat, [ai].concat(jpOptions), chatIcon);
  restricted("Google JP", jp, jpOptions, icons + "google-color.png");

  // 低倍率组内测速，整个低倍率组失效后才尝试普通节点。手选通用组是显式退出价格限制。
  var mediaDefault = normal.length ? mediaBackup : low.length ? cheap : "REJECT";
  select(media, [mediaDefault].concat(low, normal, general), mediaIcon);
  if (isAndroid) select("Firefox", ["DIRECT", general].concat(jpOptions, names(jp)));
  // @android
  restricted(bybit, isAndroid ? bybitPool : kr, [isAndroid ? "🇰🇷 Bybit Fallback" : korea], bybitIcon);
  // @endandroid
  // @windows
  restricted(bybit, bybitPool, [], bybitIcon);
  // @endwindows
  select("Academic Web", ["DIRECT", general].concat(names(jp.slice(0, 5))), qure + "Scholar.png");

  probe("Global Fallback", autoPool(nodes), "https://img.icons8.com/fluency/96/shield.png");
  probe(japan, names(jp), qure + "Japan.png");
  probe(ai, names(chat), chatIcon);
  // @android
  if (!isAndroid) probe(korea, names(kr), bybitIcon);
  if (isAndroid) probe("🇰🇷 Bybit Fallback", names(bybitPool), bybitIcon);
  // @endandroid
  if (normal.length) probe(mediaBackup, (low.length ? [cheap] : []).concat(normal), mediaIcon);
  probe(fastest, autoPool(nodes), qure + "Auto.png", 50);
  probe(fastestJP, autoPool(jp), qure + "Japan.png", 100);
  probe(cheap, low, emoji + "Coin/3D/coin_3d.png", 80);
  // @windows

  // Concord 的 Smart 按连接表现选路。复用专组的资格名单，但不继承回退组的价格顺序。
  var smart = [];
  function preferSmart(parent, name, pool) {
    if (!pool.length) return;
    var selector = ui.filter(function (entry) { return entry.name === parent; })[0];
    var eligible = Object.create(null);
    pool.forEach(function (node) { eligible[node.name] = true; });
    var candidates = names(nodes.filter(function (node) { return eligible[node.name]; }));
    var entry = group(name, "smart", candidates, selector.icon);
    entry.url = "https://www.gstatic.com/generate_204";
    entry["expected-status"] = "204";
    entry.interval = 300;
    entry.timeout = 3000;
    entry.lazy = true;
    entry.tolerance = 50;
    selector.proxies.unshift(name);
    smart.push(entry);
  }

  if (!isAndroid) {
    preferSmart(general, "Global Smart", nodes);
    preferSmart("ChatGPT", "ChatGPT Smart", chat);
    preferSmart("Google JP", "Google Smart", jp);
    preferSmart(bybit, "Bybit Smart", bybitPool);
    // 只在生成配置时放宽倍率。低价节点临时离线不会让高价节点进入媒体池。
    preferSmart(media, "Media Smart", affordable.length ? affordable : nodes.filter(function (node) {
      return node.region && node.high;
    }));
    return ui.concat(smart, fallbacks, tests);
  }
  // @endwindows
  return ui.concat(fallbacks, tests);
}
