// FlClash 0.9.7 分流覆写 · Windows
// 由 node build.js 生成。请编辑 src/ 中的源码并重新构建。
var isAndroid = false;

// 只解析订阅给出的名称。英文字母按完整单词匹配，中文先取最长地名。
function makeRegionParser() {
  var aliases = {
    JP: "JPN|日本|日区|日區|东京|東京|大阪|京都|埼玉|名古屋|福冈|福岡|札幌|横滨|橫濱|横浜|千叶|千葉|JAPAN|TOKYO|OSAKA|KYOTO|NAGOYA|FUKUOKA|SAPPORO|YOKOHAMA|TYO|NRT|HND|KIX",
    KR: "KOR|韩国|韓國|首尔|首爾|釜山|仁川|한국|서울|KOREA|SEOUL|BUSAN|INCHEON|ICN|GMP|PUS",
    HK: "香港|HONG KONG|HONGKONG|HKG",
    MO: "澳门|澳門|MACAU|MACAO|MFM|MAC",
    RU: "RUS|俄罗斯|俄羅斯|莫斯科|圣彼得堡|聖彼得堡|RUSSIA|MOSCOW|MOW|SVO",
    SG: "SGP|新加坡|狮城|獅城|SINGAPORE|SIN",
    US: "USA|U S A|美国|美國|美西|美东|美東|洛杉矶|洛杉磯|西雅图|西雅圖|纽约|紐約|圣何塞|旧金山|舊金山|UNITED STATES|AMERICA|NEW YORK|LOS ANGELES|SAN FRANCISCO|SAN JOSE|SEATTLE|DALLAS|CHICAGO|LAX|SFO|SEA|JFK|IAD|ORD",
    TW: "TWN|台湾|臺灣|台灣|台北|臺北|TAIWAN|TAIPEI|TPE|KHH",
    CN: "CHN|中国|中國|大陆|大陸|内地|內地|CHINA|PRC|PEK|PVG|SZX",
    GB: "GBR|UK|英国|英國|伦敦|倫敦|UNITED KINGDOM|GREAT BRITAIN|ENGLAND|LONDON|MANCHESTER|LHR",
    DE: "DEU|德国|德國|法兰克福|法蘭克福|柏林|GERMANY|FRANKFURT|BERLIN|MUNICH|FRA",
    FR: "法国|法國|巴黎|FRANCE|PARIS|CDG",
    NL: "NLD|荷兰|荷蘭|阿姆斯特丹|NETHERLANDS|AMSTERDAM|HOLLAND|AMS",
    AU: "AUS|澳大利亚|澳大利亞|澳洲|悉尼|墨尔本|墨爾本|AUSTRALIA|SYDNEY|MELBOURNE|SYD|MEL",
    CA: "加拿大|多伦多|多倫多|温哥华|溫哥華|CANADA|TORONTO|VANCOUVER|YYZ|YVR",
    NZ: "NZL|新西兰|新西蘭|奥克兰|奧克蘭|NEW ZEALAND|AUCKLAND|AKL",
    TH: "THA|泰国|泰國|曼谷|THAILAND|BANGKOK|BKK",
    VN: "VNM|越南|河内|河內|胡志明|VIETNAM|HANOI|HAN|SGN",
    MY: "MYS|马来西亚|馬來西亞|吉隆坡|MALAYSIA|KUALA LUMPUR|KUL",
    ID: "IDN|印度尼西亚|印度尼西亞|印尼|雅加达|雅加達|INDONESIA|JAKARTA|CGK",
    IN: "IND|印度|新德里|孟买|孟買|INDIA|MUMBAI|DELHI|BOM|DEL",
    PH: "PHL|菲律宾|菲律賓|马尼拉|馬尼拉|PHILIPPINES|MANILA|MNL",
    TR: "TUR|土耳其|伊斯坦布尔|伊斯坦堡|TURKEY|ISTANBUL|IST",
    AE: "UAE|阿联酋|阿聯酋|迪拜|杜拜|DUBAI|DXB",
    CH: "CHE|瑞士|苏黎世|蘇黎世|SWITZERLAND|ZURICH|ZRH",
    IT: "ITA|意大利|義大利|罗马|羅馬|米兰|米蘭|ITALY|ROME|MILAN",
    RO: "ROU|罗马尼亚|羅馬尼亞|ROMANIA",
    ES: "ESP|西班牙|马德里|馬德里|SPAIN|MADRID|BARCELONA",
    SE: "SWE|瑞典|斯德哥尔摩|斯德哥爾摩|SWEDEN|STOCKHOLM",
    NO: "NOR|挪威|NORWAY|OSLO",
    DK: "DNK|丹麦|丹麥|DENMARK", FI: "FIN|芬兰|芬蘭|FINLAND",
    BE: "BEL|比利时|比利時|BELGIUM", AT: "AUT|奥地利|奧地利|AUSTRIA",
    IE: "IRL|爱尔兰|愛爾蘭|IRELAND", PL: "POL|波兰|波蘭|POLAND",
    UA: "UKR|乌克兰|烏克蘭|UKRAINE", CZ: "CZE|捷克|CZECHIA",
    ZA: "ZAF|南非|SOUTH AFRICA", BR: "BRA|巴西|BRAZIL|SAO PAULO",
    MX: "MEX|墨西哥|MEXICO", AR: "ARG|阿根廷|ARGENTINA",
    IL: "ISR|以色列|ISRAEL", EG: "EGY|埃及|EGYPT",
    PK: "PAK|巴基斯坦|PAKISTAN", BD: "BGD|孟加拉|BANGLADESH",
    KH: "KHM|柬埔寨|CAMBODIA", LA: "LAO|老挝|寮國|LAOS",
    MM: "MMR|缅甸|緬甸|MYANMAR", KZ: "KAZ|哈萨克斯坦|哈薩克斯坦|KAZAKHSTAN",
    UZ: "UZB|乌兹别克斯坦|烏茲別克斯坦|UZBEKISTAN", QA: "QAT|卡塔尔|卡達|QATAR",
    BH: "BHR|巴林|BAHRAIN", SA: "SAU|沙特|SAUDI ARABIA",
    KW: "KWT|科威特|KUWAIT", GR: "GRC|希腊|希臘|GREECE", IS: "ISL|冰岛|冰島|ICELAND"
  };
  var locations = Object.create(null);
  var phrases = [];
  Object.keys(aliases).forEach(function (code) {
    // No. 01 等常见编号不能作为地区证据。
    if (["NO", "IS", "IN"].indexOf(code) === -1) locations[code] = code;
    aliases[code].split("|").forEach(function (word) {
      locations[word] = code;
      if (!/^[A-Z]+$/.test(word)) phrases.push(word);
    });
  });
  phrases.sort(function (a, b) { return b.length - a.length; });
  var tokens = new RegExp(phrases.map(function (word) {
    return word.indexOf(" ") === -1 ? word : word + "(?![A-Z])";
  }).join("|") + "|[A-Z]+", "g");

  function extract(part) {
    var region = "";
    var conflict = false;
    function record(code) {
      if (region && code !== region) conflict = true;
      region = code;
    }
    // 两个区域指示符组成旗帜，未收录的旗帜也参与冲突判断。
    part.replace(/\ud83c([\udde6-\uddff])\ud83c([\udde6-\uddff])/g, function (_, a, b) {
      var code = String.fromCharCode(a.charCodeAt(0) - 0xdde6 + 65, b.charCodeAt(0) - 0xdde6 + 65);
      if (aliases[code]) record(code);
      else conflict = true;
      return "";
    });
    var words = part.toUpperCase().replace(/[._\s-]+/g, " ").match(tokens) || [];
    words.forEach(function (word) {
      if (locations[word]) record(locations[word]);
    });
    return conflict ? "" : region;
  }

  return function (name) {
    var legs = name.split(/(?:[-=]+>|→|⇒|➡|➜)/);
    var code = extract(legs[0]);
    for (var i = 1; i < legs.length; i++) {
      if (extract(legs[i]) !== code) return "";
    }
    return code;
  };
}

var regionOf = makeRegionParser();

function priceOf(name) {
  // 明确标注才识别，避免将序号、IP、版本号当作价格。冲突时取较高倍率。
  var value = null;
  function read(pattern) {
    var match;
    while ((match = pattern.exec(name))) {
      var n = Number(match[1]);
      if (isFinite(n) && (value === null || n > value)) value = n;
    }
  }
  read(/(?:[*＊×]|倍率\s*[:：]?)\s*(\d+(?:\.\d+)?)(?![\d.])/ig);
  read(/(?:^|[^a-z0-9.])x\s*(?!(?:32|64|86)\b)(\d+(?:\.\d+)?)(?![\d.])/ig);
  read(/(?:^|[^a-z0-9.])(\d+(?:\.\d+)?)\s*(?:倍|[x×](?!\s*\d)(?=vip|$|[^a-z0-9]))/ig);
  var high = /高倍|倍率高/.test(name) || value >= 2;
  var low = !high && (value === null ? /低倍|倍率低/.test(name) : value < 1);
  return { multiplier: value === null && !high && !low ? 1 : value, high: high, low: low };
}

function classifyNodes(config) {
  if (!config || !Array.isArray(config.proxies) || !config.proxies.length) {
    if (config && config["proxy-providers"] && Object.keys(config["proxy-providers"]).length) {
      throw new Error("不支持纯 proxy-providers 订阅，请提供包含内联 proxies 的配置。");
    }
    throw new Error("配置中缺少非空的 proxies 节点列表。");
  }

  var info = /剩余|流量(?:用量|信息|包|重置|剩余|已用|[:：])|到期|重置|套餐|官网|网址|订阅|已用|总共|失联|不限时|有效期|过期|交流群|通知群|(?:^|[^a-z])(?:expires?|expired|traffic|remaining|reset|subscription|quota|renewal)(?:$|[^a-z])/i;
  var download = /下载|(?:^|[^a-z])downloads?(?:$|[^a-z])/i;
  var builtin = /^(?:DIRECT|REJECT|REJECT-(?:DROP|NO-DROP|TINYGIF|IMG|DICT|ARRAY|200|VIDEO)|PASS|PASS-RULE|COMPATIBLE|GLOBAL|TAILSCALE)$/i;
  var supportedTypes = /^(?:ss|vmess|vless|trojan|hysteria2|tuic|anytls|socks5|http|wireguard|masque|openvpn|hysteria|ssr|snell|mieru|ssh|shadowquic|gost-relay|naive|easytier)$/i;
  var unsupportedSsCiphers = /^(?:aes-192-(?:gcm|ccm)|x?chacha8-ietf-poly1305|rabbit128-poly1305|aegis-(?:128l|256)|aez-384|deoxys-ii-256-128|lea-(?:128|192|256)-gcm|ascon128a?|2022-blake3-aes-(?:128|256)-ccm)$/i;

  function hasOption(box, keys) {
    if (!box || typeof box !== "object") return false;
    for (var k = 0; k < keys.length; k++) {
      var val = box[keys[k]];
      if (typeof val === "string" ? val.trim() : val) return true;
    }
    return false;
  }

  function isConcordUnsupported(proxy) {
    if (proxy.type !== undefined) {
      if (typeof proxy.type !== "string" || !supportedTypes.test(proxy.type.trim())) return true;
    }
    var kind = typeof proxy.type === "string" ? proxy.type.trim().toLowerCase() : "";
    if (typeof proxy.network === "string" && /^(?:mkcp|kcp|mekya)$/i.test(proxy.network.trim())) return true;
    if (kind === "ss") {
      if (typeof proxy.plugin === "string" && /^(?:restls|kcptun)$/i.test(proxy.plugin.trim())) return true;
      if (typeof proxy.cipher === "string" && unsupportedSsCiphers.test(proxy.cipher.trim())) return true;
    }
    if (kind === "trojan" && proxy["ss-opts"] && proxy["ss-opts"].enabled &&
        typeof proxy["ss-opts"].method === "string" &&
        /^(?:aes-192-(?:gcm|ccm)|x?chacha8-ietf-poly1305)$/i.test(proxy["ss-opts"].method.trim())) {
      return true;
    }
    if (/^(?:vmess|vless|trojan|anytls)$/.test(kind)) {
      if (hasOption(proxy["restls-opts"], ["password", "version-hint", "restls-script"])) return true;
      var down = proxy["xhttp-opts"] && proxy["xhttp-opts"]["download-settings"];
      if (down && hasOption(down["restls-opts"], ["password", "version-hint", "restls-script"])) return true;
      if (kind === "vmess" && hasOption(proxy["tlsmirror-opts"], ["primary-key"])) return true;
    }
    if (kind === "hysteria" && typeof proxy.protocol === "string" && /^faketcp$/i.test(proxy.protocol.trim())) return true;
    if (kind === "snell" && proxy["obfs-opts"] && typeof proxy["obfs-opts"].mode === "string" &&
        /^restls$/i.test(proxy["obfs-opts"].mode.trim())) {
      return true;
    }
    return false;
  }
  var quarantined = Object.create(null);
  var dialers = Object.create(null);
  var seen = Object.create(null);
  var nodes = [];
  config.proxies.forEach(function (proxy, i) {
    if (!proxy || typeof proxy.name !== "string" || !proxy.name.trim()) {
      throw new Error("第 " + (i + 1) + " 个代理缺少有效名称。");
    }
    var name = proxy.name;
    if (seen[name]) throw new Error("代理节点名称重复：" + name);
    seen[name] = true;
    if (builtin.test(name.trim())) throw new Error("代理节点使用了内核保留名称：" + name);
    if (info.test(name) || /^(direct|reject|reject-drop|pass|pass-rule|dns|rematch)$/i.test(proxy.type)) return;
    if (isConcordUnsupported(proxy)) {
      quarantined[name] = true;
      return;
    }
    if (typeof proxy["dialer-proxy"] === "string" && proxy["dialer-proxy"].trim()) {
      dialers[name] = proxy["dialer-proxy"].trim();
    }
    var price = priceOf(name);
    nodes.push({
      name: name, region: regionOf(name), multiplier: price.multiplier,
      high: price.high, low: price.low, download: download.test(name)
    });
  });
  var dropped = true;
  while (dropped) {
    dropped = false;
    nodes = nodes.filter(function (node) {
      if (dialers[node.name] && quarantined[dialers[node.name]]) {
        quarantined[node.name] = true;
        dropped = true;
        return false;
      }
      return true;
    });
  }
  if (!nodes.length) throw new Error("内联 proxies 中没有可用节点，请检查订阅。");
  return nodes;
}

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

  // PASS 让新连接从下一条规则继续匹配，保留原来的国内外分流。
  select("CS2", ["DIRECT", "PASS"], qure + "Game.png");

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

// DNS 按原规则顺序匹配完整域名、后缀和 GeoSite，避免通用分类抢先命中。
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
    "+.126.net",
    "+.stun.*.*.*.*",
    "+.stun.*.*.*.*.*",
    "*.mcdn.bilivideo.cn"
  ]);
  fakeIpFilter = fakeIpFilter.concat([
    "+.stun.playstation.net",
    "xbox.*.*.microsoft.com",
    "*.*.xboxlive.com",
    "WORKGROUP"
  ]);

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

  // 0.9.7 的远程订阅限制会保留 dns.listen。重建 DNS，避免继承订阅的监听端口。
  var dns = {
    enable: true,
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

// 通用分流规则，保持 ES5 语法以兼容 FlClash 脚本运行时。
function buildRules(isAndroid) {
  var android = isAndroid === true;
  var googlePolicy = "Google JP";
  var bybitPolicy = "Bybit";
  var rules = [];

  // 每一条专组规则自动附加同条件的 UDP 阻断，避免遗漏新增域名或进程。
  function addRule(condition, policy, option) {
    var extra = option ? "," + option : "";
    rules.push(condition + "," + policy + extra);
    if (policy === googlePolicy || policy === "ChatGPT" || policy === bybitPolicy) {
      rules.push("AND,((NETWORK,udp),(" + condition + extra + ")),REJECT");
    }
  }

  function addConditions(conditions, policy, option) {
    conditions.forEach(function (condition) { addRule(condition, policy, option); });
  }

  function addDirectConditions(conditions) {
    addConditions(conditions, "DIRECT");
  }

  // 机场订阅更新域名置顶直连，防止节点故障时无法同步订阅。
  if (!android) {
    addConditions(["DOMAIN-SUFFIX,internetdownloadmanager.com", "DOMAIN-SUFFIX,tonec.com"], "REJECT");
  }
  addDirectConditions([
    "DOMAIN-SUFFIX,750bet.shop",
    "DOMAIN-SUFFIX,pqjc.site",
    "DOMAIN-SUFFIX,0b96e976-9ec3-44c0-aa2b-30bf8b0792ea.com"
  ]);

  // 局域网、回环、运营商内网与校园网优先于后续业务和进程规则。
  addDirectConditions([
    "GEOSITE,private",
    "DOMAIN-SUFFIX,ustb.edu.cn",
    "DOMAIN-SUFFIX,ustb.cn",
    "DOMAIN-SUFFIX,edu.cn"
  ]);
  addConditions([
    "IP-CIDR,127.0.0.0/8", "IP-CIDR,10.0.0.0/8", "IP-CIDR,172.16.0.0/12",
    "IP-CIDR,192.168.0.0/16", "IP-CIDR,100.64.0.0/10", "IP-CIDR,169.254.0.0/16",
    "IP-CIDR,224.0.0.0/4", "IP-CIDR6,::1/128", "IP-CIDR6,fc00::/7", "IP-CIDR6,fe80::/10",
    "IP-CIDR,202.204.48.0/20", "IP-CIDR6,2001:da8::/32"
  ], "DIRECT", "no-resolve");

  // 游戏与平台在业务分类之前共用开关。5E 的 Steam 辅助程序按目录限定，保留 Steam 自身的分流。
  if (!android) {
    addConditions([
      "PROCESS-NAME,cs2.exe",
      "PROCESS-NAME,5EClient.exe",
      "PROCESS-NAME,Bucky64.exe",
      "PROCESS-PATH-REGEX,(?i)[\\\\/]vibran[\\\\/](steamlauncher|steamnet_check)\\.exe$",
      "PROCESS-NAME,完美世界竞技平台.exe",
      "PROCESS-NAME,pwautil.exe",
      "PROCESS-NAME,pwautil64.exe",
      "PROCESS-NAME,WmgpOptimizer.exe",
      "PROCESS-NAME,WmgpOptimizer_x64.exe"
    ], "CS2");
  }

  // 国产大模型域名直连。
  addDirectConditions([
    "GEOSITE,deepseek",
    "DOMAIN-SUFFIX,deepseek.com",
    "DOMAIN-SUFFIX,qianwen.com",
    "DOMAIN-SUFFIX,qianwenai.com",
    "DOMAIN-SUFFIX,kimi.com",
    "DOMAIN-SUFFIX,moonshot.cn",
    "DOMAIN-SUFFIX,doubao.com"
  ]);

  // Discord 上传域名属于 googleapis.com，必须先于 Google 通配后缀。
  addRule(
    "DOMAIN,discord-attachments-uploads-prd.storage.googleapis.com",
    "Media (Except YouTube)"
  );

  // Google 业务优先于进程兜底，Google Scholar 也先于通用学术分类。
  addConditions([
    "DOMAIN,payments.google.com",
    "DOMAIN,wallet.google.com",
    "DOMAIN,pay.google.com",
    "DOMAIN-SUFFIX,payments.googleapis.com",
    "DOMAIN,tokenized.play.google.com",
    "DOMAIN-SUFFIX,antigravity.google",
    "DOMAIN-SUFFIX,antigravity-unleash.goog",
    "DOMAIN-KEYWORD,cloudcode-pa",
    "DOMAIN-KEYWORD,alkalimakersuite-pa",
    "DOMAIN-SUFFIX,ai.google.dev",
    "DOMAIN-SUFFIX,ai.google",
    "DOMAIN-SUFFIX,gemini.google",
    "DOMAIN-SUFFIX,deepmind.google",
    "DOMAIN-SUFFIX,deepmind.com",
    "DOMAIN-SUFFIX,aistudio.google.com",
    "DOMAIN-SUFFIX,makersuite.google.com",
    "DOMAIN,generativelanguage.googleapis.com",
    "DOMAIN,proactivebackend-pa.googleapis.com",
    "DOMAIN-SUFFIX,gemini.google.com",
    "DOMAIN-SUFFIX,bard.google.com",
    "DOMAIN-SUFFIX,notebooklm.google.com",
    "DOMAIN-SUFFIX,notebooklm.google",
    "DOMAIN,jules.google.com",
    "DOMAIN-SUFFIX,labs.google",
    "GEOSITE,google-gemini",
    "DOMAIN,scholar.google.com",
    "DOMAIN,scholar.google.com.hk",
    "DOMAIN-SUFFIX,scholar.googleusercontent.com",
    "GEOSITE,youtube",
    "DOMAIN-SUFFIX,googlevideo.com",
    "DOMAIN-SUFFIX,youtube.com",
    "DOMAIN-SUFFIX,ytimg.com",
    "DOMAIN-SUFFIX,youtu.be",
    "DOMAIN-SUFFIX,google.co.jp",
    "DOMAIN-SUFFIX,google.com",
    "DOMAIN-SUFFIX,googleapis.com",
    "DOMAIN-SUFFIX,gstatic.com",
    "DOMAIN-SUFFIX,googleusercontent.com",
    "DOMAIN-SUFFIX,ggpht.com",
    "DOMAIN-SUFFIX,1e100.net",
    "DOMAIN-SUFFIX,gmail.com",
    "DOMAIN-SUFFIX,googlemail.com",
    "DOMAIN-SUFFIX,googleapis.cn",
    "DOMAIN-SUFFIX,gstatic.cn",
    "DOMAIN-SUFFIX,recaptcha.net",
    "DOMAIN-SUFFIX,gvt1.com",
    "DOMAIN-SUFFIX,gvt2.com",
    "DOMAIN-SUFFIX,gvt3.com",
    "DOMAIN-SUFFIX,g.co",
    "DOMAIN-SUFFIX,goo.gl",
    "DOMAIN-SUFFIX,xn--ngstr-lra8j.com",
    "GEOSITE,google"
  ], googlePolicy);

  // Bybit 固定进入专用策略组。
  addConditions([
    "GEOSITE,bybit",
    "DOMAIN-SUFFIX,bybit.com",
    "DOMAIN-SUFFIX,bytick.com",
    "DOMAIN-SUFFIX,bycsi.com"
  ], bybitPolicy);

  // 安卓端保留 Firefox 专组，默认策略由组配置设为 DIRECT。
  if (android) {
    addConditions([
      "DOMAIN-SUFFIX,firefox.com",
      "DOMAIN-SUFFIX,mozilla.org",
      "DOMAIN-SUFFIX,mozilla.com",
      "DOMAIN-SUFFIX,mozilla.net",
      "DOMAIN-SUFFIX,firefoxusercontent.com",
      "DOMAIN-SUFFIX,mozgcp.net",
      "DOMAIN-SUFFIX,mozaws.net",
      "DOMAIN-SUFFIX,mozit.cloud",
      "DOMAIN-SUFFIX,mozmail.com",
      "DOMAIN-SUFFIX,mozilla.ai",
      "DOMAIN-SUFFIX,getpocket.com",
      "GEOSITE,mozilla"
    ], "Firefox");
  }

  // ChatGPT 域名规则优先于 Windows 进程兜底。
  addConditions([
    "GEOSITE,openai",
    "DOMAIN-SUFFIX,chatgpt.com",
    "DOMAIN-SUFFIX,chat.com",
    "DOMAIN-SUFFIX,openai.com",
    "DOMAIN-SUFFIX,oaistatic.com",
    "DOMAIN-SUFFIX,oaiusercontent.com",
    "DOMAIN-SUFFIX,openaiapi-site.azureedge.net",
    "DOMAIN-SUFFIX,client-api.arkoselabs.com",
    "DOMAIN-SUFFIX,events.statsigapi.net",
    "DOMAIN-SUFFIX,featuregates.org",
    "DOMAIN-SUFFIX,livekit.cloud",
    "DOMAIN-SUFFIX,sora.com"
  ], "ChatGPT");

  // 学术网站和图书馆域名均先于进程兜底，Google Scholar 已由上方优先接管。
  addConditions([
    "DOMAIN-SUFFIX,z-library.sk",
    "DOMAIN-SUFFIX,1lib.sk",
    "DOMAIN-SUFFIX,singlelogin.re",
    "DOMAIN-KEYWORD,z-lib",
    "DOMAIN-KEYWORD,sci-hub"
  ], "Everything Else");

  addDirectConditions([
    "GEOSITE,category-scholar-cn",
    "DOMAIN-SUFFIX,cnki.net",
    "DOMAIN-SUFFIX,wanfangdata.com.cn",
    "DOMAIN-SUFFIX,cqvip.com"
  ]);

  addConditions([
    "DOMAIN-SUFFIX,nature.com",
    "DOMAIN-SUFFIX,springernature.com",
    "DOMAIN-SUFFIX,springer.com",
    "DOMAIN-SUFFIX,rsc.org",
    "DOMAIN-SUFFIX,sciencedirect.com",
    "DOMAIN-SUFFIX,elsevier.com",
    "DOMAIN-SUFFIX,els-cdn.com",
    "DOMAIN-SUFFIX,wiley.com",
    "DOMAIN-SUFFIX,acs.org",
    "DOMAIN-SUFFIX,ieee.org",
    "DOMAIN-SUFFIX,science.org",
    "DOMAIN-SUFFIX,cell.com",
    "DOMAIN-SUFFIX,tandfonline.com",
    "DOMAIN-SUFFIX,mdpi.com",
    "DOMAIN-SUFFIX,iop.org",
    "DOMAIN-SUFFIX,aip.org",
    "DOMAIN-SUFFIX,aps.org",
    "DOMAIN-SUFFIX,oup.com",
    "DOMAIN-SUFFIX,cambridge.org",
    "DOMAIN-SUFFIX,webofscience.com",
    "DOMAIN-SUFFIX,clarivate.com",
    "DOMAIN-SUFFIX,endnote.com",
    "DOMAIN-SUFFIX,arxiv.org",
    "DOMAIN-SUFFIX,researchgate.net",
    "GEOSITE,category-scholar-!cn"
  ], "Academic Web");

  // 国内常用站点和 CDN 先于通用分流与 Windows 进程规则。
  addDirectConditions([
    "DOMAIN-SUFFIX,gewulab.com",
    "DOMAIN-SUFFIX,chaoxing.com",
    "DOMAIN-SUFFIX,xuetangx.com",
    "DOMAIN-SUFFIX,icourse163.org",
    "DOMAIN-SUFFIX,jinshuju.net",
    "DOMAIN-SUFFIX,goofish.com",
    "DOMAIN-SUFFIX,xiaohongshu.com",
    "DOMAIN-SUFFIX,xhscdn.com",
    "DOMAIN-SUFFIX,bilibili.com",
    "DOMAIN-SUFFIX,hdslb.com",
    "DOMAIN-SUFFIX,bilivideo.com",
    "DOMAIN-SUFFIX,biliapi.net",
    "DOMAIN-SUFFIX,aliyun.com",
    "DOMAIN-SUFFIX,aliyuncs.com",
    "DOMAIN-SUFFIX,doh.pub",
    "DOMAIN-SUFFIX,alidns.com",
    "GEOSITE,bilibili",
    "GEOSITE,microsoft@cn",
    "DOMAIN-SUFFIX,bilivideo.cn",
    "GEOSITE,steam@cn"
  ]);
  if (!android) {
    addDirectConditions([
      "GEOSITE,apple-cn",
      "DOMAIN-SUFFIX,windowsupdate.com",
      "DOMAIN-SUFFIX,delivery.mp.microsoft.com"
    ]);
  }

  // 媒体域名先于进程兜底。
  addConditions([
    "GEOSITE,netflix",
    "DOMAIN-SUFFIX,netflix.com",
    "DOMAIN-SUFFIX,netflix.net",
    "DOMAIN-SUFFIX,nflxvideo.net",
    "DOMAIN-SUFFIX,nflximg.net",
    "DOMAIN-SUFFIX,nflximg.com",
    "DOMAIN-SUFFIX,nflxext.com",
    "DOMAIN-SUFFIX,nflxso.net",
    "GEOSITE,twitter",
    "DOMAIN-SUFFIX,x.com",
    "DOMAIN-SUFFIX,twitter.com",
    "DOMAIN-SUFFIX,twimg.com",
    "DOMAIN-SUFFIX,t.co",
    "GEOSITE,telegram",
    "DOMAIN-SUFFIX,t.me",
    "DOMAIN-SUFFIX,telegram.org",
    "DOMAIN-SUFFIX,telegram.me",
    "DOMAIN-SUFFIX,tdesktop.com",
    "DOMAIN-SUFFIX,telegra.ph",
    "DOMAIN-SUFFIX,telesco.pe",
    "GEOSITE,instagram",
    "DOMAIN-SUFFIX,instagram.com",
    "DOMAIN-SUFFIX,cdninstagram.com",
    "DOMAIN-SUFFIX,instagr.am",
    "DOMAIN-SUFFIX,fbcdn.net",
    "GEOSITE,discord",
    "DOMAIN-SUFFIX,discord.com",
    "DOMAIN-SUFFIX,discord.gg",
    "DOMAIN-SUFFIX,discord.media",
    "DOMAIN-SUFFIX,discordapp.com",
    "DOMAIN-SUFFIX,discordapp.net",
    "GEOSITE,reddit",
    "DOMAIN-SUFFIX,reddit.com",
    "DOMAIN-SUFFIX,redd.it",
    "DOMAIN-SUFFIX,redditmedia.com",
    "DOMAIN-SUFFIX,redditstatic.com"
  ], "Media (Except YouTube)");

  // GitHub 属于明确业务分类，优先于 Codex 进程规则。
  addRule("GEOSITE,github", "Everything Else");

  // 先按域名区分国内外。避免较早的通用 IP 规则触发本地 DNS 解析。
  addRule("GEOSITE,geolocation-!cn", "Everything Else");
  addRule("GEOSITE,cn", "DIRECT");

  // 地理 IP 数据含 google 与 telegram 分类。保留 no-resolve 避免额外解析。
  addRule("GEOIP,telegram", "Media (Except YouTube)", "no-resolve");
  addRule("GEOIP,google", googlePolicy, "no-resolve");

  // Windows 进程规则只作为未命中明确业务分类时的兜底。
  if (!android) {
    addConditions([
      "PROCESS-NAME,Typeless.exe",
      "PROCESS-NAME,Weixin.exe",
      "PROCESS-NAME,WeChat.exe",
      "PROCESS-NAME,WeChatAppEx.exe",
      "PROCESS-NAME,WXWork.exe",
      "PROCESS-NAME,QQ.exe",
      "PROCESS-NAME,GameViewer.exe",
      "PROCESS-NAME,GameViewerServer.exe",
      "PROCESS-NAME,GameViewerService.exe",
      "PROCESS-NAME,ToDesk.exe",
      "PROCESS-NAME,ToDesk_Service.exe",
      "PROCESS-NAME,localsend_app.exe",
      "PROCESS-NAME,BaiduNetdisk.exe",
      "PROCESS-NAME,aDrive.exe",
      "PROCESS-NAME,quark.exe",
      "PROCESS-NAME,wps.exe",
      "PROCESS-NAME,wpscloudsvr.exe",
      "PROCESS-NAME,wemeetapp.exe",
      "PROCESS-NAME,HuyaClient.exe",
      "PROCESS-NAME,HuyaSvc.exe",
      "PROCESS-NAME,哔哩哔哩.exe"
    ], "DIRECT");

    addConditions([
      "PROCESS-PATH-REGEX,(?i)[\\\\/]antigravity[\\\\/]resources[\\\\/]bin[\\\\/](language_server|agy-desktop-rtc|agy-desktop-helper)\\.exe$",
      "PROCESS-NAME,Antigravity.exe"
    ], googlePolicy);

    addConditions([
      "PROCESS-NAME,ChatGPT.exe",
      "PROCESS-NAME,chatgpt-desktop.exe",
      "PROCESS-NAME,codex.exe",
      "PROCESS-NAME,codex-code-mode-host.exe",
      "PROCESS-NAME,codex-voice-host.exe"
    ], "ChatGPT");

    addConditions([
      "PROCESS-NAME,Z-Library.exe"
    ], "Everything Else");

    addConditions([
      "PROCESS-NAME,Telegram.exe",
      "PROCESS-NAME,Discord.exe"
    ], "Media (Except YouTube)");
  }

  // 国内 IP 作为最后的解析兜底，避免它提前触发大批域名解析。
  addRule("GEOIP,CN", "DIRECT");

  // 未分类 UDP 先尝试通用出口。若其不支持 UDP，再明确拒绝。
  rules.push("NETWORK,udp,Everything Else");
  rules.push("NETWORK,udp,REJECT");
  rules.push("MATCH,Everything Else");

  return rules;
}

// 保留原始代理、协议参数以及客户端管理的 TUN 等字段。
function main(config) {
  var nodes = classifyNodes(config);
  var groups = buildGroups(nodes, isAndroid);
  var rules = buildRules(isAndroid);
  var network = buildNetwork(isAndroid, rules);

  // 节点与策略组共享名称空间，提前给出可定位的错误。
  var groupNames = Object.create(null);
  groups.forEach(function (group) { groupNames[group.name] = true; });
  config.proxies.forEach(function (proxy) {
    if (proxy && groupNames[proxy.name]) {
      throw new Error("订阅节点与策略组重名，请先修改节点名称：" + proxy.name);
    }
  });

  config["proxy-groups"] = groups;
  config.dns = network.dns;
  config.sniffer = network.sniffer;
  config.rules = rules;
  return config;
}
