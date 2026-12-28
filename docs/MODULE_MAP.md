# Excedio module map

| 业务功能 | 入口 / 导航 | 主要文件 | 数据读取 / 写入 |
|---|---|---|---|
| 品牌首页与介绍 | `#home`, `#about` | `index.html`, `style.css`, `app.js`（轮播与场景切换）, `assets/logo.png`, `assets/hero/*.webp` | 静态内容，只读；首页大图为 APEX / ELITE / 360° 手动轮播，支持左右滑动。首页与品牌区均为车内示意图；品牌区可切换音响、屏幕、环视并直达对应分类，重置尺寸。全站字体位于 `assets/fonts/` |
| 产品（分类筛选 + 型号阵容） | `#products` | `products.js`, `app.js`, `assets/catalogue/*.webp`（列表及对比示意图）, `assets/products/*.webp`（详情原厂海报） | 电脑与手机共用五个分类图标；电脑尺寸并排，标题旁可对比；手机尺寸另起一行，底栏进入对比。分类及屏幕尺寸筛选 7 款型号及 2 个品牌系列（Excedio 多媒体与 Clif Designs 音响）；无型号的分类显示「Coming soon」并可直接问经销商；型号、屏幕尺寸、RAM 与存储组合或分类带入 WhatsApp 询价 |
| 产品对比及配置 | #comparison、#product-dialog | products.js、app.js | 两款并排查看，可隐藏相同项；电脑左右分栏，海报可放大；仅按提供的尺寸和内存组合选配，具体适配由门店确认 |
| 三语和底部导航 | #language、#dock | assets/languages.js、index.html、app.js、style.css | 电脑、平板和手机页头共用地球图标和语言简称，原生选择英文、简体中文、马来文；切换时更新语言网址并将偏好保存在 localStorage，打开分享链接时以网址为准。页面声明跳过浏览器自动翻译，切换语言时恢复被替换的标签并保留阅读位置，支持淡入淡出和页头提示线；开启减少动态效果时直接切换。英文和数字用 Manrope，中文用本地 Noto Sans SC 字体子集（更新方式见 README） |
| 经销商查询 | `#dealers` | `app.js`, `dealers.js` | 122 条门店记录；手选条件及分页存在 URL。仅在用户点击定位并授权后在设备端按直线距离排序再分页。优先用门店坐标，缺失时标明邮区或城镇估算（107 家），位置未知排末尾（15 家）。顾客位置与距离不写入 URL、持久存储或分析事件 |
| 车型询价 | `#vehicle-form` → `#quote` | `index.html`, `app.js`, `assets/vehicles.js` | 首页、安装说明或门店区打开弹窗，可点选品牌和对应车款，也可手填品牌和版本。清单仅供输入参考。按需求推荐候选系列，供应商列出的三个品牌可查看 12.3″ 设计，不能按年份保证适配；第二步在同一弹窗显示车型、产品摘要和可展开的询价草稿。按需定位、搜索或浏览门店，每次显示 3 家。可返回修改，门店号码直达 WhatsApp 或拨号，不自动发送。车型、备注和弹窗搜索仅保留在本页内存 |
| 门店联络与地图 | 门店列表 | `app.js`、`style.css` | 店名及地址同列，号码及地图并排，打开电话、WhatsApp 或 Google Maps 门牌地址搜索链接（含邮编及州，不拼接店名）。点查看地图后才载入 Google Maps 地址搜索，支持 Waze，不传顾客位置 |
| 产品分享页 | `/<id>.html`、`/zh/<id>.html`、`/ms/<id>.html` | `scripts/build.mjs`, `products.js`, `index.html` | 9 个产品条目的三语独立网址，复用选配弹窗。产品卡可直接打开对应语言的链接 |
| 搜索收录 | `/`、`/zh/`、`/ms/`、`/sitemap.xml`、`/robots.txt` | `scripts/build.mjs`, `assets/languages.js`, `app.js`, `tests/seo.py` | 构建 30 个可收录网页、标准网址、语言替代链接、分享元数据及 JSON-LD。仅使用公开产品信息，排除询价和搜索参数。Search Console 单独验证 |
| 安装与售后 | `.install` | `index.html`, `assets/hero/fitting.webp` | AI 安装示意图，提示核对配件、工时和保修 |
| 支持与移动导航 | `#support`、手机底栏、平板 Menu | `index.html`, `app.js`, `style.css` | 原生折叠 FAQ，页尾提供品牌标志、导航与返回顶部入口 |

Root files are editable source. `npm run build` regenerates `dist/`; `.openai/hosting.json` retains the original ChatGPT Site identity.
