const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

test('Android Bybit 回退覆盖指定地区，排除其他和未知地区', () => {
  const main = vm.runInNewContext(fs.readFileSync('FlClash_Override_Android.js', 'utf8') + '\nmain');
  const allowed = ['韩国 *5', '台湾', '马来西亚', '越南', '泰国', '菲律宾', '印尼', '澳大利亚', '新西兰', '阿联酋', '巴西', '阿根廷', '墨西哥', '土耳其', '瑞士'];
  const nodes = [...allowed, '日本', '美国', '未知'];
  const result = main({ proxies: nodes.map(name => ({ name, type: 'socks5', server: '127.0.0.1', port: 1080 })) });
  const groups = new Map(result['proxy-groups'].map(group => [group.name, group]));
  const fallback = groups.get('🇰🇷 Bybit Fallback');
  assert.deepEqual(Array.from(fallback.proxies), [...allowed.slice(1), allowed[0]]);
  assert.deepEqual(Array.from(groups.get('🇰🇷 Bybit').proxies), [fallback.name, ...allowed.slice(1), allowed[0], 'REJECT']);
  const empty = main({ proxies: [{ name: '日本', type: 'socks5', server: '127.0.0.1', port: 1080 }] });
  assert.deepEqual(Array.from(empty['proxy-groups'].find(group => group.name === '🇰🇷 Bybit').proxies), ['REJECT']);
});
