const el = id => document.getElementById(id);
const inExtension = location.protocol === 'chrome-extension:';
let state;
let busy = false;
let sources;

function show(target, text, failed = false) {
  el(target).textContent = text;
  el(target).classList.toggle('error', failed);
}
function label(frame) {
  return new Date(frame.time).toLocaleString() + (frame.kind === 'full' ? ' · 完整' : ' · 增量');
}
async function refresh() {
  state = await PagerVault.config();
  const enabled = !!state?.enabled;
  const { pagerVaultStatus: status } = await chrome.storage.local.get('pagerVaultStatus');
  el('auto').hidden = false;
  el('choose').textContent = enabled ? '更换文件夹' : '选择备份文件夹';
  for (const id of ['now', 'pause', 'current']) el(id).hidden = !enabled;
  el('grant').hidden = !enabled || !status?.error;
  if (busy) return;
  if (!enabled) return show('status', '尚未开启。选择文件夹并允许写入即可开始。');
  const recent = state.last ? label(state.last) + ' · ' + Math.ceil(state.last.bytes / 1024) + ' KB' : '等待首次备份';
  show('status', [state.dir.name, recent, status?.error].filter(Boolean).join('　'), !!status?.error);
}
async function operate(operation) {
  if (busy) return;
  busy = true;
  for (const b of el('auto').querySelectorAll('button')) b.disabled = true;
  show('status', '正在处理…');
  let failure;
  try { await operation(); }
  catch (error) { if (error.name !== 'AbortError') failure = error; }
  finally {
    busy = false;
    for (const b of el('auto').querySelectorAll('button')) b.disabled = false;
    await refresh();
    if (failure && !el('status').classList.contains('error')) show('status', '没有写入。请检查文件夹授权和磁盘空间。', true);
  }
}
if (inExtension) {
  el('choose').onclick = () => operate(async () => {
    const base = await showDirectoryPicker({ mode: 'readwrite', id: 'onetab-local' });
    const name = 'OneTab-' + new Date().toISOString().slice(0, 10) + '-' + crypto.randomUUID().slice(0, 8);
    await PagerVault.enable(await base.getDirectoryHandle(name, { create: true }));
  });
  el('grant').onclick = () => operate(async () => {
    if (await state.dir.requestPermission({ mode: 'readwrite' }) !== 'granted') throw new Error('未授权');
    await PagerVault.flush(true);
  });
  el('now').onclick = () => operate(() => PagerVault.flush(true));
  el('pause').onclick = () => operate(() => PagerVault.pause());
  chrome.storage.onChanged.addListener(changes => { if (changes.pagerVaultStatus) refresh(); });
  refresh();
}

function chooseFiles(list) {
  sources = new Map(list.map(f => [f.name, f]));
  const versions = [...sources.keys()].map(PagerFiles.describe).filter(Boolean);
  versions.sort((a, b) => b.seq - a.seq || b.time - a.time);
  el('versions').replaceChildren(...versions.map(v => new Option(label(v) + ' · #' + v.seq, v.name)));
  el('actions').hidden = !versions.length;
  show('result', versions.length ? '已找到 ' + versions.length + ' 个时间点。' : '未找到 .otb 文件，请选择对应的子目录。');
}
el('current').onclick = async () => {
  try {
    const files = [];
    for await (const item of state.dir.values()) if (item.kind === 'file') files.push(item);
    chooseFiles(files);
  } catch { show('result', '请重新授权或选择已有备份目录。', true); }
};
el('files').onchange = () => {
  const list = [...el('files').files].filter(f => f.name.endsWith('.otb'));
  el('files').value = '';
  if (list.some(f => f.webkitRelativePath.split('/').length !== 2)) {
    el('actions').hidden = true;
    return show('result', '请选择直接存放 .otb 文件的单个子目录。', true);
  }
  chooseFiles(list);
};
for (const id of ['normal', 'all', 'json']) {
  el(id).onclick = async () => {
    const version = el('versions').value;
    for (const b of el('actions').querySelectorAll('button')) b.disabled = true;
    show('result', '正在校验并合并…');
    try {
      const data = await PagerFiles.readChain(sources, version);
      const text = PagerFiles.textFiles(data);
      const link = document.createElement('a');
      link.download = id === 'json' ? 'onetab-raw-backup.json' : 'OneTab-' + (id === 'normal' ? '正常收藏' : '全部网址') + '.txt';
      link.href = URL.createObjectURL(new Blob([id === 'json' ? JSON.stringify(data) : text[id]], { type: 'application/octet-stream' }));
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 60000);
      show('result', '已生成文件。正常收藏 ' + text.groups + ' 组，含回收站共 ' + text.count + ' 条标签记录。');
    } catch (error) { show('result', '恢复失败。' + error.message, true); }
    finally { for (const b of el('actions').querySelectorAll('button')) b.disabled = false; }
  };
}
