// 用 FlClash 0.9.7 Pre 自带的 Concord 检查 Windows 与 Android Concord 生成结果，不启动代理服务或读取真实订阅。
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');

if (!process.argv[2]) throw new Error('请传入 FlClashCore.exe 的路径');
const core = path.resolve(process.argv[2]);
const targets = [
  ['Windows', 'FlClash_Override_Windows.js'],
  ['Android_Concord', 'FlClash_Override_Android_Concord.js'],
].map(([target, name]) => ({
  target,
  main: vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', name), 'utf8') + '\nmain', Object.create(null)),
}));
const cases = {
  '混合地区和倍率': ['JP 5x', '美国 1x', 'KR 3x', '香港 0.2x', '日本 1x'],
  '只有高倍率': ['JP 2x', '韩国 5倍'],
  '仅有低倍率': ['SG 0.2x'],
  '混合普通与下载专用节点': ['🇯🇵日本 1x', '🇺🇸美国01 | 合适下载使用-0.01倍', '🇺🇸美国 1x', '🇹🇼台湾 1x'],
  '仅含下载专用节点': ['🇯🇵日本 下载 0.01倍', '🇰🇷韩国 Download 0.1x'],
  '特殊字符与分层权重': ['🇺🇸美国01 | 合适下载使用-0.01倍', '🇭🇰香港 [IPLC] (01) *2:专线;测试\\A', '🇺🇸美国 0.5x', '🇸🇬SG+01? 1x', '🇰🇷韩国 1x'],
  'Bybit 无韩国节点': ['台湾', 'MY', '越南', '泰国', '菲律宾', '印尼', '澳大利亚', '新西兰', '阿联酋', '巴西', '阿根廷', '墨西哥', '土耳其', '瑞士'],
  '专组无候选': ['香港 1x', '澳门 1x', '俄罗斯 1x'],
  '无明确地区': ['高速 01', '日本→香港'],
};
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'flclash-concord-'));
const profile = path.join(dir, 'profile.json');
try {
  for (const { target, main } of targets) {
    for (const [label, names] of Object.entries(cases)) {
      const proxies = names.map((name, i) => ({ name, type: 'socks5', server: '127.0.0.1', port: 10000 + i }));
      fs.writeFileSync(profile, JSON.stringify(main({ mode: 'rule', proxies })));
      const output = execFileSync(core, ['-t', '-c', profile], {
        encoding: 'utf8', windowsHide: true, cwd: dir, timeout: 15000,
      });
      assert.deepEqual(JSON.parse(output).warnings, [], target + ' · ' + label + ' ' + output);
      console.log(target + ' · ' + label + ' 通过，零警告');
    }
  }
} finally {
  fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
}
