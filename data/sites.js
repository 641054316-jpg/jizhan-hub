/**
 * 集站 Hub · 站点清单
 * ------------------------------------------------------------------
 * 想加站点：在对应分类的 sites 数组里加一条即可。
 *   { name: "显示名称", url: "https://...", desc: "一句话简介", hot: true }
 * hot: true 的站点会出现在首页“推荐站点”里。
 * 颜色 color 用于分类图标底色，可自行调整。
 * ------------------------------------------------------------------
 */
window.SITES_DATA = {
  updatedAt: "2026-12-11",
  categories: [
    {
      id: "life",
      name: "生活 / 娱乐",
      color: "#e08a1e",
      sites: [
        { name: "微博", url: "https://weibo.com", desc: "热点与关注动态", hot: true },
        { name: "哔哩哔哩", url: "https://www.bilibili.com", desc: "视频、番剧与直播", hot: true },
        { name: "小红书", url: "https://www.xiaohongshu.com", desc: "生活经验与好物分享" },
        { name: "抖音", url: "https://www.douyin.com", desc: "短视频与直播" },
        { name: "豆瓣", url: "https://www.douban.com", desc: "书影音评分与小组" },
        { name: "知乎", url: "https://www.zhihu.com", desc: "问答与深度讨论", hot: true },
        { name: "爱奇艺", url: "https://www.iqiyi.com", desc: "剧集与综艺" },
        { name: "腾讯视频", url: "https://v.qq.com", desc: "影视剧与动漫" },
        { name: "网易云音乐", url: "https://music.163.com", desc: "音乐播放与歌单" },
        { name: "淘宝", url: "https://www.taobao.com", desc: "网购与店铺" },
        { name: "京东", url: "https://www.jd.com", desc: "自营与物流" },
        { name: "美团", url: "https://www.meituan.com", desc: "外卖与本地生活" },
        { name: "大众点评", url: "https://www.dianping.com", desc: "餐厅与本地评价" },
        { name: "携程", url: "https://www.ctrip.com", desc: "机票、酒店与旅行" },
        { name: "铁路 12306", url: "https://www.12306.cn", desc: "火车票查询与购票" },
        { name: "高德地图", url: "https://www.amap.com", desc: "导航与实时路况", hot: true }
      ]
    },
    {
      id: "news",
      name: "新闻 / 财经",
      color: "#2b6ef5",
      sites: [
        { name: "澎湃新闻", url: "https://www.thepaper.cn", desc: "时政与社会报道", hot: true },
        { name: "今日头条", url: "https://www.toutiao.com", desc: "资讯聚合推荐", hot: true },
        { name: "财新网", url: "https://www.caixin.com", desc: "财经深度报道" },
        { name: "界面新闻", url: "https://www.jiemian.com", desc: "商业与公司新闻" },
        { name: "第一财经", url: "https://www.yicai.com", desc: "财经资讯与分析" },
        { name: "36氪", url: "https://36kr.com", desc: "创投与科技商业" },
        { name: "虎嗅", url: "https://www.huxiu.com", desc: "商业评论与观察" },
        { name: "雪球", url: "https://xueqiu.com", desc: "股票交流与组合" },
        { name: "东方财富", url: "https://www.eastmoney.com", desc: "行情、基金与数据" },
        { name: "华尔街见闻", url: "https://wallstreetcn.com", desc: "全球市场快讯" },
        { name: "新浪财经", url: "https://finance.sina.com.cn", desc: "财经新闻与行情" },
        { name: "人民网", url: "http://www.people.com.cn", desc: "权威新闻发布" },
        { name: "央视网", url: "https://www.cctv.com", desc: "视频新闻与栏目" },
        { name: "联合早报", url: "https://www.zaobao.com.sg", desc: "新加坡中文媒体" }
      ]
    },
    {
      id: "tools",
      name: "工具 / 效率",
      color: "#12a594",
      sites: [
        { name: "GitHub", url: "https://github.com", desc: "代码托管与开源项目", hot: true },
        { name: "ChatGPT", url: "https://chat.openai.com", desc: "AI 对话助手", hot: true },
        { name: "Claude", url: "https://claude.ai", desc: "AI 对话与写作" },
        { name: "DeepSeek", url: "https://chat.deepseek.com", desc: "国产大模型对话" },
        { name: "豆包", url: "https://www.doubao.com", desc: "AI 助手与创作" },
        { name: "Kimi", url: "https://kimi.moonshot.cn", desc: "长文本阅读助手" },
        { name: "百度", url: "https://www.baidu.com", desc: "搜索与百科" },
        { name: "必应", url: "https://www.bing.com", desc: "搜索与图片" },
        { name: "语雀", url: "https://www.yuque.com", desc: "文档与知识库" },
        { name: "飞书", url: "https://www.feishu.cn", desc: "协作与办公套件" },
        { name: "Notion", url: "https://www.notion.so", desc: "笔记与项目管理" },
        { name: "Figma", url: "https://www.figma.com", desc: "界面设计与协作" },
        { name: "Canva", url: "https://www.canva.cn", desc: "在线平面设计" },
        { name: "Excalidraw", url: "https://excalidraw.com", desc: "手绘风流程图" },
        { name: "TinyPNG", url: "https://tinypng.com", desc: "图片压缩" },
        { name: "草料二维码", url: "https://cli.im", desc: "二维码生成与管理" },
        { name: "少数派", url: "https://sspai.com", desc: "效率工具与教程" },
        { name: "阿里云", url: "https://www.aliyun.com", desc: "云服务器与产品" }
      ]
    }
  ]
};