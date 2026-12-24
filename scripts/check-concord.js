// 用 FlClash 0.9.7 自带的 QuickJS 和 compose 检查双端脚本，不启动代理或读取真实订阅。
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

if (!process.argv[2]) throw new Error('请传入 FlClashCore.exe 的路径');
const core = path.resolve(process.argv[2]);
const targets = [
  { target: 'Windows', args: [], platformGroup: 'Academic Web' },
  { target: 'Android', args: ['--android'], platformGroup: 'Firefox' },
];
const cases = {
  '混合地区和倍率': ['JP 5x', '美国 1x', 'KR 3x', '香港 0.2x', '日本 1x'],
  '只有高倍率': ['JP 2x', '韩国 5倍'],
  '仅有低倍率': ['SG 0.2x'],
  '混合普通与下载专用节点': ['🇯🇵日本 1x', '🇺🇸美国01 | 合适下载使用-0.01倍', '🇺🇸美国 1x', '🇹🇼台湾 1x'],
  '仅含下载专用节点': ['🇯🇵日本 下载 0.01倍', '🇰🇷韩国 Download 0.1x'],
  '特殊字符与分层权重': ['🇺🇸美国01 | 合适下载使用-0.01倍', '🇭🇰香港 [IPLC] (01) *2:专线;测试\\A', '🇺🇸美国 0.5x', '🇸🇬SG+01? 1x', '🇰🇷韩国 1x'],
  'Bybit 无韩国节点': ['台湾', 'MY', '越南', '泰国', '菲律宾', '印尼', '澳大利亚', '新西兰', '阿联酋', '巴西', '阿根廷', '墨西哥', '土耳其', '瑞士'],
  '专组无候选': ['香港 1x', '澳门 1x', '俄罗斯 1x'],
  'ChatGPT 无白名单候选': ['中国大陆 1x', '乌克兰 1x', '香港 1x', '日本→香港'],
  '无明确地区': ['高速 01', '日本→香港'],
};
// -t 只返回校验结果。在客户端 patch 末尾用 Concord 的 is-not 检查合成值。
// 仅当不匹配时把测试配置的 mode 设为带字段名的无效值，让内核报告具体冲突。
function expectDns(key, expected) {
  return {
    op: 'replace', path: '/mode', value: '__check_dns_' + key.replaceAll('/', '_'),
    if: { path: '/dns/' + key, 'is-not': expected },
  };
}

const domestic = ['https://doh.pub/dns-query#DIRECT', 'https://dns.alidns.com/dns-query#DIRECT'];
const local = { '+.ustb.edu.cn': 'system', '+.ustb.cn': 'system', 'geosite:private': 'system' };
const overseas = {
  '+.chatgpt.com': 'ChatGPT', 'geosite:google': 'Google JP', 'geosite:bybit': 'Bybit',
  'geosite:netflix': 'Media (Except YouTube)', 'geosite:github': 'Everything Else',
};
const dnsChecks = [
  expectDns('enable', true),
  expectDns('nameserver', domestic),
  expectDns('direct-nameserver', domestic),
  expectDns('direct-nameserver-follow-policy', true),
  expectDns('proxy-server-nameserver', domestic),
  expectDns('default-nameserver', ['https://223.5.5.5/dns-query', 'https://223.6.6.6/dns-query']),
  expectDns('proxy-server-nameserver-policy', local),
  ...Object.keys(local).map(key => expectDns('nameserver-policy/' + key, 'system')),
  expectDns('nameserver-policy/geosite:cn', domestic),
  ...Object.entries(overseas).map(([key, group]) => expectDns('nameserver-policy/' + key,
    ['1.1.1.1', '8.8.8.8'].map(ip => 'https://' + ip + '/dns-query#' + encodeURIComponent(group)))),
  ...['listen', 'append-system', 'fallback', 'nameserver-policy/+.example.org'].map(key => expectDns(key, null)),
];
const quarantineCases = {
  '混合支持与不支持节点零连带警告': {
    proxies: [
      { name: 'JP 1x', type: 'socks5', server: '127.0.0.1', port: 10001 },
      { name: 'US KCP', type: 'vmess', server: '127.0.0.1', port: 10002, uuid: 'b831381d-6324-4d53-ad4f-8cda48b30811', cipher: 'auto', network: 'kcp' },
      { name: 'KR Chain', type: 'socks5', server: '127.0.0.1', port: 10003, 'dialer-proxy': 'US KCP' },
      { name: 'Tailscale Node', type: 'tailscale' },
    ],
    expectedQuarantined: ['US KCP', 'Tailscale Node', 'KR Chain'],
  },
  '专组仅含不支持节点时干净退化零组警告': {
    proxies: [
      { name: 'JP Unsupported', type: 'ss', server: '127.0.0.1', port: 10001, cipher: 'aes-128-gcm', password: 'pw', plugin: 'kcptun' },
      { name: 'US 1x', type: 'socks5', server: '127.0.0.1', port: 10002 },
    ],
    expectedQuarantined: ['JP Unsupported'],
  },
};
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'flclash-concord-'));
const source = path.join(dir, 'source.json');
const recipe = path.join(dir, 'recipe.json');
try {
  for (const { target, args, platformGroup } of targets) {
    const script = path.join(__dirname, '..', 'FlClash_Override_' + target + '.js');
    function check(profile, patch = []) {
      fs.writeFileSync(source, JSON.stringify({ mode: 'rule', ...profile }));
      fs.writeFileSync(recipe, JSON.stringify({
        compose: { source: { path: source, inbounds: false, system: false }, script, patch },
      }));
      const output = execFileSync(core, ['-t', ...args, '-c', recipe], {
        encoding: 'utf8', windowsHide: true, cwd: dir, timeout: 15000, stdio: 'pipe',
      });
      return JSON.parse(output).warnings;
    }
    for (const [label, names] of Object.entries(cases)) {
      const proxies = names.map((name, i) => ({ name, type: 'socks5', server: '127.0.0.1', port: 10000 + i }));
      assert.deepEqual(check({ proxies }), [], target + ' · ' + label);
      console.log(target + ' · ' + label + ' 通过，零警告');
    }

    // 模拟带有监听端口、系统上游和额外 DNS 策略的远程订阅。
    const remote = {
      proxies: [{ name: 'JP 01', type: 'socks5', server: '127.0.0.1', port: 10001 }],
      'proxy-groups': [{ name: '订阅原组', type: 'select', proxies: ['JP 01'] }],
      rules: ['MATCH,订阅原组'],
      listeners: [{ name: '订阅入站', type: 'mixed', port: 12345, proxy: '订阅原组' }],
      dns: {
        enable: true, listen: '127.0.0.1:1053', nameserver: ['system://'], 'append-system': true,
        fallback: ['8.8.8.8'], 'nameserver-policy': { '+.example.org': 'system' },
      },
    };
    const rule = { op: 'prepend', path: '/rules', value: ['DOMAIN,app-rule.example,' + platformGroup] };
    assert.deepEqual(check(remote, [rule, ...dnsChecks]), [], target + ' · 最终 DNS 检查');
    const enabled = { path: '/dns/enable', is: true };
    const appendSystem = [
      { op: 'fill', path: '/dns/nameserver', if: enabled },
      { op: 'append', path: '/dns/nameserver', value: ['system://'], if: enabled },
    ];
    const replaceServers = [{ op: 'replace', path: '/dns/nameserver', value: ['https://example.org/dns-query'] }];
    for (const patch of [appendSystem, replaceServers]) {
      // 两种冲突都能通过常规语法校验，必须由最终值检查准确捕获。
      assert.deepEqual(check(remote, [rule, ...patch]), []);
      assert.throws(() => check(remote, [rule, ...patch, ...dnsChecks]),
        err => err.status === 1 && err.stdout.includes('__check_dns_nameserver'), target + ' · 未识别 DNS 覆写');
    }
    console.log(target + ' · 最终 DNS 符合预期，已识别追加系统 DNS 和替换上游两种冲突');

    for (const [label, spec] of Object.entries(quarantineCases)) {
      const warnings = check({ proxies: spec.proxies });
      assert.ok(warnings.every(w => w.code === 'proxy_quarantined'), target + ' · ' + label + ' 出现连带组警告 ' + JSON.stringify(warnings));
      assert.deepEqual(warnings.map(w => w.subject && w.subject.name), spec.expectedQuarantined, target + ' · ' + label);
      console.log(target + ' · ' + label + ' 通过，仅保留节点隔离提示');
    }
  }
} finally {
  fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
}
