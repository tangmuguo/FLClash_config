// 只读检查 CS2、5E、完美与 Steam 日志。报告不输出原始日志。
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

function localDate(d = new Date()) {
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
}

function read(file) {
  if (!file) return null;
  try { return fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''); } catch { return null; }
}

function exists(file) {
  try { return fs.statSync(file).isFile(); } catch { return false; }
}

function windowsQuery(tool, args, maxBuffer = 1024 * 1024) {
  return execFileSync(path.join(process.env.SystemRoot, 'System32', tool), args, {
    encoding: 'utf8', windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'], timeout: 5000, maxBuffer
  });
}

function discoverSteam() {
  const candidates = [];
  if (process.platform === 'win32') {
    try {
      const out = windowsQuery('reg.exe', ['query', 'HKCU\\Software\\Valve\\Steam', '/v', 'SteamPath']);
      const match = out.match(/REG_SZ\s+(.+)/);
      if (match) candidates.push(match[1].trim());
    } catch { /* 使用默认安装位置 */ }
  }
  if (process.env['ProgramFiles(x86)']) candidates.push(path.join(process.env['ProgramFiles(x86)'], 'Steam'));
  if (process.env.ProgramFiles) candidates.push(path.join(process.env.ProgramFiles, 'Steam'));
  if (process.platform === 'win32') {
    // 注册表不可读或 Steam 为便携安装时，检查常见位置。
    for (const drive of ['C:', 'D:', 'E:', 'F:']) candidates.push(drive + '\\Steam');
  }
  return candidates.find(p => exists(path.join(p, 'steam.exe')) || exists(path.join(p, 'steamapps', 'libraryfolders.vdf')));
}

function libraries(steam) {
  if (!steam) return [];
  const vdf = read(path.join(steam, 'steamapps', 'libraryfolders.vdf')) || '';
  const roots = [steam];
  for (const m of vdf.matchAll(/"path"\s*"((?:\\.|[^"])*)"/gi)) roots.push(m[1].replace(/\\\\/g, '\\'));
  return [...new Set(roots.map(p => process.platform === 'win32' ? path.normalize(p).toLowerCase() : p))];
}

function dateParts(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || localDate(new Date(date + 'T12:00:00')) !== date) {
    throw Error('日期格式应为有效的 YYYY-MM-DD');
  }
  return date.split('-').map(Number);
}

// 游戏行只有月日，以文件最后修改日为上限，处理跨年写入的日志。
function parseGame(text, date, platform) {
  const [year, month, dayOfMonth] = dateParts(date);
  const sessions = [];
  let current = null, detected = platform, lines = 0, steamInit = null;
  for (let line of text.split(/\r?\n/)) {
    // CS2 追加新一轮启动日志时会写入 BOM，时间早于 [CommandLine]。
    // 上次未正常退出时，不能把启动间隔内的 Steam 和系统事件计入上一局。
    if (/^\uFEFF\d\d\/\d\d /.test(line)) {
      current = null;
      detected = platform;
      steamInit = null;
      line = line.slice(1);
    }
    const m = line.match(/^(\d\d)\/(\d\d) (\d\d):(\d\d):(\d\d)/);
    if (!m) continue;
    const [, mm, dd, hh, mi, ss] = m.map(Number);
    if (mm < 1 || mm > 12 || dd < 1 || dd > 31 || hh > 23 || mi > 59 || ss > 59) continue;
    const y = mm * 100 + dd > month * 100 + dayOfMonth ? year - 1 : year;
    const body = line.slice(m[0].length);
    const stamp = new Date(y, mm - 1, dd, hh, mi, ss);
    if (stamp.getMonth() + 1 !== mm) continue;
    const time = stamp.getTime();
    const day = localDate(stamp);
    lines++;
    if (/^ \[CommandLine\]/.test(body)) {
      current = null;
      steamInit = null;
      if (platform !== '完美') detected = /(?:^|\s)-5eplay(?:\s|$)/i.test(body) ? '5E' : '未确认';
      continue;
    }
    const init = body.match(/^ \[Client\] CClientSteamContext init ok, logged on = ([01])\b/);
    if (init) steamInit = { time, online: init[1] === '1' };
    const open = body.match(/^ \[NetSteamConn\] Opened Steam Net Connection on socket 'client' to (\d+\.\d+\.\d+\.\d+):(\d+).*\bUDP\b/i);
    if (open) {
      const key = open[1] + ':' + open[2];
      const last = sessions.at(-1);
      const rejoin = last?.key === key && last.platform === detected && localDate(new Date(last.lastTime)) === day;
      current = { key, time, lastTime: time, day, platform: detected, end: null, warnings: [], reason: null, rejoin, steamInit };
      // 初始化时的状态只标在该次启动的首次进服，不能用于判断之后的重连。
      steamInit = null;
      sessions.push(current);
      continue;
    }
    if (/^ \[NetSteamConn\] Opened Steam Net Connection on socket 'client' to loopback/i.test(body)) { current = null; continue; }
    if (!current) continue;
    current.lastTime = time;
    const warn = body.match(/^ \[Networking\] server @ (\S+): timing out, last received ([\d.]+) \[(\d+(?:\.\d+)?) seconds ago\]/i);
    if (warn && warn[1] === current.key) {
      // 同一次停包会反复报警，游戏记录的最后收包时刻不变。
      const previous = current.warnings.at(-1);
      if (previous?.received !== warn[2]) {
        current.warnings.push({ time, received: warn[2], seconds: Number(warn[3]) });
      }
    }
    const close = body.match(/^ \[Client\] (?:Disconnected|Disconnecting) from server: (NETWORK_DISCONNECT_[A-Z_]+)/);
    if (close) {
      const reason = close[1].replace('NETWORK_DISCONNECT_', '');
      current.end = time; current.reason = reason;
      current = null;
    }
  }
  return { sessions, lines };
}

function parseSteam(text) {
  const events = [];
  let logoff = -Infinity;
  for (const line of text.split(/\r?\n/)) {
    const stamp = line.match(/^\[(\d{4}-\d\d-\d\d) (\d\d:\d\d:\d\d)\]/);
    if (!stamp) continue;
    const at = new Date(stamp[1] + 'T' + stamp[2]).getTime();
    if (/\bLogOff\(\)|\bAsyncDisconnect\(/.test(line)) logoff = at;
    if (!line.includes("ConnectionDisconnected('") || /user initiated/i.test(line)) continue;
    if (Number.isFinite(at) && !(at >= logoff && at - logoff <= 5000)) events.push({ time: at });
  }
  return events;
}

// 系统只返回 FlClash 的网络连接和断开事件。事件为 UTC，输出时转为游戏日志的本地时间。
function parseFlClash(xml) {
  const events = [];
  for (const entry of xml.split('</Event>')) {
    const id = entry.match(/<EventID>(1000[01])<\/EventID>/);
    const stamp = entry.match(/<TimeCreated\s+SystemTime=["']([^"']+)["']/);
    if (!id || !stamp) continue;
    const time = Date.parse(stamp[1]);
    if (Number.isFinite(time)) events.push({ time, connected: id[1] === '10000' });
  }
  return events.sort((a, b) => a.time - b.time);
}

function readFlClash(date) {
  // 兼顾打到次日的对局。保留开局前的事件，无法读取时照常分析游戏日志。
  const until = new Date(date + 'T00:00:00');
  until.setDate(until.getDate() + 2);
  const query = "*[System[(EventID=10000 or EventID=10001) and TimeCreated[@SystemTime<'" +
    until.toISOString() + "']] and EventData[Data[@Name='Description']='FlClash']]";
  try {
    return parseFlClash(windowsQuery('wevtutil.exe', [
      'qe', 'Microsoft-Windows-NetworkProfile/Operational', '/q:' + query, '/f:xml', '/rd:true', '/c:256'
    ]));
  } catch { return null; }
}

// 4004 是系统网络变化通知，不能据此确定具体网卡或变化原因。
function parseNetworkChanges(xml) {
  const events = [];
  for (const entry of xml.split('</Event>')) {
    const id = entry.match(/<EventID(?:\s[^>]*)?>(\d+)<\/EventID>/);
    const stamp = entry.match(/<TimeCreated\s+SystemTime=["']([^"']+)["']/);
    if (id?.[1] !== '4004' || !stamp) continue;
    const fields = new Map();
    for (const m of entry.matchAll(/<Data\s+Name=["']([^"']+)["'][^>]*>\s*([^<]*?)\s*<\/Data>/g)) {
      fields.set(m[1], m[2].toLowerCase());
    }
    const time = Date.parse(stamp[1]);
    if (Number.isFinite(time) && fields.get('HostNameChanged') === 'true' &&
        fields.get('NetworkConnectivityLevelChanged') === 'false') events.push({ time });
  }
  return events.sort((a, b) => a.time - b.time);
}

function readNetworkChanges(date) {
  // 分日单独查询，避免高频通知挤占 FlClash 网卡连接历史。
  try {
    const events = [];
    for (let day = -1; day <= 1; day++) {
      const since = new Date(date + 'T00:00:00');
      since.setDate(since.getDate() + day);
      const until = new Date(since);
      until.setDate(until.getDate() + 1);
      const query = "*[System[EventID=4004 and TimeCreated[@SystemTime>='" + since.toISOString() +
        "' and @SystemTime<'" + until.toISOString() + "']]]";
      events.push(...parseNetworkChanges(windowsQuery('wevtutil.exe', [
        'qe', 'Microsoft-Windows-NetworkProfile/Operational', '/q:' + query, '/f:xml', '/rd:true'
      ], 16 * 1024 * 1024)));
    }
    return events.sort((a, b) => a.time - b.time);
  } catch { return null; }
}

function teredoMode(dump) {
  // netsh dump 的命令字段不随界面语言变化。绝不输出服务器、映射或完整配置。
  const type = dump.match(/^\s*set state\s+type=(\w+)\b/im)?.[1].toLowerCase();
  if (type === 'disabled') return '已禁用';
  if (['client', 'enterpriseclient', 'natawareclient', 'server'].includes(type)) return '未禁用';
  return '未知';
}

function readTeredoMode() {
  try {
    return teredoMode(windowsQuery('netsh.exe', ['interface', 'teredo', 'dump']));
  } catch { return '未知'; }
}

function formatTime(t) {
  const d = new Date(t);
  return localDate(d) + ' ' + [d.getHours(), d.getMinutes(), d.getSeconds()].map(n => String(n).padStart(2, '0')).join(':');
}

function report(game, steam, date, platform, clash, networkChanges) {
  const out = [];
  const names = new Map();
  for (const s of game.sessions) {
    if (!names.has(s.key)) names.set(s.key, names.size + 1);
    if (platform && s.platform !== platform) continue;
    if (date < s.day || date > localDate(new Date(s.lastTime))) continue;
    out.push(`  ${formatTime(s.time)}  连接服务器 ${names.get(s.key)}${s.rejoin ? '（同服重连）' : ''}`);
    if (s.steamInit) {
      out.push(`    游戏初始化时 Steam ${s.steamInit.online ? '已登录' : '未登录'}  ${formatTime(s.steamInit.time)}`);
    }
    if (clash) {
      const state = e => formatTime(e.time) + (e.connected ? ' 已连接' : ' 已断开');
      const before = clash.filter(e => e.time <= s.time).at(-1);
      out.push('    开始前最近的 FlClash 网卡事件  ' + (before ? state(before) : '未知'));
      for (const e of clash) {
        if (e.time > s.time && e.time < s.lastTime + 1000) out.push('    期间 FlClash 网卡事件  ' + state(e));
      }
    }
    for (const w of s.warnings) {
      const lastReceived = w.time - w.seconds * 1000;
      const estimate = formatTime(w.time - Math.round(w.seconds) * 1000);
      out.push(`    停包告警 ${formatTime(w.time)}，已约 ${w.seconds.toFixed(1)} 秒，推算最后收包 ${estimate}`);
      for (const e of networkChanges || []) {
        if (Math.abs(e.time - lastReceived) <= 2000) {
          out.push('    邻近系统网络变化通知 ' + formatTime(e.time) + '（原因未知）');
        }
      }
    }
    const label = {
      TIMEDOUT: '超时掉线', EXITING: '退出', DISCONNECT_BY_USER: '用户退出',
      KICKED: '被踢', KICKED_IDLE: '因长时间无操作被服务器移出', LOOPDEACTIVATE: '本地回环结束'
    }[s.reason] || (s.reason ? '其他断开' : '日志结束或缺少断开记录');
    out.push(`    ${label}${s.end ? ' ' + formatTime(s.end) : ''}`);
    const related = steam.filter(e => e.time >= s.time && e.time <= (s.end || s.lastTime));
    if (related.length) out.push('    同期 Steam 连接断开 ' + related.map(e => formatTime(e.time)).join('、'));
  }
  return out;
}

function main(args) {
  const opts = { date: localDate() };
  const keys = { '--date': 'date', '--steam-dir': 'steamDir', '--csgo-dir': 'csgoDir', '--5e-log': 'five', '--pwa-log': 'pwa', '--steam-log': 'steamLog' };
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--help') {
      console.log('node scripts/check-cs2.js [--date YYYY-MM-DD] [--flclash] [--steam-dir DIR] [--csgo-dir DIR] [--5e-log FILE] [--pwa-log FILE] [--steam-log FILE]');
      console.log('默认查今天。加 --flclash 会核对当前 Teredo 配置、FlClash 网卡事件和停包附近的系统网络变化通知。');
      return;
    }
    if (args[i] === '--flclash') { opts.flclash = true; continue; }
    if (!Object.hasOwn(keys, args[i]) || !args[i + 1] || args[i + 1].startsWith('--')) throw Error('参数无效，请使用 --help');
    opts[keys[args[i]]] = args[++i];
  }
  dateParts(opts.date);
  const needSteam = !opts.steamLog || !(opts.csgoDir || opts.five || opts.pwa);
  const steamDir = opts.steamDir || (needSteam && discoverSteam());
  const steamText = read(opts.steamLog || (steamDir && path.join(steamDir, 'logs', 'connection_log.txt')));
  const steam = steamText === null ? [] : parseSteam(steamText);
  const fiveFiles = opts.five ? [opts.five] : [];
  const pwaFiles = opts.pwa ? [opts.pwa] : [];
  if (!opts.five && !opts.pwa) {
    const dirs = opts.csgoDir ? [opts.csgoDir] : libraries(steamDir).map(p =>
      path.join(p, 'steamapps', 'common', 'Counter-Strike Global Offensive', 'game', 'csgo'));
    const previous = new Date(opts.date + 'T12:00:00');
    previous.setDate(previous.getDate() - 1);
    const dates = [opts.date, localDate(previous)].map(d => d.replace(/-/g, '') + '.log');
    for (const dir of dirs) {
      const five = path.join(dir, 'clientconsole.log');
      if (exists(five)) fiveFiles.push(five);
      try {
        for (const file of fs.readdirSync(dir)) {
          if (/^pwa_.*_\d{8}\.log$/i.test(file) && dates.some(d => file.toLowerCase().endsWith(d))) {
            pwaFiles.push(path.join(dir, file));
          }
        }
      } catch { /* 此游戏库可能没有安装 CS2 */ }
    }
  }
  console.log('CS2 赛后网络检查 ' + opts.date);
  if (opts.flclash) console.log('当前 Windows Teredo 配置  ' + readTeredoMode() + '（仅表示检查时的设置）');
  if (steamText === null) console.log('Steam 日志不可用，无法关联在线断开。');
  const clash = opts.flclash ? readFlClash(opts.date) : undefined;
  if (clash === null) console.log('无法读取 Windows 的 FlClash 网络事件，已跳过该项。');
  const networkChanges = opts.flclash ? readNetworkChanges(opts.date) : undefined;
  if (networkChanges === null) console.log('无法读取 Windows 的系统网络变化通知，已跳过该项。');
  let found = false, shown = false;
  for (const [platform, files] of [['5E', fiveFiles], ['完美', pwaFiles]]) {
    for (const file of files) {
      const content = read(file);
      if (content === null) {
        console.log(platform + ' 日志无法读取。');
        continue;
      }
      found = true;
      let reference = opts.date;
      try { reference = localDate(fs.statSync(file).mtime); } catch { /* 使用所选日期 */ }
      const parsed = parseGame(content, reference, platform === '完美' ? '完美' : '未确认');
      if (!parsed.lines) {
        console.log(platform + ' 日志格式无法识别。');
        continue;
      }
      const platforms = platform === '完美' ? ['完美'] : ['5E', '未确认'];
      for (const label of platforms) {
        const rows = report(parsed, steam, opts.date, label, clash, networkChanges);
        if (!rows.length) continue;
        shown = true;
        console.log(label === '未确认' ? '未确认平台的游戏日志' : label + ' 游戏日志');
        console.log(rows.join('\n'));
      }
    }
  }
  if (!found) console.log('未找到游戏日志，请使用 --csgo-dir 或单独指定日志。');
  else if (!shown) console.log('当日未发现可识别的远程 UDP 连接记录。');
  console.log('游戏日志年份参考文件修改日期推断。检查跨午夜对局可用 --date 指定日期。');
  console.log('仅依据日志判断。无告警无法证明完整对局、回合、TUN 状态、路由或掉线根因。');
}
if (require.main === module) {
  try { main(process.argv.slice(2)); } catch (e) { console.error(e.message); process.exitCode = 1; }
}
module.exports = { parseGame, parseSteam, parseFlClash, parseNetworkChanges, teredoMode, report, dateParts };
