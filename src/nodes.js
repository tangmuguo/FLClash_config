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
  // @mihomo
  var builtin = /^(?:DIRECT|REJECT|REJECT-DROP|PASS|PASS-RULE|COMPATIBLE|GLOBAL)$/i;
  // @endmihomo
  // @concord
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
  // @endconcord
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
    // @concord
    if (isConcordUnsupported(proxy)) {
      quarantined[name] = true;
      return;
    }
    if (typeof proxy["dialer-proxy"] === "string" && proxy["dialer-proxy"].trim()) {
      dialers[name] = proxy["dialer-proxy"].trim();
    }
    // @endconcord
    var price = priceOf(name);
    nodes.push({
      name: name, region: regionOf(name), multiplier: price.multiplier,
      high: price.high, low: price.low, download: download.test(name)
    });
  });
  // @concord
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
  // @endconcord
  if (!nodes.length) throw new Error("内联 proxies 中没有可用节点，请检查订阅。");
  return nodes;
}
