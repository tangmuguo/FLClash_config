const test = require('node:test');
const assert = require('node:assert/strict');
const { parseGame, parseSteam, parseFlClash, parseNetworkChanges, teredoMode, report, dateParts } = require('../scripts/check-cs2');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const open = (t, ip = '192.0.2.10', port = 27015) =>
  `12/18 ${t} [NetSteamConn] Opened Steam Net Connection on socket 'client' to ${ip}:${port}, connection #123 UDP invalid@${ip}:${port}`;
const close = (t, why) => `12/18 ${t} [Client] Disconnected from server: NETWORK_DISCONNECT_${why}`;

test('区分进服、同服重进、换服和超时，并关联同期 Steam', () => {
  const log = [
    '12/18 20:00:00 [CommandLine] -5eplay secret',
    open('20:00:01'),
    '12/18 20:01:08 [Networking] server @ 192.0.2.10:27015: timing out, last received 50.000000 [8.00 seconds ago]',
    close('20:01:30', 'EXITING'), open('20:02:00'), close('20:03:00', 'TIMEDOUT'),
    open('20:04:00', '192.0.2.11'),
  ].join('\n');
  const steam = parseSteam("[2026-12-18 20:01:01] ConnectionDisconnected('I/O Operation Failed')");
  const game = parseGame(log, '2026-12-18', '未确认');
  assert.equal(game.sessions.length, 3);
  assert.deepEqual(game.sessions.map(s => s.rejoin), [false, true, false]);
  const output = report(game, steam, '2026-12-18', '5E').join('\n');
  assert.match(output, /同服重连/);
  assert.match(output, /超时掉线/);
  assert.match(output, /同期 Steam/);
  assert.match(output, /最后收包 2026-12-18 20:01:00/);
  assert.match(output, /日志结束/);
  assert.doesNotMatch(output, /192\.0\.2|secret|invalid@/);
});

test('跨午夜追加的启动日志不会把两次运行间的 Steam 断开算到上一局', () => {
  const game = parseGame([
    '12/18 23:08:00 [CommandLine] -5eplay', open('23:08:37'),
    '12/18 23:43:09 [SteamNetSockets] Waited',
    '\uFEFF12/19 00:14:31 [RenderSystem] Start',
    '12/19 00:14:32 [RenderSystem] Ready',
    '12/19 00:14:32 [CommandLine] -5eplay',
    open('00:14:47').replace('12/18', '12/19'),
  ].join('\n'), '2026-12-19', '未确认');
  const steam = parseSteam("[2026-12-19 00:13:27] ConnectionDisconnected('Disconnected By Remote Host')");
  assert.doesNotMatch(report(game, steam, '2026-12-18', '5E').join('\n'), /同期 Steam/);
  assert.doesNotMatch(report(game, steam, '2026-12-19', '5E').join('\n'), /23:08:37|同期 Steam/);
  assert.match(report(game, steam, '2026-12-19', '5E').join('\n'), /00:14:47/);
});

test('启动时 Steam 未登录只标记首次进服，与后续重连和下次启动分开', () => {
  const game = parseGame([
    '12/18 20:00:00 [CommandLine] -5eplay',
    '12/18 20:00:01 [Client] CClientSteamContext init ok, logged on = 0',
    open('20:00:14'), close('20:00:16', 'KICKED'), open('20:01:00'),
    '12/18 20:01:01 [Chat] [Client] CClientSteamContext init ok, logged on = 0',
    '12/18 20:02:00 [CommandLine] -5eplay',
    '12/18 20:02:01 [Client] CClientSteamContext init ok, logged on = 1',
    open('20:02:15'),
  ].join('\n'), '2026-12-18', '未确认');
  const out = report(game, [], '2026-12-18', '5E').join('\n');
  assert.equal((out.match(/游戏初始化时 Steam/g) || []).length, 2);
  assert.match(out, /Steam 未登录 .*20:00:01/);
  assert.match(out, /Steam 已登录 .*20:02:01/);
  assert.match(out, /被踢/);
  assert.doesNotMatch(out, /超时掉线|同期 Steam/);
});

test('Teredo 只显示明确的配置状态，不泄露服务器信息，不把 offline 当成禁用', () => {
  assert.equal(teredoMode('pushd interface teredo\r\nset state type=disabled servername=private.example'), '已禁用');
  assert.equal(teredoMode('set state type=natawareclient servervirtualip=192.0.2.1'), '未禁用');
  assert.equal(teredoMode('State : offline'), '未知');
  assert.equal(teredoMode('set state type=default'), '未知');
  assert.equal(teredoMode(''), '未知');
});

test('忽略本地回环，区分被踢、长时间无操作和用户退出', () => {
  const game = parseGame([
    "12/18 19:00:00 [NetSteamConn] Opened Steam Net Connection on socket 'client' to loopback:1, UDP",
    close('19:01:00', 'LOOPDEACTIVATE'), open('19:02:00'), close('19:03:00', 'KICKED'),
    open('19:04:00'), close('19:05:00', 'DISCONNECT_BY_USER'),
    open('19:06:00'), close('19:16:00', 'KICKED_IDLE'),
  ].join('\n'), '2026-12-18', '完美');
  assert.equal(game.sessions.length, 3);
  const out = report(game, [], '2026-12-18', '完美').join('\n');
  assert.match(out, /被踢/);
  assert.match(out, /用户退出/);
  assert.match(out, /长时间无操作被服务器移出 .*19:16:00/);
  assert.doesNotMatch(out, /其他断开|超时掉线/);
});
test('跨年与无效日期', () => {
  const game = parseGame([
    "12/31 23:59:00 [NetSteamConn] Opened Steam Net Connection on socket 'client' to 192.0.2.1:1, UDP",
    '01/01 00:01:00 [Client] Disconnected from server: NETWORK_DISCONNECT_TIMEDOUT',
  ].join('\n'), '2027-01-01', '完美');
  assert.equal(game.sessions[0].day, '2026-12-31');
  assert.match(report(game, [], '2027-01-01').join('\n'), /超时掉线/);
  assert.throws(() => dateParts('2026-02-30'));
  assert.equal(parseSteam("[2026-12-18 20:00:00] ConnectionDisconnected() not auto reconnecting due to user initiated logoff").length, 0);
});
test('合并连续告警，保留独立停包并忽略聊天伪造内容', () => {
  const game = parseGame([
    open('20:00:00'),
    '12/18 20:00:20 [Chat] [Client] Disconnected from server: NETWORK_DISCONNECT_TIMEDOUT',
    '12/18 20:01:08 [Networking] server @ 192.0.2.10:27015: timing out, last received 50.000000 [8.00 seconds ago]',
    '12/18 20:01:18 [Networking] server @ 192.0.2.10:27015: timing out, last received 50.000000 [18.00 seconds ago]',
    '12/18 20:02:08 [Networking] server @ 192.0.2.10:27015: timing out, last received 110.000000 [8.00 seconds ago]',
    '12/18 20:03:08 [Networking] server @ 192.0.2.11:27015: timing out, last received 170.000000 [8.00 seconds ago]',
  ].join('\n'), '2026-12-18', '完美');
  assert.equal(game.sessions[0].warnings.length, 2);
  assert.equal(game.sessions[0].end, null);
});

test('关联开局前和局内 FlClash 网卡事件，排除结束后的事件及 Steam 主动注销', () => {
  const game = parseGame([open('20:00:00'), close('20:10:00', 'EXITING')].join('\n'), '2026-12-18', '5E');
  const steam = parseSteam([
    "[2026-12-18 19:59:59] ConnectionDisconnected('not during game')",
    '[2026-12-18 20:03:00] LogOff()',
    "[2026-12-18 20:03:01] ConnectionDisconnected('Disconnected By Remote Host')"
  ].join('\n'));
  const event = (id, t) => `<Event><System><EventID>${id}</EventID><TimeCreated SystemTime='${new Date('2026-12-18T' + t).toISOString()}'/></System></Event>`;
  const clash = parseFlClash([
    event(10000, '20:11:00'), event(10001, '20:01:22'), event(10000, '19:55:00'), event(10001, '16:11:00')
  ].join('\n'));
  const out = report(game, steam, '2026-12-18', '5E', clash).join('\n');
  assert.match(out, /19:55:00 已连接/);
  assert.match(out, /期间 FlClash 网卡事件 .*20:01:22 已断开/);
  assert.doesNotMatch(out, /20:11:00|16:11:00|同期 Steam/);
  assert.doesNotMatch(report(game, steam, '2026-12-18', '5E').join('\n'), /FlClash/);
});

test('仅关联停包前后两秒内符合字段的系统网络通知', () => {
  const event = (stamp, host = 'true', level = 'false', id = 4004) =>
    `<Event xmlns='http://schemas.microsoft.com/win/2004/08/events/event'><System><Provider Name='Microsoft-Windows-NetworkProfile'/><EventID>${id}</EventID><Version>0</Version><TimeCreated SystemTime='${stamp}'/></System><EventData><Data Name='NewInternetConnectionProfile'>false</Data><Data Name='NetworkConnectivityLevelChanged'>${level}</Data><Data Name='HostNameChanged'>${host}</Data></EventData></Event>`;
  const at = new Date('2026-12-18T20:01:00').getTime();
  const iso = offset => new Date(at + offset).toISOString();
  const changes = parseNetworkChanges([
    event(iso(-2000)), event(iso(2000)), event(iso(2001)), event(iso(0), 'false'),
    event(iso(0), 'true', 'true'), event(iso(0), 'true', 'false', 10000), event('invalid')
  ].join(''));
  assert.equal(changes.length, 3);
  const game = parseGame([
    open('20:00:00'),
    '12/18 20:01:08 [Networking] server @ 192.0.2.10:27015: timing out, last received 50.000000 [8.00 seconds ago]',
    close('20:01:30', 'TIMEDOUT')
  ].join('\n'), '2026-12-18', '5E');
  const out = report(game, [], '2026-12-18', '5E', [], changes).join('\n');
  assert.equal((out.match(/邻近系统网络变化通知/g) || []).length, 2);
  assert.doesNotMatch(out, /同期 Steam|FlClash 网卡事件 .*已断开|192\.0\.2/);
  assert.doesNotMatch(report(game, [], '2026-12-18', '5E', [], []).join('\n'), /系统网络变化通知/);
  assert.deepEqual(parseNetworkChanges(''), []);
});

test('关闭 --flclash 时不查询系统事件', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cs2-events-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const preload = path.join(root, 'preload.js');
  const marker = path.join(root, 'queried');
  const game = path.join(root, 'game.log');
  const steam = path.join(root, 'steam.log');
  fs.writeFileSync(preload, `require('node:child_process').execFileSync = () => { require('node:fs').writeFileSync(${JSON.stringify(marker)}, 'queried'); return ''; };`);
  fs.writeFileSync(game, ['12/18 20:00:00 [CommandLine] -5eplay', open('20:00:01'), close('20:01:00', 'TIMEDOUT')].join('\n'));
  fs.writeFileSync(steam, '');
  const args = ['--require', preload, require.resolve('../scripts/check-cs2'), '--date', '2026-12-18', '--5e-log', game, '--steam-log', steam];
  const output = execFileSync(process.execPath, args, { encoding: 'utf8', windowsHide: true });
  assert.equal(fs.existsSync(marker), false);
  assert.doesNotMatch(output, /系统网络变化通知|FlClash 网卡事件/);
});

test('命令行从第二个 Steam 库读取完美日志，隐藏账号和路径，日期不符时不输出旧对局', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cs2-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const library = path.join(root, 'Game Library');
  const gameDir = path.join(library, 'steamapps', 'common', 'Counter-Strike Global Offensive', 'game', 'csgo');
  fs.mkdirSync(path.join(root, 'steamapps'));
  fs.mkdirSync(gameDir, { recursive: true });
  fs.writeFileSync(path.join(root, 'steamapps', 'libraryfolders.vdf'), '"path" ' + JSON.stringify(library));
  const gameFile = path.join(gameDir, 'pwa_123456789_20261218.log');
  const contents = '\uFEFF' + open('22:00:00') + '\r\n' + close('22:01:00', 'TIMEDOUT');
  fs.writeFileSync(gameFile, contents);
  const modified = new Date('2026-12-18T22:01:00');
  fs.utimesSync(gameFile, modified, modified);
  const run = date => execFileSync(process.execPath, [
    require.resolve('../scripts/check-cs2'), '--date', date, '--steam-dir', root
  ], { encoding: 'utf8', windowsHide: true });
  const output = run('2026-12-18');
  assert.match(output, /完美 游戏日志/);
  assert.match(output, /超时掉线/);
  assert.match(output, /Steam 日志不可用/);
  assert.doesNotMatch(output, /123456789|192\.0\.2|Game Library|cs2-test-|invalid@/);
  const nextDay = run('2026-12-19');
  assert.doesNotMatch(nextDay, /超时掉线|完美 游戏日志/);
  assert.match(nextDay, /当日未发现/);
  assert.equal(fs.readFileSync(gameFile, 'utf8'), contents);
  assert.deepEqual(fs.readdirSync(gameDir), [path.basename(gameFile)]);
});
