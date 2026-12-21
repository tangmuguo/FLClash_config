const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { bundle } = require('../build');

const builtin = new Set(['DIRECT', 'REJECT', 'PASS']);
const media = 'Media (Except YouTube)';
const bybitExtras = ['TW', 'MY', 'VN', 'TH', 'PH', 'ID', 'AU', 'NZ', 'AE', 'BR', 'AR', 'MX', 'TR', 'CH'];
const sample = [
  ['韩国 *5', 'KR'], ['JP 01 5倍', 'JP'], ['香港 0.2x', 'HK'], ['SG 1x', 'SG'],
  ['日本东京 02', 'JP'], ['KR 1x', 'KR'], ['俄罗斯 01', 'RU'], ['澳门', 'MO'],
  ['高速 01', ''], ['日本→香港', ''],
];

function profile(names) {
  return {
    proxies: names.map((name, i) => ({ name, type: 'socks5', server: '127.0.0.1', port: 10000 + i })),
    tun: { enable: false }, mode: 'rule', 'find-process-mode': 'strict',
    rules: ['MATCH,DIRECT'], 'proxy-groups': [{ name: '原组', type: 'select', proxies: ['DIRECT'] }],
  };
}

function index(config) {
  return new Map(config['proxy-groups'].map(g => [g.name, g]));
}

// 沿手动、自动、嵌套组的所有出口验证，不仅检查当前首选。
function checkGraph(config) {
  const groups = index(config);
  assert.equal(groups.size, config['proxy-groups'].length);
  const names = new Set(config.proxies.map(p => p.name));
  const cache = new Map();
  function leaves(key, visiting = new Set()) {
    if (cache.has(key)) return cache.get(key);
    if (builtin.has(key) || names.has(key)) return new Set([key]);
    assert.ok(!visiting.has(key), '策略组循环 ' + key);
    const g = groups.get(key);
    assert.ok(g, '引用不存在 ' + key);
    assert.ok(g.proxies.length > 0, '空策略组 ' + key);
    assert.equal(g.proxies.length, new Set(g.proxies).size);
    visiting.add(key);
    const result = new Set();
    for (const child of g.proxies) for (const v of leaves(child, visiting)) result.add(v);
    visiting.delete(key);
    cache.set(key, result);
    return result;
  }
  for (const name of groups.keys()) leaves(name);
  for (const rule of config.rules) {
    const target = rule.replace(/,no-resolve$/, '').split(',').at(-1);
    assert.ok(builtin.has(target) || groups.has(target), rule);
  }
  for (const servers of Object.values(config.dns['nameserver-policy'])) {
    if (!Array.isArray(servers)) continue;
    for (const server of servers) {
      const target = decodeURIComponent(server.split('#')[1] || '');
      assert.ok(target === 'DIRECT' || groups.has(target), 'DNS 引用不存在 ' + server);
    }
  }
  return leaves;
}

for (const platform of ['Windows', 'Android']) {
  const mobile = platform === 'Android';
  const file = path.join(__dirname, '..', 'FlClash_Override_' + platform + '.js');
  const code = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const main = vm.runInNewContext(code + '\nmain', Object.create(null));
  const run = input => JSON.parse(JSON.stringify(main(input)));
  const bybit = 'Bybit';
  const strict = {
    'Google JP': region => region === 'JP',
    ChatGPT: region => ['JP', 'SG', 'KR'].includes(region), // sample 中的合格地区
    [bybit]: region => region === 'KR' || bybitExtras.includes(region),
  };

  test(platform + ' 代理域名的两个 DoH 上游均指向原策略组，缺少专组候选时仍保持限制', () => {
    const cfg = run(profile(['未知节点']));
    const policy = cfg.dns['nameserver-policy'];
    const groups = index(cfg);
    for (const name of Object.keys(strict)) assert.deepEqual(groups.get(name).proxies, ['REJECT']);
    const targets = new Set([...Object.keys(strict), media, 'Everything Else']);
    const prefix = { DOMAIN: '', 'DOMAIN-SUFFIX': '+.', GEOSITE: 'geosite:' };
    for (const rule of cfg.rules) {
      const [kind, value, target] = rule.split(',');
      if (!(kind in prefix) || !targets.has(target)) continue;
      const servers = policy[prefix[kind] + value];
      assert.ok(Array.isArray(servers), rule);
      assert.deepEqual(servers.map(url => decodeURIComponent(new URL(url).hash.slice(1))), [target, target], rule);
    }
  });

  test(platform + ' 构建一致、保留原始协议和客户端字段、二次执行不改变结果', () => {
    assert.equal(code, bundle(platform));
    const input = profile(sample.map(([name]) => name));
    input.proxies[0] = { ...input.proxies[0], type: 'hysteria2', password: 'fixture', udp: true };
    input['proxy-providers'] = { provider: { type: 'file', path: './example.yaml' } };
    const orig = structuredClone(input);
    const out = run(input);
    for (const key of ['proxies', 'tun', 'mode', 'find-process-mode', 'proxy-providers']) {
      assert.deepEqual(out[key], orig[key]);
    }
    assert.deepEqual(run(structuredClone(out)), out);
    assert.equal(index(out).has('Firefox'), mobile);
    assert.equal(index(out).has('原组'), false);
    assert.ok(out.rules.includes('GEOSITE,steam@cn,DIRECT'));
    assert.ok(out.rules.includes('DOMAIN-SUFFIX,bilivideo.cn,DIRECT'));
    if (mobile) assert.doesNotMatch(code, /language_server|WORKGROUP|xboxlive/);
    for (const group of out['proxy-groups']) {
      assert.doesNotMatch(group.name, /HK|Google JP or HK/);
      if (mobile) {
        assert.equal(group.icon !== undefined, group.name === 'ChatGPT', group.name);
      } else {
        assert.ok(group.icon, group.name);
      }
      if (group.type === 'select') continue;
      assert.equal(group['expected-status'], '204');
      assert.equal(group.timeout, 3000);
      assert.equal(group.lazy, true);
      const expectedInterval = (group.type === 'smart' || group.type === 'fallback' ? 300 : 600) * (mobile ? 2 : 1);
      assert.equal(group.interval, expectedInterval, group.name);
      if (group.type === 'smart') assert.equal(group['max-failed-times'], 3);
    }
  });

  test(platform + ' 0.9.7 先执行脚本，替换订阅 DNS 并保留由内核处理的入站和系统字段', () => {
    const input = profile(['JP 01', 'KR 01']);
    const expected = run(structuredClone(input));
    const hostFields = {
      listeners: [{ name: '订阅入站', type: 'mixed', port: 12345 }],
      ntp: { 'write-to-system': true },
    };
    const actual = run({
      ...input, ...structuredClone(hostFields),
      dns: {
        enable: true, listen: '127.0.0.1:1053', 'append-system': true, nameserver: [],
        'nameserver-policy': { '+.example.org': 'system' },
      },
      sniffer: { enable: false },
    });
    assert.deepEqual(actual, { ...expected, ...hostFields });
    assert.equal(actual.dns.listen, undefined);
    assert.equal(actual.dns['append-system'], undefined);
  });

  test(platform + ' CS2 开关的平台范围及客户端网络设置保留', () => {
    const input = profile(['未知节点 1x']);
    input.tun = { enable: true, mtu: 1500, 'auto-route': true };
    input['find-process-mode'] = 'always';
    const orig = structuredClone(input);
    const config = run(input);
    assert.deepEqual(config.tun, orig.tun);
    assert.equal(config['find-process-mode'], 'always');
    const groups = index(config);
    assert.equal(groups.has('Teredo'), false);
    for (const [name, group] of groups) {
      if (name !== 'CS2') assert.ok(!group.proxies.includes('CS2') && !group.proxies.includes('PASS'), name);
    }
    if (mobile) {
      assert.equal(groups.has('CS2'), false);
      assert.doesNotMatch(code, /cs2\.exe|5EClient|Bucky64|完美世界竞技平台|vibran|WmgpOptimizer|pwautil/i);
      return;
    }
    assert.equal(groups.get('CS2').type, 'select');
    assert.deepEqual(groups.get('CS2').proxies, ['DIRECT', 'PASS']);
    assert.deepEqual(checkGraph(config)('CS2'), new Set(['DIRECT', 'PASS']));
    assert.ok(config.rules.includes('PROCESS-NAME,cs2.exe,CS2'));
    const sanitizedPolicy = { ...config.dns['nameserver-policy'] };
    delete sanitizedPolicy['geosite:steam@cn'];
    assert.doesNotMatch(JSON.stringify([{ ...config.dns, 'nameserver-policy': sanitizedPolicy }, config.sniffer]),
      /steam|5eplay|wmpvp|pwesports|cs2\.exe|teredo|win1910/i);
  });

  test(platform + ' 顺序回退组价格档优先，ChatGPT 同档日本优先', () => {
    const groups = index(run(profile(sample.map(([name]) => name))));
    const automatic = group => groups.get(groups.get(group).proxies[0]);
    for (const name of ['Google JP', 'ChatGPT', bybit]) assert.equal(automatic(name).type, 'fallback');
    assert.deepEqual(automatic('Google JP').proxies, ['日本东京 02', 'JP 01 5倍']);
    assert.deepEqual(automatic(bybit).proxies, ['KR 1x', '韩国 *5']);
    assert.deepEqual(automatic('ChatGPT').proxies,
      ['日本东京 02', 'SG 1x', 'KR 1x', 'JP 01 5倍', '韩国 *5']);
    const onlyExpensiveJapan = index(run(profile(['JP 5倍', 'SG 1x'])));
    const firstPool = name => onlyExpensiveJapan.get(onlyExpensiveJapan.get(name).proxies[0]).proxies;
    assert.deepEqual(firstPool('Google JP'), ['JP 5倍']);
    assert.deepEqual(firstPool('ChatGPT'), ['SG 1x', 'JP 5倍']);
  });

  test(platform + ' ChatGPT 只允许可识别的官方支持地区，自动与手选一致', () => {
    const allowed = ['SG 1x', 'JP 1x', 'DE 1x', 'US 5x', 'TW 1x', 'KR 1x'];
    const blocked = ['中国大陆 1x', '香港 1x', '澳门 1x', '俄罗斯 1x',
      '乌克兰 1x', '未知 1x', '日本→香港', '日本 美国 1x'];
    const config = run(profile([...blocked, ...allowed]));
    const groups = index(config);
    const chat = groups.get('ChatGPT');
    const fallback = groups.get('ChatGPT Fallback');
    assert.equal(fallback.type, 'fallback');
    assert.deepEqual(fallback.proxies, ['JP 1x', 'SG 1x', 'DE 1x', 'TW 1x', 'KR 1x', 'US 5x']);
    assert.deepEqual(new Set(chat.proxies), new Set(['ChatGPT Fallback',
      mobile ? '🇯🇵 Japan Fallback' : 'Japan Fallback',
      mobile ? '🇯🇵⚡ Lowest Ping Auto JP' : 'Lowest Ping Auto JP', ...allowed, 'REJECT']));
    assert.deepEqual(checkGraph(config)('ChatGPT'), new Set([...allowed, 'REJECT']));
    const empty = index(run(profile(blocked)));
    assert.deepEqual(empty.get('ChatGPT').proxies, ['REJECT']);
    assert.equal(empty.has('ChatGPT Fallback'), false);
    const onlyHigh = index(run(profile(['CN 1x', 'UA 1x', '德国 5x'])));
    assert.deepEqual(onlyHigh.get('ChatGPT Fallback').proxies, ['德国 5x']);
    assert.deepEqual(onlyHigh.get('Global Smart').proxies, ['CN 1x', 'UA 1x', '德国 5x']);
    assert.deepEqual(onlyHigh.get('Media Smart').proxies, ['CN 1x', 'UA 1x']);
  });

  test(platform + ' 解析器新增地区时，未核对的地区默认不进入 ChatGPT', () => {
    const buildGroups = vm.runInNewContext(code + '\nbuildGroups', Object.create(null));
    const groups = buildGroups([{ name: '新增地区', region: 'ZZ' }], mobile);
    assert.deepEqual(Array.from(groups.find(g => g.name === 'ChatGPT').proxies), ['REJECT']);
    assert.ok(!groups.some(g => g.name === 'ChatGPT Fallback'));
  });

  test(platform + ' 媒体回退组先测速低倍率，普通节点兜底，不含高倍率', () => {
    const config = run(profile(['JP 3x', 'SG 1x', '香港 0.5x', '韩国 0.2x', '美国 1.5x', '未知 0.1x']));
    const groups = index(config);
    const backup = groups.get(groups.get(media).proxies[1]);
    assert.equal(backup.type, 'fallback');
    const low = groups.get(backup.proxies[0]);
    assert.equal(low.type, 'url-test');
    assert.deepEqual(low.proxies, ['香港 0.5x', '韩国 0.2x']);
    assert.deepEqual(backup.proxies.slice(1), ['SG 1x', '美国 1.5x']);
    assert.equal(index(run(profile(['JP 2x']))).get(media).proxies[1], 'REJECT');
  });

  test(platform + ' Bybit 支持 15 个地区，移除韩国回退且无空引用', () => {
    const blocked = ['日本', 'SG', 'HK', '高速 01', '台湾→瑞士', '印度', '瑞典', '美国', '俄罗斯'];
    for (const extra of [
      bybitExtras,
      ['台湾', '马来西亚', '越南', '泰国', '菲律宾', '印尼', '澳大利亚', '新西兰',
        '阿联酋', '巴西', '阿根廷', '墨西哥', '土耳其', '瑞士'],
      ['🇹🇼', '🇲🇾', '🇻🇳', '🇹🇭', '🇵🇭', '🇮🇩', '🇦🇺', '🇳🇿', '🇦🇪', '🇧🇷', '🇦🇷', '🇲🇽', '🇹🇷', '🇨🇭'],
    ]) {
      for (const korea of [[], ['韩国 5倍']]) {
        const names = extra.map((name, i) => name + (i % 2 ? ' 3x' : ' 1x'));
        const config = run(profile([...names, ...korea, ...blocked]));
        const groups = index(config);
        const allowed = [...names, ...korea];
        assert.deepEqual(checkGraph(config)(bybit), new Set([...allowed, 'REJECT']));
        const manual = groups.get(bybit).proxies;
        assert.deepEqual(new Set(manual.filter(n => allowed.includes(n))), new Set(allowed));
        for (const key of groups.keys()) assert.doesNotMatch(key, /🇰🇷|Korea Fallback/);
        assert.equal(manual[0], 'Bybit Fallback');
        assert.equal(manual.length, allowed.length + 2);
        assert.equal(groups.has('Bybit Smart'), false);
      }
    }
  });

  test(platform + ' Smart 仅用于通用与媒体组，分档前置排序并设置容差与权重', () => {
    const groups = index(run(profile(sample.map(([name]) => name))));
    const jpFallback = mobile ? '🇯🇵 Japan Fallback' : 'Japan Fallback';
    const fastest = mobile ? '⚡ Lowest Ping Auto' : 'Lowest Ping Auto';
    const expected = {
      'Global Smart': {
        proxies: [
          '香港 0.2x', 'SG 1x', '日本东京 02',
          'KR 1x', '俄罗斯 01', '澳门', '高速 01', '日本→香港',
          '韩国 *5', 'JP 01 5倍',
        ],
        tolerance: 150,
        priority: '^(?:香港 0\\\\.2x|SG 1x|日本东京 02)$:1.15;^(?:韩国 \\\\*5|JP 01 5倍)$:0.08',
      },
      'Media Smart': {
        proxies: ['香港 0.2x', 'SG 1x', '日本东京 02', 'KR 1x', '俄罗斯 01', '澳门'],
        tolerance: 200,
        priority: '^(?:香港 0\\\\.2x)$:1.5;^(?:SG 1x|日本东京 02)$:1.15',
      },
    };
    for (const [name, spec] of Object.entries(expected)) {
      const group = groups.get(name);
      assert.ok(group, name);
      assert.equal(group.type, 'smart');
      assert.deepEqual(group.proxies, spec.proxies);
      assert.equal(group.url, 'https://www.gstatic.com/generate_204');
      assert.equal(group.interval, mobile ? 600 : 300);
      assert.equal(group['max-failed-times'], 3);
      assert.equal(group.tolerance, spec.tolerance);
      assert.equal(group['policy-priority'], spec.priority);
    }
    for (const removed of ['Google Smart', 'ChatGPT Smart', 'Bybit Smart']) {
      assert.equal(groups.has(removed), false, removed);
    }
    for (const [name, first] of Object.entries({
      'Everything Else': 'Global Smart', 'Google JP': jpFallback,
      ChatGPT: 'ChatGPT Fallback', Bybit: 'Bybit Fallback', [media]: 'Media Smart',
    })) assert.equal(groups.get(name).proxies[0], first);
    assert.deepEqual(groups.get('Everything Else').proxies.slice(1, 3), [fastest, 'Global Fallback']);
    for (const name of [fastest, 'Global Fallback']) {
      assert.deepEqual(groups.get(name).proxies, sample.slice(2).map(([node]) => node));
    }
    assert.ok(groups.get(media).proxies.includes('Everything Else'));
    assert.deepEqual(groups.get('Academic Web').proxies, ['DIRECT', jpFallback, 'Everything Else']);
    assert.deepEqual(index(run(profile(['SG 1x']))).get('Academic Web').proxies, ['DIRECT', 'Everything Else']);

    const special = index(run(profile([
      '🇺🇸美国01 | 合适下载使用-0.01倍',
      '🇭🇰香港 [IPLC] (01) *2:专线;测试\\A',
      '🇺🇸美国 0.5x',
      '🇸🇬SG+01? 1x',
      '🇰🇷韩国 1x',
    ])));
    const globalSmart = special.get('Global Smart');
    assert.deepEqual(globalSmart.proxies, [
      '🇸🇬SG+01? 1x',
      '🇺🇸美国 0.5x',
      '🇰🇷韩国 1x',
      '🇺🇸美国01 | 合适下载使用-0.01倍',
      '🇭🇰香港 [IPLC] (01) *2:专线;测试\\A',
    ]);
    assert.equal(
      globalSmart['policy-priority'],
      '^(?:🇸🇬SG\\\\+01\\\\? 1x)$:1.15;^(?:🇺🇸美国01 \\\\| 合适下载使用-0\\\\.01倍)$:0.15;^(?:🇭🇰香港 \\\\[IPLC\\\\] \\\\(01\\\\) \\\\*2\\\\x3a专线\\\\x3b测试\\\\\\\\A)$:0.08'
    );
    const mediaSmart = special.get('Media Smart');
    assert.deepEqual(mediaSmart.proxies, [
      '🇺🇸美国 0.5x',
      '🇸🇬SG+01? 1x',
      '🇰🇷韩国 1x',
      '🇺🇸美国01 | 合适下载使用-0.01倍',
    ]);
    assert.equal(
      mediaSmart['policy-priority'],
      '^(?:🇺🇸美国 0\\\\.5x)$:1.35;^(?:🇸🇬SG\\\\+01\\\\? 1x)$:1.15;^(?:🇺🇸美国01 \\\\| 合适下载使用-0\\\\.01倍)$:0.12'
    );
    assert.equal(index(run(profile(['SG 0.2x']))).get('Global Smart')['policy-priority'], undefined);
  });

  test(platform + ' Smart 媒体价格边界与专组空池', () => {
    const jpFallback = mobile ? '🇯🇵 Japan Fallback' : 'Japan Fallback';
    const cases = [
      [['JP 2x', 'SG 3x', '未知 0.1x'], ['JP 2x', 'SG 3x']],
      [['JP 2x', 'SG 1.99x', '香港 0.2x'], ['香港 0.2x', 'SG 1.99x']],
      [['未知 0.1x', '未知 2x'], null],
    ];
    for (const [names, expected] of cases) {
      const config = run(profile(names));
      const groups = index(config);
      checkGraph(config);
      if (expected) {
        assert.deepEqual(groups.get('Media Smart').proxies, expected);
        assert.equal(groups.get(media).proxies[0], 'Media Smart');
      } else {
        assert.equal(groups.has('Media Smart'), false);
        assert.equal(groups.get(media).proxies[0], 'REJECT');
      }
    }
    const unknown = index(run(profile(['未知 1x'])));
    for (const [name, fallback] of [['Google JP', jpFallback], ['ChatGPT', 'ChatGPT Fallback'], ['Bybit', 'Bybit Fallback']]) {
      assert.equal(unknown.has(fallback), false);
      assert.deepEqual(unknown.get(name).proxies, ['REJECT']);
    }
  });

  test(platform + ' 逐一验证 255 种非空订阅组合的全部专组路径与组引用', () => {
    for (let mask = 1; mask < 256; mask++) {
      const rows = sample.slice(0, 8).filter((_, i) => mask & (1 << i)).concat(sample.slice(8));
      const config = run(profile(rows.map(([name]) => name)));
      const leaves = checkGraph(config);
      for (const [group, allow] of Object.entries(strict)) {
        const expected = rows.filter(([, r]) => allow(r)).map(([n]) => n);
        assert.deepEqual(leaves(group), new Set([...expected, 'REJECT']), group + ' mask=' + mask);
        if (!expected.length) assert.deepEqual(index(config).get(group).proxies, ['REJECT']);
      }
    }
  });

  test(platform + ' 专组自动池排除下载专用节点，手选与通用媒体保留，纯下载池兜底放行', () => {
    const mixed = run(profile([
      '🇯🇵日本 1x', '🇯🇵日本 下载 0.01倍',
      '🇺🇸美国01 | 合适下载使用-0.01倍', '🇺🇸美国 1x',
      '🇰🇷韩国 Download 0.1x', '🇹🇼台湾 1x',
    ]));
    const groups = index(mixed);
    checkGraph(mixed);
    const jpFallback = mobile ? '🇯🇵 Japan Fallback' : 'Japan Fallback';
    const jpFastest = mobile ? '🇯🇵⚡ Lowest Ping Auto JP' : 'Lowest Ping Auto JP';
    const cheap = mobile ? '💰 Low-Cost Auto' : 'Low-Cost Auto';

    assert.deepEqual(groups.get(jpFallback).proxies, ['🇯🇵日本 1x']);
    assert.deepEqual(groups.get(jpFastest).proxies, ['🇯🇵日本 1x']);
    assert.deepEqual(groups.get('ChatGPT Fallback').proxies, ['🇯🇵日本 1x', '🇺🇸美国 1x', '🇹🇼台湾 1x']);
    assert.ok(groups.get('Google JP').proxies.includes('🇯🇵日本 下载 0.01倍'));
    assert.ok(groups.get('ChatGPT').proxies.includes('🇺🇸美国01 | 合适下载使用-0.01倍'));
    assert.ok(groups.get(bybit).proxies.includes('🇰🇷韩国 Download 0.1x'));
    assert.ok(groups.get(cheap).proxies.includes('🇺🇸美国01 | 合适下载使用-0.01倍'));
    assert.deepEqual(groups.get('Bybit Fallback').proxies, ['🇹🇼台湾 1x']);
    assert.ok(groups.get('Global Smart').proxies.includes('🇺🇸美国01 | 合适下载使用-0.01倍'));
    assert.ok(groups.get('Media Smart').proxies.includes('🇺🇸美国01 | 合适下载使用-0.01倍'));

    const downloadOnly = run(profile(['🇯🇵日本 下载 0.01倍', '🇰🇷韩国 Download 0.1x']));
    const fallbackGroups = index(downloadOnly);
    checkGraph(downloadOnly);
    assert.deepEqual(fallbackGroups.get(jpFallback).proxies, ['🇯🇵日本 下载 0.01倍']);
    assert.deepEqual(fallbackGroups.get('ChatGPT Fallback').proxies, ['🇯🇵日本 下载 0.01倍', '🇰🇷韩国 Download 0.1x']);
    assert.deepEqual(fallbackGroups.get('Bybit Fallback').proxies, ['🇰🇷韩国 Download 0.1x']);
  });

  test(platform + ' 预跳过内核不支持的节点，保留原始 proxies 并让空专组干净退化', () => {
    const input = profile(['US 1x']);
    input.proxies.unshift(
      { name: 'JP Unsupported', type: 'ss', server: '127.0.0.1', port: 10099, cipher: 'aes-192-gcm', password: 'pw' },
      { name: 'KR Chained', type: 'socks5', server: '127.0.0.1', port: 10098, 'dialer-proxy': 'JP Unsupported' }
    );
    const origProxies = structuredClone(input.proxies);
    const out = run(input);
    assert.deepEqual(out.proxies, origProxies);
    const groups = index(out);
    checkGraph(out);
    assert.deepEqual(groups.get('Google JP').proxies, ['REJECT']);
    assert.deepEqual(groups.get('Bybit').proxies, ['REJECT']);
    assert.equal(groups.has(mobile ? '🇯🇵 Japan Fallback' : 'Japan Fallback'), false);
    assert.deepEqual(groups.get('Academic Web').proxies, ['DIRECT', 'Everything Else']);
    for (const group of out['proxy-groups']) {
      assert.ok(!group.proxies.includes('JP Unsupported'), group.name);
      assert.ok(!group.proxies.includes('KR Chained'), group.name);
    }
  });

  test(platform + ' 缺少内联节点或订阅节点与业务组重名时明确报错', () => {
    assert.throws(() => run({ 'proxy-providers': { p: { type: 'file' } } }), /provider/i);
    assert.throws(() => run(profile(['Google JP', 'JP 01'])), /重名/);
    assert.throws(() => run(profile(['ChatGPT', 'KR 01'])), /重名/);
    for (const name of ['Global Smart', 'Media Smart']) {
      assert.throws(() => run(profile([name, 'JP 01', 'KR 01'])), /重名/, name);
    }
    if (!mobile) assert.throws(() => run(profile(['CS2', 'JP 01', 'KR 01'])), /重名/, 'CS2');
    if (mobile) assert.throws(() => run(profile(['Firefox', 'JP 01', 'KR 01'])), /重名/, 'Firefox');
  });
}
