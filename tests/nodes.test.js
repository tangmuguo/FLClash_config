const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'nodes.js'), 'utf8');
const classify = vm.runInNewContext(src + '\nclassifyNodes');
const parse = name => classify({ proxies: [{ name, type: 'vless' }] })[0];

test('地区标记去重，中英文地名、机场码、旗帜和编号可混用', () => {
  const groups = {
    JP: ['🇯🇵 JP-01 东京', 'TYO01', 'Japan 1', '東京→大阪', 'NRT', 'JP No.2'],
    KR: ['ICN', '🇰🇷 韓國 首爾', 'KR02', 'KOR', '韩国 首尔', '서울', 'Seoul'],
    HK: ['HK-03', '香港 HKG', '🇭🇰', 'Hong-Kong'],
    MO: ['🇲🇴', 'MACAU 02', 'MFM', '澳門', 'Macao'],
    RU: ['🇷🇺 RU', '俄罗斯', '俄羅斯', 'Moscow'],
    SG: ['新加坡港口 01', 'SG 03', 'Singapore'], US: ['Los Angeles', '美国', 'SFO'],
    ID: ['印度尼西亚'], RO: ['罗马尼亚'], DE: ['法兰克福 FRA'],
  };
  for (const [region, cases] of Object.entries(groups)) {
    for (const name of cases) assert.equal(parse(name).region, region, name);
  }
});

test('地区矛盾、无法识别的出口和不完整中转信息不进入专组', () => {
  for (const name of ['高速 01', '港口', '日本→香港', '韩国入口 美国出口', '韩国→未知',
    '🇯🇵🇧🇴 Japan', '东京HK', 'JP🇷🇺', 'HK/JP', '🇰🇷-TYO', 'SG → 澳门', 'JPG CDN', 'Krypton']) {
    assert.equal(parse(name).region, '', name);
  }
});

test('倍率兼容紧凑命名、乘号、前后缀和小数，2 倍计入高价档', () => {
  for (const [name, price] of Object.entries({
    'JP01*8': 8, 'JP*5': 5, 'JP x5': 5, 'KR ×8': 8, 'HK 2xVIP': 2, 'SG 5倍消耗': 5,
    'JP-02 x 0.2': 0.2, 'US 1.9x': 1.9, '日本 0.2倍': 0.2, 'SG x0.5': 0.5, 'TW 1x': 1,
    '香港 0.1×': 0.1, 'SG 0.3x / 3x': 3, 'SG 倍率：1.5': 1.5,
  })) {
    const n = parse(name);
    assert.equal(n.multiplier, price, name);
    assert.equal(n.high, price >= 2, name);
    assert.equal(n.low, price < 1, name);
  }
  assert.ok(parse('日本 高倍率').high);
  assert.ok(parse('香港 低倍率').low);
  assert.equal(parse('SG 高倍率 0.1x').low, false);
  assert.equal(parse('SG 低倍率 8x').low, false);
});

test('版本、IP 和裸序号不当作倍率，未标价按 1 倍', () => {
  for (const name of ['JP 02', 'JP 0.1', 'KR 10.0.0.1', 'US v0.2', 'HK x86', 'TW x64']) {
    assert.equal(parse(name).multiplier, 1, name);
  }
});

test('识别中英文下载专用节点标记，不误判普通低倍率节点', () => {
  for (const name of ['🇺🇸美国01 | 合适下载使用-0.01倍', '日本 下载专线', 'US Download 01', 'SG-downloads']) {
    assert.equal(parse(name).download, true, name);
  }
  for (const name of ['🇸🇬新加坡01-0.1倍 | 电信联通推荐', '🇯🇵AWS日本01 | 电信移动联通推荐', 'US 1x']) {
    assert.equal(parse(name).download, false, name);
  }
});

test('过滤公告与非代理出站，保留有效名称和原配置', () => {
  const config = {
    proxies: [
      { name: '剩余流量 10GB' }, { name: 'Traffic: 100G' }, { name: '官网入口' },
      { name: '日本 直连', type: 'direct' }, { name: '韩国', type: 'reject' },
      { name: '日本 流量不限', type: 'anytls' }, { name: 'SG 01', type: 'hysteria2' },
    ],
  };
  const before = structuredClone(config);
  assert.deepEqual(Array.from(classify(config), x => x.name), ['日本 流量不限', 'SG 01']);
  assert.deepEqual(config, before);
});

test('输入异常明确报错，不能静默沿用原规则', () => {
  assert.throws(() => classify({ proxies: [], 'proxy-providers': { p: {} } }), /纯 proxy-providers/);
  assert.throws(() => classify({ proxies: [] }), /非空/);
  assert.throws(() => classify({ proxies: [{name:'到期时间'}] }), /没有可用节点/);
  assert.throws(() => classify({ proxies: [{name:'JP'}, {name:'JP'}] }), /重复/);
  assert.throws(() => parse(' '), /有效名称/);
  assert.throws(() => parse('DIRECT'), /保留名称/);
  assert.throws(() => parse('TAILSCALE'), /保留名称/);
  assert.throws(() => parse('REJECT-TINYGIF'), /保留名称/);
});

test('Concord 预跳过不支持的节点协议、传输、插件、加密与级联前置代理，保留合法旧版 VMess', () => {
  const config = {
    proxies: [
      { name: 'JP Tailscale', type: 'tailscale' },
      { name: 'JP Sudoku', type: 'sudoku' },
      { name: 'US KCP', type: 'vmess', network: 'mkcp' },
      { name: 'KR Restls Plugin', type: 'ss', cipher: 'aes-128-gcm', plugin: 'restls' },
      { name: 'SG Bad Cipher', type: 'ss', cipher: 'aes-192-gcm' },
      { name: 'TW Restls Opts', type: 'vless', 'restls-opts': { 'version-hint': 'tls13' } },
      { name: 'HK TLSMirror', type: 'vmess', 'tlsmirror-opts': { 'primary-key': 'k' } },
      { name: 'DE FakeTCP', type: 'hysteria', protocol: 'faketcp' },
      { name: 'FR Snell Restls', type: 'snell', 'obfs-opts': { mode: 'restls' } },
      { name: 'JP Chained', type: 'socks5', 'dialer-proxy': 'US KCP' },
      { name: 'JP Chained 2', type: 'socks5', 'dialer-proxy': 'JP Chained' },
      { name: 'JP Valid VMess', type: 'vmess', alterId: 2, 'restls-opts': {} },
      { name: 'US Valid Trojan', type: 'trojan', 'ss-opts': { enabled: false, method: 'aes-192-gcm' } },
    ],
  };
  assert.deepEqual(Array.from(classify(config), x => x.name), ['JP Valid VMess', 'US Valid Trojan']);
  assert.throws(() => classify({ proxies: [{ name: 'Only Unsupported', type: 'tailscale' }] }), /没有可用节点/);
});
