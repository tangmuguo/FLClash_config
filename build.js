// 仅在开发机运行。生成的两个脚本不依赖 Node.js 或其他文件。
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const parts = ['nodes', 'groups', 'network', 'rules', 'main'];
const platforms = ['Windows', 'Android'];
const SCRIPT_VERSION = '1.0.0';
const REPO_URL = 'https://github.com/tangmuguo/FLClash_config';
const RAW_BASE_URL = 'https://raw.githubusercontent.com/tangmuguo/FLClash_config/main';

function bundle(platform) {
  const file = 'FlClash_Override_' + platform + '.js';
  const rawUrl = RAW_BASE_URL + '/' + file;
  const heading = [
    '// ==UserScript==',
    '// @name         FlClash 分流覆写 · ' + platform,
    '// @namespace    ' + REPO_URL,
    '// @version      ' + SCRIPT_VERSION,
    '// @author       tangmuguo',
    '// @description  FlClash ' + platform + ' 端分流覆写脚本',
    '// @url          ' + rawUrl,
    '// @updateURL    ' + rawUrl,
    '// @downloadURL  ' + rawUrl,
    '// ==/UserScript==',
    '// 由 node build.js 生成。请编辑 src/ 中的源码并重新构建。',
    'var isAndroid = ' + (platform === 'Android') + ';',
  ].join('\n');
  const body = parts.map(name => fs.readFileSync(path.join(__dirname, 'src', name + '.js'), 'utf8')
    .replace(/\r\n/g, '\n').trimEnd());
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
