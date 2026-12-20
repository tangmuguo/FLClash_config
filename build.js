// 仅在开发机运行。生成的三个脚本不依赖 Node.js 或其他文件。
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const parts = ['nodes', 'groups', 'network', 'rules', 'main'];
const targets = {
  Windows: {
    title: 'Windows',
    isAndroid: false,
    tags: new Set(['windows', 'concord']),
  },
  Android: {
    title: 'Android',
    isAndroid: true,
    tags: new Set(['android', 'mihomo']),
  },
  Android_Concord: {
    title: 'Android (Concord)',
    isAndroid: true,
    tags: new Set(['android', 'concord']),
  },
};
const platforms = Object.keys(targets);

function bundle(platform) {
  const spec = targets[platform];
  if (!spec) throw new Error('未知构建目标: ' + platform);
  const heading = [
    '// FlClash 分流覆写 · ' + spec.title,
    '// 由 node build.js 生成。请编辑 src/ 中的源码并重新构建。',
    'var isAndroid = ' + spec.isAndroid + ';',
  ].join('\n');
  const directive = /^[ \t]*\/\/ @(windows|android|concord|mihomo)\n([\s\S]*?)^[ \t]*\/\/ @end\1\n/gm;
  const body = parts.map(name => {
    let result = fs.readFileSync(path.join(__dirname, 'src', name + '.js'), 'utf8')
      .replace(/\r\n/g, '\n').trimEnd();
    // 仅将对应平台与内核的代码块写入独立脚本，避免 Mihomo 版引入 Concord 专用组。
    let prev;
    do {
      prev = result;
      result = result.replace(directive, (_, target, block) => spec.tags.has(target) ? block : '');
    } while (result !== prev);
    if (/^\s*\/\/ @(end)?(windows|android|concord|mihomo)\b/m.test(result)) {
      throw new Error(name + ' 平台标记未配对');
    }
    return result;
  });
  return [heading, ...body].join('\n\n') + '\n';
}

function build(check) {
  const scripts = platforms.map(platform => {
    const file = 'FlClash_Override_' + platform + '.js';
    const source = bundle(platform);
    new vm.Script(source, { filename: file });
    return { file, source };
  });
  for (const { file, source } of scripts) {
    const destination = path.join(__dirname, file);
    if (check) {
      if (!fs.existsSync(destination) || fs.readFileSync(destination, 'utf8').replace(/\r\n/g, '\n') !== source) {
        console.error(file + ' 与源码不一致，请运行 node build.js');
        process.exitCode = 1;
      }
    } else {
      fs.writeFileSync(destination, source);
      console.log('已生成 ' + file);
    }
  }
}

if (require.main === module) build(process.argv.includes('--check'));
module.exports = { bundle };
