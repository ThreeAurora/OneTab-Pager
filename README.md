# OneTab 强化版

OneTab 强化版给 Edge 和 Chrome 用户提供**分页浏览**和**本地自动备份**。几千条收藏可以分成每页 50、100 或 200 条来浏览，也可以直接搜索。开启备份后，即使扩展被移除，也能从电脑上的备份找回收藏。

**[下载最新版（Edge / Chrome）](https://github.com/ThreeAurora/OneTab-Pager/releases/latest)** · [从商店版迁移](#从商店版迁移) · [找回收藏](#找回收藏) · [升级已有版本](#升级已有版本)

## 第一次安装

1. 打开[下载页](https://github.com/ThreeAurora/OneTab-Pager/releases/latest)，在 **Assets** 下下载 `OneTab-Pager-版本号.zip`。
2. 解压到准备长期保留的文件夹。找到里面含有 `manifest.json` 的那一层，下一步要选这个文件夹。
3. 按下面的路径打开扩展管理页，开启开发者模式，加载刚才的文件夹。

   | 浏览器 | 在地址栏输入 | 点击 |
   | --- | --- | --- |
   | Edge | `edge://extensions` | 加载解压缩的扩展 |
   | Chrome | `chrome://extensions` | 加载已解压的扩展程序 |

4. 在普通网页上单击右键，选择 **OneTab → 打开 OneTab**，就能查看收藏列表。

当前发布版 p6 在扩展管理页中显示为 **OneTab 翻页版**。如果你已经装过翻页版，直接[原地升级](#升级已有版本)即可。

## 日常使用

- **收纳标签页**　点击工具栏上的 OneTab 图标，默认会保存并关闭当前窗口的标签页。如果当前标签页属于浏览器标签组，默认只收纳该组。手动选中多个标签页时，只收纳选中的标签页。固定标签页也会被收纳，可在「选项」中关闭这一功能。
- **查找收藏**　用搜索框查找标题或网址。列表顶部和底部都能翻页，每页默认显示 100 条，修改后会记住你的选择。结果只有一页时，翻页栏会自动隐藏。
- **还原标签页**　点击一条收藏，浏览器会打开它并切换过去，默认会从列表中移除该条目。按住 Ctrl（Mac 上按住 Command）再点击，可以留在 OneTab 页面。
- **还原整组**　点击分组标题即可打开整组标签页。默认在新窗口打开，如果当前窗口只有 OneTab，就在当前窗口打开。点击文件夹标题会进入文件夹，重命名请用「更多」菜单。
- **复制链接**　默认按 `标题 | URL` 复制。列表默认隐藏网址，想看域名或完整网址，可以在「选项」里修改「URL 显示」。

新版默认启用网页右键菜单和首次打开标签页时的内存节省。扩展快捷键默认未分配，可以在浏览器的「扩展程序 → 键盘快捷键」中自行设置。升级时优先使用你已保存的选项。

## 从商店版迁移

商店版和强化版可以同时安装，各自保存收藏。第一次打开强化版时，列表可能是空的。

1. 打开商店版 OneTab 的「导入与导出」，选择要导出的分组，复制导出的网址列表。
2. 打开强化版的「导入与导出」，选择「导入文本」，粘贴内容并导入。
3. 对照原列表核对分组和网址。需要一起迁移回收站、分组属性和设置时，请看文末的「完整数据迁移」。

## 开启自动备份

1. 在收藏列表右下角点 **本地备份 → 选择备份文件夹**。
2. 在扩展安装目录之外选一个私人文件夹，允许浏览器写入。如果浏览器提供「始终允许」，可以选择它。
3. 等页面显示首次完整备份的时间。以后每次收纳、编辑或删除成功后，扩展会自动保存变化。短时间内连续操作会合并写入。

**请完整保留自动创建的 `OneTab-日期-随机编号` 文件夹。** 增量备份依赖前面的文件，单独复制最新的 `.otb` 可能无法恢复。备份包含网址、标题、设置和回收站记录，文件经过压缩，未加密。

看到「备份待处理」时，先检查磁盘空间和文件夹权限，再点「重新授权并补写」。也可以随时点「立即完整备份」，保存当前的全部数据。

## 找回收藏

**扩展还能打开时**，进入「本地备份」，点「读取当前备份」。

**扩展已被移除时**，下载并解压安装包，用 Edge 或 Chrome 直接打开其中的 `vault/index.html`。点「选择已有备份目录」，选中直接存放 `.otb` 文件的那一层文件夹。

选择要恢复的时间点。例如误删了一个分组，就选删除前最近的一次备份。

| 你想找回什么 | 选择哪个文件 |
| --- | --- |
| 日常收藏，按原顺序和分组导回 OneTab | **正常收藏 TXT** |
| 包括回收站在内的所有网址 | **全部网址 TXT（含回收站）** |
| 原始标签、分组属性和设置等完整记录 | **完整 JSON** |

导回收藏时，打开「正常收藏 TXT」，将需要的内容粘贴到 OneTab 的「导入文本」中。每行是 `网址 | 标题`，分组之间留一空行。只需要找回一组时，复制那一组即可，避免重复导入已有收藏。

## 升级已有版本

1. 先导出收藏，或点「立即完整备份」并确认备份时间已更新。
2. 解压新版安装包，把含 `manifest.json` 的那一层文件复制到**原来加载的文件夹**，覆盖旧版程序文件。
3. 回到扩展管理页，找到 OneTab，点击 **重新加载**，再打开收藏列表核对。

请保留原来的文件夹名称和位置。浏览器可能会给新路径分配新的扩展 ID，导致原来的收藏暂时看不到。遇到这种情况，先核对加载路径和浏览器个人资料，再决定是否导入备份。

## 常见问题

**收藏很多时，打开列表能快多少？**

在一次包含 5,232 条收藏、187 个分组的测试中，商店版约 1.47 秒显示第一条收藏，强化版用时 0.41～0.74 秒。实际速度会受设备和收藏数量影响。[查看测试数据](docs/实测数据与工具.md)

**为什么刚打开列表时，有些按钮暂时点不了？**

强化版会先显示第一页，其他分组还在加载时，已经显示的链接可以直接打开。「全部还原」「更多」和折叠按钮会在加载完成后恢复可用。

<details>
<summary>完整数据迁移（使用 JSON 和浏览器控制台）</summary>

建议在空的强化版列表中操作。导入脚本会写入原始记录，ID 相同的记录会被覆盖。操作前先分别备份两边的数据。

1. 在商店版 OneTab 列表页按 F12 打开「控制台」，运行 [导出脚本](tools/dump_onetab_items.js)，下载 JSON。已有备份页导出的「完整 JSON」时，直接从下一步开始。
2. 把 JSON 文件复制到强化版的 `manifest.json` 所在目录，命名为 `onetab-raw-backup.json`。
3. 在强化版 OneTab 列表页打开「控制台」，运行 [导入脚本](tools/backfill_onetab_items.js)。页面刷新后核对分组、标签和回收站。
4. 核对完成后，将含有个人收藏的 JSON 副本移出扩展目录，单独保管。

</details>

<details>
<summary>从已有的 OneTab 2.18 副本构建（PowerShell 7）</summary>

在仓库根目录运行以下命令。将示例中的源目录替换为商店版中含有 `manifest.json` 的版本目录，目标目录使用单独的固定文件夹。

```powershell
./build_modded.ps1 -SourceDir "D:/OneTab-Source" -TargetDir "D:/OneTab-Pager"
```

以后更新补丁时，运行 `./apply_patch.ps1 -TargetDir "D:/OneTab-Pager"`，再在扩展管理页点「重新加载」。加上 `-Disable` 可以临时停用补丁。[分页与滚动的实现](docs/虚拟滚动与分页.md)

</details>

## English

**OneTab Enhanced** adds pagination and optional local backups to OneTab. [Download the latest release](https://github.com/ThreeAurora/OneTab-Pager/releases/latest), extract the `OneTab-Pager-*.zip` file to a permanent folder, then enable Developer mode in Edge or Chrome and load the folder containing `manifest.json`. The extension appears as **OneTab 翻页版** in p6.

To upgrade, back up your tabs, replace the files in the original folder and click **Reload**. To recover saved tabs without the extension, open `vault/index.html` in your browser and select the folder containing the `.otb` files.

## 许可证

本项目的补丁和工具采用 [MIT 许可证](LICENSE)。OneTab 商标及原有代码的版权归其开发者所有。
