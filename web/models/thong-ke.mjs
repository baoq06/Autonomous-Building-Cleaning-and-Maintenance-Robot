// Ghi DANH-SACH-MODEL.md: ID của mọi model và các tầng đang dùng.  Chạy:  node web/models/thong-ke.mjs
import { registerHooks } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
const root = new URL('./', import.meta.url), vendor = new URL('../vendor/', root);
registerHooks({ resolve: (s, c, next) => next(s === 'three' ? new URL('three/three.module.js', vendor).href : s, c) });
const { modelUsage } = await import('../bitexco/js/usage.js');
const list = JSON.parse(readFileSync(new URL('danh-sach.json', root), 'utf8')), usage = modelUsage();
const kindOf = (m) => m.file.replace(/\.glb$/i, ''), count = (kind, u) => u.counts[kind] ?? '';

const unknown = usage.flatMap((u) => Object.keys(u.counts)).filter((kind) => !list.some((m) => kindOf(m) === kind));
if (unknown.length) console.warn('Có trong mặt bằng nhưng thiếu trong danh-sach.json:', [...new Set(unknown)].join(', '));

const table = (head, rows) => [head, head.map(() => '---'), ...rows].map((r) => `| ${r.join(' | ')} |`).join('\n');
const unused = list.filter((m) => !usage.some((u) => u.counts[kindOf(m)]));
writeFileSync(new URL('DANH-SACH-MODEL.md', root), `# Danh sách model và tầng sử dụng

File này do \`node web/models/thong-ke.mjs\` ghi ra từ \`danh-sach.json\` và \`web/bitexco/js/layouts.js\`, đừng sửa tay. Trang xem model (\`xem_model.bat\`) luôn hiện số liệu mới nhất.

Số trong cột tầng là số cái trên **mỗi tầng**, ô trống là không dùng. Muốn thêm, bớt hoặc dời thì sửa dòng \`f.place("tên trong mã", ...)\` trong \`layouts.js\`.

## Tất cả ${list.length} model

${table(['ID', 'Tên', 'Tên trong mã', 'Nguồn', ...usage.map((u) => u.floors)], list.map((m) => [m.id, m.name, `\`${kindOf(m)}\``, m.source, ...usage.map((u) => count(kindOf(m), u))]))}

## Theo tầng

${usage.map((u) => { const used = list.filter((m) => u.counts[kindOf(m)]); return `**${u.floors}, ${u.name}** (${used.length} loại): ${used.map((m) => `${m.id} ${m.name}`).join(', ')}.`; }).join('\n\n')}

**Chưa dùng ở tầng nào** (${unused.length} loại): ${unused.map((m) => `${m.id} ${m.name}`).join(', ')}.

Văn phòng chia phòng (T27–T48) đang dùng hình vẽ riêng trong \`web/bitexco/js/interiors.js\`, không lấy từ bộ model này. Robot chạy trong Bitexco cũng vậy.
`);
console.log(`Đã ghi DANH-SACH-MODEL.md: ${list.length} model, ${unused.length} chưa dùng.`);
