# OneTab 翻页版

官方 OneTab 收藏到几千个标签页之后会变得很卡：打开列表要等十几秒、滚动掉帧，**点一下恢复标签页，整页僵住十几秒**。

**翻页版把列表做成翻页 + 按需渲染**：只画屏幕上看得见的那些条目，打开就先出第一页。几千条和几百条一样轻快。从 p5 起可选用本地自动备份。

> 做法是把官方扩展复制一份、在上面加翻页与按需渲染，作为独立的本地扩展安装。不改商店版，也不含 OneTab 的源码。

## 效果（实测 5,232 条 / 187 组）

| 场景 | 官方原版 | 翻页版 |
|---|---|---|
| 打开列表页，首行可见 | ~1473 ms | **410–742 ms** |
| 滚动卡顿（忙帧占比） | 36.7% | **4.1%** |
| 点击恢复标签页 | 僵住十几秒 | **几乎瞬开（0 长任务）** |
| 批量新增 100 条 | 可感知停顿 | **11.3 ms** |

## 功能

- **翻页**：每页 50 / 100 / 200 条可选（选择会被记住），列表顶部和底部各一条翻页条。官方自带的搜索照常使用——搜索或折叠藏起来的条目不会占页名额。
- **按需渲染**：只渲染屏幕上看得见的行，几千条和几百条一样轻快。滚动条长度、滚动位置与官方完全一致，手感不变。
- **首屏直出**：打开页面不再干等官方渲染，直接读数据先把第一页画出来——约 0.4 秒就能看、能点。
- **本地备份**。选择一次文件夹，收纳、编辑和删除后自动记录变化。可按时间导出分组 TXT 和完整 JSON。

## 默认设置（p6）

- 允许将固定标签页发送到 OneTab。打开 OneTab 时切换到已有窗口，列表隐藏 URL。
- 还原标签页后切换过去。分组默认在新窗口还原，当前窗口只有 OneTab 时使用当前窗口。
- 点击分组标题还原分组，点击文件夹标题打开文件夹。通过「更多」重命名。
- 复制链接时使用 `标题 | URL`。启用网页右键菜单，首次打开标签页时启用内存节省。

已保存的个人选项优先。扩展快捷键默认未分配，可在浏览器的扩展快捷键页面设置。备份页的正常收藏 TXT 仍按 `网址 | 标题` 导出。

## 开启自动备份和恢复

1. 在翻页版列表右下角点「本地备份」→「选择备份文件夹」，选择扩展安装目录以外的私人文件夹并允许写入。如果浏览器提供持续授权选项，可选「始终允许」。
2. 等待显示首次完整备份的时间。每次收纳成功后，后台会把约 0.9 秒内的变化合并写入。常规增量只读取变动的记录。浏览器启动、扩展更新、大批量导入或连续 256 次增量后再次写入时，会生成新的完整备份。
3. 看到「备份待处理」时，检查磁盘和权限，点击「重新授权并补写」。启用期间每 5 分钟重试待写入的变更。停用会清除待写队列，保留磁盘文件。

备份在新建的 `OneTab-日期-随机编号` 子目录中，请整目录保留。每个 `.otb` 文件都有 SHA-256 校验，增量依赖前序文件。文件经过 gzip 压缩，包含网址、标题、设置和回收站信息，未加密。旧时间点会一直保留。

**找回收藏**。在备份页点「读取当前备份」，或直接用新版 Edge / Chrome 打开解压目录里的 `vault/index.html`，选择直接存放 `.otb` 文件的子目录。选好时间点后可以下载以下文件。

- **正常收藏 TXT** 按原顺序保留分组和跨组重复项。把内容粘贴到 OneTab「导入/导出网址」，每行 `网址 | 标题`，组间空一行。标题中的反斜杠会去除，换行会转为空格。导入前核对现有收藏，避免重复导入。
- **全部网址 TXT** 包含回收站，每条标签记录一行。
- **完整 JSON** 保留原始标签、分组、属性和分享更新记录，供下方迁移脚本使用。

## 安装

**原地升级**。先导出已有数据，再将新包中含 `manifest.json` 那一层的程序文件覆盖到原加载目录，在扩展管理页点「重新加载」。路径变化可能使浏览器分配新的扩展 ID，原收藏会随之不可见。

### 方式一：用发布包（推荐）

1. 到 [Releases](https://github.com/ThreeAurora/OneTab-Pager/releases) 下载 `OneTab-Pager-*.zip`，解压到任意一个固定的目录（装好后不要删或移动它）；
2. 打开 `edge://extensions`（Chrome 为 `chrome://extensions`），打开右上角的「开发人员模式」；
3. 点「加载解压缩的扩展」，选择解压出来的目录（含 `manifest.json` 的那一层）。

装好后可在网页上右键选择 OneTab →「打开 OneTab」。翻页版扩展 ID 与商店版不同，**两者可以并存**。

### 方式二：从商店版自己构建

用 PowerShell 7 运行。

```powershell
# 1) 复制商店版并改造：独立 ID、新名字、默认设置
.\build_modded.ps1 -SourceDir "C:\…\Edge\User Data\Default\Extensions\hoimpam…\2.18_1" -TargetDir "D:\OneTab-Pager"
# 2) 以后更新已有翻页版目录时，单独运行这一条
.\apply_patch.ps1 -TargetDir "D:\OneTab-Pager"
```

再按方式一的第 2、3 步加载。`apply_patch.ps1 -TargetDir "D:\OneTab-Pager" -Disable` 可临时退回官方原状（再跑一次同样的命令即恢复），用来对照排查。

商店版目录在 `…\User Data\Default\Extensions\hoimpamkkoehapgenciaoajfkfkpgfop\` 下带版本号的那一层（就是指含 `manifest.json` 的目录），Edge 与 Chrome 同理。手动追加 CSS 和虚拟滚动脚本只能启用显示补丁。需要默认设置和本地备份时，请运行上面的脚本。

## 把旧数据搬过来（可选）

翻页版与商店版的扩展 ID 不同，浏览器按 ID 隔离数据，旧数据不会自动出现。要搬的话两步：

1. 打开**商店版** OneTab 页面 → `F12` → Console → 粘贴运行 [`tools/dump_onetab_items.js`](tools/dump_onetab_items.js)，下载 `onetab-raw-backup-<时间>.json`；
2. 把这个 JSON 放进**翻页版**目录、改名 `onetab-raw-backup.json`，打开翻页版页面 → `F12` → Console → 粘贴运行 [`tools/backfill_onetab_items.js`](tools/backfill_onetab_items.js) → 刷新，数据全部回来。

标签页、分组、回收站、任务都不丢。

## 常见问题

- **装好了没感觉变快？** 条目数上千差别才明显；再确认打开的是翻页版页面（可在扩展管理页核对名称和版本）。
- **刚打开的一两秒里，「全部还原 / 更多… / 折页」点不动？** 正常现象：这几秒页面正在从存储里读数据，按钮显示成半透明的「加载中」样子，稍等即可用（链接不受影响）。
- **会不会弄坏我的数据、影响商店版？** 两个版本的数据各自独立。备份在 OneTab 数据库事务提交后读取数据，目录授权和待写任务保存在独立数据库中。
- **官方升级了怎么办？** 翻页版不跟随官方自动更新。想升级：把数据搬过去 → 对新版目录重跑方式二的两个脚本 → 在扩展页点「重新加载」（或直接下载新的 Release）。

## 技术细节

翻页 + 按需渲染的实现过程与实测数据见 [docs/虚拟滚动与分页.md](docs/虚拟滚动与分页.md) 与 [docs/实测数据与工具.md](docs/实测数据与工具.md)。

## 许可证

MIT，见 [LICENSE](LICENSE)。OneTab 商标与代码版权归其开发者所有，本仓库只发布组装脚本、默认设置补丁、显示层和本地备份代码、不含 OneTab 源码。

---

## English

Official OneTab renders every saved tab up front (5,000 items ≈ 42k DOM nodes): the list takes seconds to open, drops frames while scrolling, and freezes the page when restoring a tab. **OneTab Pager** pages the list and renders only what is on screen, so thousands of entries stay as light as a few hundred — with a UI identical to the original.

**Install** — download `OneTab-Pager-*.zip` from [Releases](https://github.com/ThreeAurora/OneTab-Pager/releases), unzip it somewhere permanent, then `chrome://extensions` → Developer mode → Load unpacked. Or build from your store copy with `build_modded.ps1` + `apply_patch.ps1`. MIT licensed; OneTab's code and branding belong to its developers.
