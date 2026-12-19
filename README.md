# DyingSeeds 音乐主页

[访问正式网站](https://deadgoa14.github.io/MyMusicianPage/)

原生 HTML、CSS 和 JavaScript 单页网站，可直接托管在 GitHub Pages。通过锚点访问 [作品集](https://deadgoa14.github.io/MyMusicianPage/#works)、[关于我](https://deadgoa14.github.io/MyMusicianPage/#about)、[听觉参考](https://deadgoa14.github.io/MyMusicianPage/#picks) 和 [联系](https://deadgoa14.github.io/MyMusicianPage/#contact)。

## 添加音乐

继续使用音乐主页管理器保存到 `data.js`。保留 `window.SITE_DATA` 的 `works`、`picks` 和 `filterTags` 三个字段。自定义封面优先，没有时使用已有的同名作品封面或自动排版的唱片纸套。参考专辑用 `link` 打开网易云，没有链接则搜索歌手及专辑名。

在仓库目录执行 `python -m http.server 8000 --bind 127.0.0.1`，访问 [本地预览](http://127.0.0.1:8000/)。歌词通过 HTTP 获取。管理器的本地预览也可以使用。

## 更新压缩资源

已生成的资源随站点提交，访客不需要安装额外软件。站点可以直接使用新加入的曲目和封面。若替换同路径文件，或希望更新字体子集、图片缩略图和 WAV 试听文件，安装 Node.js、FFmpeg 和 Python 后运行以下命令。

```sh
python -m pip install "fonttools[woff]"
node tools/build-assets.mjs
```

脚本保留原图和音频，将 WebP、WOFF2、MP3 试听文件以及映射表写入 `assets/`。原始资源保留在 `Hero/`、`Image/`、`Fonts/` 和 `MySongWorks/`。请一起提交资源和映射表。新增文字如果未包含在字体子集中，浏览器会用系统字体补齐。

## 结构

- `index.html` 包含页面、导航和播放器的语义结构。
- `css/site.css` 定义版式、背景、专辑纸套和移动端适配，`css/player.css` 负责迷你与展开播放器。
- `js/library.js` 读取音乐数据，生成作品和专辑。
- `js/player.js` 控制音频、播放进度与歌词同步。只有播放时才请求音频。
- `js/site.js` 负责导航定位、视口附近的内容加载、一次性渐显及筛选。

发布前检查桌面与窄屏的吸顶导航、锚点直达、分类筛选、连续切歌、同步歌词、音量与进度、专辑外链和手机播放器。确认首次打开没有提前下载音频。
