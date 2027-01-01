// A file is a complete gzip stream. Each patch identifies its predecessor by name and SHA-256.
globalThis.PagerFiles = (() => {
  const names = ['item', 'attr', 'shareUpdate'];
  const signature = 'OneTab-Pager/1';
  async function hash(blob) {
    const sum = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
    return Array.from(new Uint8Array(sum), b => b.toString(16).padStart(2, '0')).join('');
  }
  async function write(dir, full, previous, changes) {
    const time = Date.now();
    const kind = full ? 'full' : 'delta';
    const seq = (previous?.seq ?? -1) + 1;
    const parent = full ? null : previous.name;
    const json = JSON.stringify({ format: signature, seq, time, parent, changes });
    const zipped = new Blob([json]).stream().pipeThrough(new CompressionStream('gzip'));
    const bytes = await new Response(zipped).blob();
    const digest = await hash(bytes);
    const name = [String(seq).padStart(10, '0'), time, kind, digest].join('-') + '.otb';
    const handle = await dir.getFileHandle(name, { create: true });
    const stream = await handle.createWritable();
    try {
      await stream.write(bytes);
      await stream.close();
    } catch (error) {
      await stream.abort().catch(() => {});
      throw error;
    }
    if (await hash(await handle.getFile()) !== digest) throw new Error('写入校验失败');
    return {
      name, seq, time, kind, bytes: bytes.size, depth: full ? 0 : previous.depth + 1,
      base: full ? name : previous.base
    };
  }
  function describe(name) {
    const m = /^([0-9]{10})-([0-9]{13})-(full|delta)-([a-f0-9]{64})[.]otb$/.exec(name);
    return m && { name, seq: Number(m[1]), time: Number(m[2]), kind: m[3], digest: m[4] };
  }
  async function readChain(files, last) {
    const frames = [];
    let name = last;
    while (name) {
      const info = describe(name);
      const source = files.get(name);
      if (!info || !source) throw new Error('缺少前序文件，请选择完整的备份子目录或较早的时间点。');
      const file = source.getFile ? await source.getFile() : source;
      if (await hash(file) !== info.digest) throw new Error('文件校验失败，请选择其他时间点。');
      const stream = file.stream().pipeThrough(new DecompressionStream('gzip'));
      const frame = await new Response(stream).json();
      if (frame.format !== signature || frame.seq !== info.seq || frame.time !== info.time ||
          (info.kind === 'full' ? frame.parent !== null : describe(frame.parent)?.seq !== info.seq - 1)) {
        throw new Error('备份链不连续，请检查文件。');
      }
      frames.push(frame);
      name = frame.parent;
    }
    if (!frames.length) throw new Error('未选择备份时间点');
    const tables = Object.fromEntries(names.map(n => [n, new Map()]));
    for (const { changes } of frames.reverse()) {
      for (const n of names) {
        for (const row of changes[n].put) tables[n].set(row.id, row);
        for (const key of changes[n].remove) tables[n].delete(key);
      }
    }
    return Object.fromEntries(names.map(n => [n, [...tables[n].values()]]));
  }

  function textFiles(data) {
    const items = new Map(data.item.map(r => [r.id, r]));
    if (!items.has('root') || items.size !== data.item.length) throw new Error('分组数据不完整');
    function line(tab) {
      if (!tab.url) throw new Error('发现没有网址的标签');
      const title = String(tab.title || '').replaceAll('\\', '').replace(/[\r\n\u2028\u2029]+/g, ' ');
      return tab.url + ' | ' + title;
    }
    const all = data.item.filter(r => r.type === 'tab');
    const blocks = [];
    const visited = new Set();
    function visit(id) {
      const group = items.get(id);
      if (!group || visited.has(id)) throw new Error('分组引用不完整或重复，请检查其他时间点。');
      visited.add(id);
      const lines = [];
      for (const childId of group.childIds || []) {
        const child = items.get(childId);
        if (!child) throw new Error('存在缺失条目，请选择其他时间点。');
        if (child.type === 'tab') lines.push(line(child));
        else visit(childId);
      }
      if (lines.length) blocks.push(lines.join('\r\n'));
    }
    visit('root');
    return { groups: blocks.length, count: all.length, normal: blocks.join('\r\n\r\n'), all: all.map(line).join('\r\n') };
  }
  return { names, hash, write, describe, readChain, textFiles };
})();
