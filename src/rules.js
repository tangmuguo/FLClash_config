// 通用分流规则，保持 ES5 语法以兼容 FlClash 脚本运行时。
function buildRules(isAndroid) {
  var android = isAndroid === true;
  var googlePolicy = "Google JP";
  var bybitPolicy = "Bybit";
  var rules = [];

  // 每一条专组规则自动附加同条件的 UDP 阻断，避免遗漏新增域名或进程。
  function addRule(condition, policy, option) {
    var extra = option ? "," + option : "";
    rules.push(condition + "," + policy + extra);
    if (policy === googlePolicy || policy === "ChatGPT" || policy === bybitPolicy) {
      rules.push("AND,((NETWORK,udp),(" + condition + extra + ")),REJECT");
    }
  }

  function addConditions(conditions, policy, option) {
    conditions.forEach(function (condition) { addRule(condition, policy, option); });
  }

  function addDirectConditions(conditions) {
    addConditions(conditions, "DIRECT");
  }

  // 机场订阅更新域名置顶直连，防止节点故障时无法同步订阅。
  if (!android) {
    addConditions(["DOMAIN-SUFFIX,internetdownloadmanager.com", "DOMAIN-SUFFIX,tonec.com"], "REJECT");
  }
  addDirectConditions([
    "DOMAIN-SUFFIX,750bet.shop",
    "DOMAIN-SUFFIX,pqjc.site",
    "DOMAIN-SUFFIX,0b96e976-9ec3-44c0-aa2b-30bf8b0792ea.com"
  ]);

  // 局域网、回环、运营商内网与校园网优先于后续业务和进程规则。
  addDirectConditions([
    "GEOSITE,private",
    "DOMAIN-SUFFIX,ustb.edu.cn",
    "DOMAIN-SUFFIX,ustb.cn",
    "DOMAIN-SUFFIX,edu.cn"
  ]);
  addConditions([
    "IP-CIDR,127.0.0.0/8", "IP-CIDR,10.0.0.0/8", "IP-CIDR,172.16.0.0/12",
    "IP-CIDR,192.168.0.0/16", "IP-CIDR,100.64.0.0/10", "IP-CIDR,169.254.0.0/16",
    "IP-CIDR,224.0.0.0/4", "IP-CIDR6,::1/128", "IP-CIDR6,fc00::/7", "IP-CIDR6,fe80::/10",
    "IP-CIDR,202.204.48.0/20", "IP-CIDR6,2001:da8::/32"
  ], "DIRECT", "no-resolve");

  // @windows
  // 游戏与平台在业务分类之前共用开关。5E 的 Steam 辅助程序按目录限定，保留 Steam 自身的分流。
  if (!android) {
    addConditions([
      "PROCESS-NAME,cs2.exe",
      "PROCESS-NAME,5EClient.exe",
      "PROCESS-NAME,Bucky64.exe",
      "PROCESS-PATH-REGEX,(?i)[\\\\/]vibran[\\\\/](steamlauncher|steamnet_check)\\.exe$",
      "PROCESS-NAME,完美世界竞技平台.exe",
      "PROCESS-NAME,pwautil.exe",
      "PROCESS-NAME,pwautil64.exe",
      "PROCESS-NAME,WmgpOptimizer.exe",
      "PROCESS-NAME,WmgpOptimizer_x64.exe"
    ], "CS2");
  }

  // @endwindows
  // 国产大模型域名直连。
  addDirectConditions([
    "GEOSITE,deepseek",
    "DOMAIN-SUFFIX,deepseek.com",
    "DOMAIN-SUFFIX,qianwen.com",
    "DOMAIN-SUFFIX,qianwenai.com",
    "DOMAIN-SUFFIX,kimi.com",
    "DOMAIN-SUFFIX,moonshot.cn",
    "DOMAIN-SUFFIX,doubao.com"
  ]);

  // Discord 上传域名属于 googleapis.com，必须先于 Google 通配后缀。
  addRule(
    "DOMAIN,discord-attachments-uploads-prd.storage.googleapis.com",
    "Media (Except YouTube)"
  );

  // Google 业务优先于进程兜底，Google Scholar 也先于通用学术分类。
  addConditions([
    "DOMAIN,payments.google.com",
    "DOMAIN,wallet.google.com",
    "DOMAIN,pay.google.com",
    "DOMAIN-SUFFIX,payments.googleapis.com",
    "DOMAIN,tokenized.play.google.com",
    "DOMAIN-SUFFIX,antigravity.google",
    "DOMAIN-SUFFIX,antigravity-unleash.goog",
    "DOMAIN-KEYWORD,cloudcode-pa",
    "DOMAIN-KEYWORD,alkalimakersuite-pa",
    "DOMAIN-SUFFIX,ai.google.dev",
    "DOMAIN-SUFFIX,ai.google",
    "DOMAIN-SUFFIX,gemini.google",
    "DOMAIN-SUFFIX,deepmind.google",
    "DOMAIN-SUFFIX,deepmind.com",
    "DOMAIN-SUFFIX,aistudio.google.com",
    "DOMAIN-SUFFIX,makersuite.google.com",
    "DOMAIN,generativelanguage.googleapis.com",
    "DOMAIN,proactivebackend-pa.googleapis.com",
    "DOMAIN-SUFFIX,gemini.google.com",
    "DOMAIN-SUFFIX,bard.google.com",
    "DOMAIN-SUFFIX,notebooklm.google.com",
    "DOMAIN-SUFFIX,notebooklm.google",
    "DOMAIN,jules.google.com",
    "DOMAIN-SUFFIX,labs.google",
    "GEOSITE,google-gemini",
    "DOMAIN,scholar.google.com",
    "DOMAIN,scholar.google.com.hk",
    "DOMAIN-SUFFIX,scholar.googleusercontent.com",
    "GEOSITE,youtube",
    "DOMAIN-SUFFIX,googlevideo.com",
    "DOMAIN-SUFFIX,youtube.com",
    "DOMAIN-SUFFIX,ytimg.com",
    "DOMAIN-SUFFIX,youtu.be",
    "DOMAIN-SUFFIX,google.co.jp",
    "DOMAIN-SUFFIX,google.com",
    "DOMAIN-SUFFIX,googleapis.com",
    "DOMAIN-SUFFIX,gstatic.com",
    "DOMAIN-SUFFIX,googleusercontent.com",
    "DOMAIN-SUFFIX,ggpht.com",
    "DOMAIN-SUFFIX,1e100.net",
    "DOMAIN-SUFFIX,gmail.com",
    "DOMAIN-SUFFIX,googlemail.com",
    "DOMAIN-SUFFIX,googleapis.cn",
    "DOMAIN-SUFFIX,gstatic.cn",
    "DOMAIN-SUFFIX,recaptcha.net",
    "DOMAIN-SUFFIX,gvt1.com",
    "DOMAIN-SUFFIX,gvt2.com",
    "DOMAIN-SUFFIX,gvt3.com",
    "DOMAIN-SUFFIX,g.co",
    "DOMAIN-SUFFIX,goo.gl",
    "DOMAIN-SUFFIX,xn--ngstr-lra8j.com",
    "GEOSITE,google"
  ], googlePolicy);

  // Bybit 固定进入专用策略组。
  addConditions([
    "GEOSITE,bybit",
    "DOMAIN-SUFFIX,bybit.com",
    "DOMAIN-SUFFIX,bytick.com",
    "DOMAIN-SUFFIX,bycsi.com"
  ], bybitPolicy);

  // 安卓端保留 Firefox 专组，默认策略由组配置设为 DIRECT。
  if (android) {
    addConditions([
      "DOMAIN-SUFFIX,firefox.com",
      "DOMAIN-SUFFIX,mozilla.org",
      "DOMAIN-SUFFIX,mozilla.com",
      "DOMAIN-SUFFIX,mozilla.net",
      "DOMAIN-SUFFIX,firefoxusercontent.com",
      "DOMAIN-SUFFIX,mozgcp.net",
      "DOMAIN-SUFFIX,mozaws.net",
      "DOMAIN-SUFFIX,mozit.cloud",
      "DOMAIN-SUFFIX,mozmail.com",
      "DOMAIN-SUFFIX,mozilla.ai",
      "DOMAIN-SUFFIX,getpocket.com",
      "GEOSITE,mozilla"
    ], "Firefox");
  }

  // ChatGPT 域名规则优先于 Windows 进程兜底。
  addConditions([
    "GEOSITE,openai",
    "DOMAIN-SUFFIX,chatgpt.com",
    "DOMAIN-SUFFIX,chat.com",
    "DOMAIN-SUFFIX,openai.com",
    "DOMAIN-SUFFIX,oaistatic.com",
    "DOMAIN-SUFFIX,oaiusercontent.com",
    "DOMAIN-SUFFIX,openaiapi-site.azureedge.net",
    "DOMAIN-SUFFIX,client-api.arkoselabs.com",
    "DOMAIN-SUFFIX,events.statsigapi.net",
    "DOMAIN-SUFFIX,featuregates.org",
    "DOMAIN-SUFFIX,livekit.cloud",
    "DOMAIN-SUFFIX,sora.com"
  ], "ChatGPT");

  // 学术网站和图书馆域名均先于进程兜底，Google Scholar 已由上方优先接管。
  addConditions([
    "DOMAIN-SUFFIX,z-library.sk",
    "DOMAIN-SUFFIX,1lib.sk",
    "DOMAIN-SUFFIX,singlelogin.re",
    "DOMAIN-KEYWORD,z-lib",
    "DOMAIN-KEYWORD,sci-hub"
  ], "Everything Else");

  addDirectConditions([
    "GEOSITE,category-scholar-cn",
    "DOMAIN-SUFFIX,cnki.net",
    "DOMAIN-SUFFIX,wanfangdata.com.cn",
    "DOMAIN-SUFFIX,cqvip.com"
  ]);

  addConditions([
    "DOMAIN-SUFFIX,nature.com",
    "DOMAIN-SUFFIX,springernature.com",
    "DOMAIN-SUFFIX,springer.com",
    "DOMAIN-SUFFIX,rsc.org",
    "DOMAIN-SUFFIX,sciencedirect.com",
    "DOMAIN-SUFFIX,elsevier.com",
    "DOMAIN-SUFFIX,els-cdn.com",
    "DOMAIN-SUFFIX,wiley.com",
    "DOMAIN-SUFFIX,acs.org",
    "DOMAIN-SUFFIX,ieee.org",
    "DOMAIN-SUFFIX,science.org",
    "DOMAIN-SUFFIX,cell.com",
    "DOMAIN-SUFFIX,tandfonline.com",
    "DOMAIN-SUFFIX,mdpi.com",
    "DOMAIN-SUFFIX,iop.org",
    "DOMAIN-SUFFIX,aip.org",
    "DOMAIN-SUFFIX,aps.org",
    "DOMAIN-SUFFIX,oup.com",
    "DOMAIN-SUFFIX,cambridge.org",
    "DOMAIN-SUFFIX,webofscience.com",
    "DOMAIN-SUFFIX,clarivate.com",
    "DOMAIN-SUFFIX,endnote.com",
    "DOMAIN-SUFFIX,arxiv.org",
    "DOMAIN-SUFFIX,researchgate.net",
    "GEOSITE,category-scholar-!cn"
  ], "Academic Web");

  // 国内常用站点和 CDN 先于通用分流与 Windows 进程规则。
  addDirectConditions([
    "DOMAIN-SUFFIX,gewulab.com",
    "DOMAIN-SUFFIX,chaoxing.com",
    "DOMAIN-SUFFIX,xuetangx.com",
    "DOMAIN-SUFFIX,icourse163.org",
    "DOMAIN-SUFFIX,jinshuju.net",
    "DOMAIN-SUFFIX,goofish.com",
    "DOMAIN-SUFFIX,xiaohongshu.com",
    "DOMAIN-SUFFIX,xhscdn.com",
    "DOMAIN-SUFFIX,bilibili.com",
    "DOMAIN-SUFFIX,hdslb.com",
    "DOMAIN-SUFFIX,bilivideo.com",
    "DOMAIN-SUFFIX,biliapi.net",
    "DOMAIN-SUFFIX,aliyun.com",
    "DOMAIN-SUFFIX,aliyuncs.com",
    "DOMAIN-SUFFIX,doh.pub",
    "DOMAIN-SUFFIX,alidns.com",
    "GEOSITE,bilibili",
    "GEOSITE,microsoft@cn"
  ]);
  // @concord
  addDirectConditions([
    "DOMAIN-SUFFIX,bilivideo.cn",
    "GEOSITE,steam@cn"
  ]);
  // @endconcord
  if (!android) {
    addDirectConditions([
      "GEOSITE,apple-cn",
      "DOMAIN-SUFFIX,windowsupdate.com",
      "DOMAIN-SUFFIX,delivery.mp.microsoft.com"
    ]);
  }

  // 媒体域名先于进程兜底。
  addConditions([
    "GEOSITE,netflix",
    "DOMAIN-SUFFIX,netflix.com",
    "DOMAIN-SUFFIX,netflix.net",
    "DOMAIN-SUFFIX,nflxvideo.net",
    "DOMAIN-SUFFIX,nflximg.net",
    "DOMAIN-SUFFIX,nflximg.com",
    "DOMAIN-SUFFIX,nflxext.com",
    "DOMAIN-SUFFIX,nflxso.net",
    "GEOSITE,twitter",
    "DOMAIN-SUFFIX,x.com",
    "DOMAIN-SUFFIX,twitter.com",
    "DOMAIN-SUFFIX,twimg.com",
    "DOMAIN-SUFFIX,t.co",
    "GEOSITE,telegram",
    "DOMAIN-SUFFIX,t.me",
    "DOMAIN-SUFFIX,telegram.org",
    "DOMAIN-SUFFIX,telegram.me",
    "DOMAIN-SUFFIX,tdesktop.com",
    "DOMAIN-SUFFIX,telegra.ph",
    "DOMAIN-SUFFIX,telesco.pe",
    "GEOSITE,instagram",
    "DOMAIN-SUFFIX,instagram.com",
    "DOMAIN-SUFFIX,cdninstagram.com",
    "DOMAIN-SUFFIX,instagr.am",
    "DOMAIN-SUFFIX,fbcdn.net",
    "GEOSITE,discord",
    "DOMAIN-SUFFIX,discord.com",
    "DOMAIN-SUFFIX,discord.gg",
    "DOMAIN-SUFFIX,discord.media",
    "DOMAIN-SUFFIX,discordapp.com",
    "DOMAIN-SUFFIX,discordapp.net",
    "GEOSITE,reddit",
    "DOMAIN-SUFFIX,reddit.com",
    "DOMAIN-SUFFIX,redd.it",
    "DOMAIN-SUFFIX,redditmedia.com",
    "DOMAIN-SUFFIX,redditstatic.com"
  ], "Media (Except YouTube)");

  // GitHub 属于明确业务分类，优先于 Codex 进程规则。
  addRule("GEOSITE,github", "Everything Else");

  // 先按域名区分国内外。避免较早的通用 IP 规则触发本地 DNS 解析。
  addRule("GEOSITE,geolocation-!cn", "Everything Else");
  addRule("GEOSITE,cn", "DIRECT");

  // 地理 IP 数据含 google 与 telegram 分类。保留 no-resolve 避免额外解析。
  addRule("GEOIP,telegram", "Media (Except YouTube)", "no-resolve");
  addRule("GEOIP,google", googlePolicy, "no-resolve");

  // Windows 进程规则只作为未命中明确业务分类时的兜底。
  if (!android) {
    addConditions([
      "PROCESS-NAME,Typeless.exe",
      "PROCESS-NAME,Weixin.exe",
      "PROCESS-NAME,WeChat.exe",
      "PROCESS-NAME,WeChatAppEx.exe",
      "PROCESS-NAME,WXWork.exe",
      "PROCESS-NAME,QQ.exe",
      "PROCESS-NAME,GameViewer.exe",
      "PROCESS-NAME,GameViewerServer.exe",
      "PROCESS-NAME,GameViewerService.exe",
      "PROCESS-NAME,ToDesk.exe",
      "PROCESS-NAME,ToDesk_Service.exe",
      "PROCESS-NAME,localsend_app.exe",
      "PROCESS-NAME,BaiduNetdisk.exe",
      "PROCESS-NAME,aDrive.exe",
      "PROCESS-NAME,quark.exe",
      "PROCESS-NAME,wps.exe",
      "PROCESS-NAME,wpscloudsvr.exe",
      "PROCESS-NAME,wemeetapp.exe",
      "PROCESS-NAME,HuyaClient.exe",
      "PROCESS-NAME,HuyaSvc.exe",
      "PROCESS-NAME,哔哩哔哩.exe"
    ], "DIRECT");

    addConditions([
      // @windows
      "PROCESS-PATH-REGEX,(?i)[\\\\/]antigravity[\\\\/]resources[\\\\/]bin[\\\\/](language_server|agy-desktop-rtc|agy-desktop-helper)\\.exe$",
      // @endwindows
      "PROCESS-NAME,Antigravity.exe"
    ], googlePolicy);

    addConditions([
      "PROCESS-NAME,ChatGPT.exe",
      "PROCESS-NAME,chatgpt-desktop.exe",
      "PROCESS-NAME,codex.exe",
      "PROCESS-NAME,codex-code-mode-host.exe",
      "PROCESS-NAME,codex-voice-host.exe"
    ], "ChatGPT");

    addConditions([
      "PROCESS-NAME,Z-Library.exe"
    ], "Everything Else");

    addConditions([
      "PROCESS-NAME,Telegram.exe",
      "PROCESS-NAME,Discord.exe"
    ], "Media (Except YouTube)");
  }

  // 国内 IP 作为最后的解析兜底，避免它提前触发大批域名解析。
  addRule("GEOIP,CN", "DIRECT");

  // 未分类 UDP 先尝试通用出口。若其不支持 UDP，再明确拒绝。
  rules.push("NETWORK,udp,Everything Else");
  rules.push("NETWORK,udp,REJECT");
  rules.push("MATCH,Everything Else");

  return rules;
}
