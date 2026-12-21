// 仅在开发机运行。生成的两个脚本不依赖 Node.js 或其他文件。
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const parts = ['nodes', 'groups', 'network', 'rules', 'main'];
const platforms = ['Windows', 'Android'];

function bundle(platform) {
  if (!platforms.includes(platform)) throw new Error('未知构建目标: ' + platform);
  const heading = [
    '// FlClash 0.9.7 分流覆写 · ' + platform,
    '// 由 node build.js 生成。请编辑 src/ 中的源码并重新构建。',
    'var isAndroid = ' + (platform === 'Android') + ';',
  ].join('\n');
  const directive = /^[ \t]*\/\/ @(windows|android)\n([\s\S]*?)^[ \t]*\/\/ @end\1\n/gm;
  const body = parts.map(name => {
    const result = fs.readFileSync(path.join(__dirname, 'src', name + '.js'), 'utf8')
      .replace(/\r\n/g, '\n')
      .replace(directive, (_, target, block) => target === platform.toLowerCase() ? block : '')
      .trimEnd();
    if (/^\s*\/\/ @(end)?(windows|android)\b/m.test(result)) {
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
