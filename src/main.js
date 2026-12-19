// 保留原始代理、协议参数以及客户端管理的 TUN 等字段。
function main(config) {
  var nodes = classifyNodes(config);
  var groups = buildGroups(nodes, isAndroid);
  var rules = buildRules(isAndroid);
  var network = buildNetwork(isAndroid, rules);

  // Mihomo 的节点与策略组共享名称空间，提前给出可定位的错误。
  var groupNames = Object.create(null);
  groups.forEach(function (group) { groupNames[group.name] = true; });
  config.proxies.forEach(function (proxy) {
    if (proxy && groupNames[proxy.name]) {
      throw new Error("订阅节点与策略组重名，请先修改节点名称：" + proxy.name);
    }
  });

  config["proxy-groups"] = groups;
  config.dns = network.dns;
  config.sniffer = network.sniffer;
  config.rules = rules;
  return config;
}
