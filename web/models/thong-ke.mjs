// Ghi DANH-SACH-MODEL.md: ID của mọi model và các tầng đang dùng.  Chạy:  node web/models/thong-ke.mjs
import { registerHooks } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
const root = new URL('./', import.meta.url), vendor = new URL('../vendor/', root);
registerHooks({ resolve: (s, c, next) => next(s === 'three' ? new URL('three/three.module.js', vendor).href : s.startsWith('three/addons/') ? new URL(s, vendor).href : s, c) });
const { isTask, kindOf, modelUsage, PERSON } = await import('../bitexco/js/usage.js');
const list = JSON.parse(readFileSync(new URL('danh-sach.json', root), 'utf8')), usage = modelUsage();
const count = (kind, u) => u.counts[kind] ?? '', storeys = usage.reduce((n, u) => n + u.storeys, 0);
const total = (kind) => usage.reduce((n, u) => n + (u.counts[kind] ?? 0) * u.storeys, 0) || '';

const unknown = usage.flatMap((u) => Object.keys(u.counts)).filter((kind) => !list.some((m) => kindOf(m) === kind));
if (unknown.length) console.warn('Có trong mặt bằng nhưng thiếu trong danh-sach.json:', [...new Set(unknown)].join(', '));

const tasks = list.filter((m) => isTask(kindOf(m)));
const table = (head, rows) => [head, head.map(() => '---'), ...rows].map((r) => `| ${r.join(' | ')} |`).join('\n');
const unused = list.filter((m) => !usage.some((u) => u.counts[kindOf(m)]));
writeFileSync(new URL('DANH-SACH-MODEL.md', root), `# Danh sách model và tầng sử dụng

File này do \`node web/models/thong-ke.mjs\` ghi ra từ \`danh-sach.json\`, \`web/bitexco/js/layouts.js\` và \`web/bitexco/js/layouts-grid.js\`, đừng sửa tay. Trang xem model (\`xem_model.bat\`) luôn hiện số liệu mới nhất.

Số trong cột tầng là số cái trên **mỗi tầng**, ô trống là không dùng. Cột *Cả tòa nhà* cộng đủ ${storeys} tầng. Số người đổi theo từng tầng nên \`${PERSON}\` là số tối đa. Rác, vết bẩn, sự cố (${tasks[0].id}–${tasks.at(-1).id}) và biển báo sàn ướt sinh ngẫu nhiên nên cũng là số tối đa; cột tầng cho biết chúng tự xuất hiện ở đâu, còn người dùng đặt được loại nào lên tầng nào cũng được.

Tên trong mã bắt đầu bằng \`mk\` là đồ vẽ bằng mã, gọi qua \`web/bitexco/js/furniture.js\` hoặc \`mess.js\`, còn lại là file trong \`glb/\`. Nguồn ghi *bản dựng lại* là model đã thay cho bản đơn giản trước đây, ID giữ nguyên. Muốn thêm, bớt hoặc dời thì sửa \`layouts.js\` (T1, T10–T26, T49, T52) hoặc \`layouts-grid.js\` (các tầng khác); với rác, vết bẩn và sự cố thì sửa \`POOLS\` trong \`tasks.js\`.

## Tất cả ${list.length} model

${table(['ID', 'Tên', 'Tên trong mã', 'Nguồn', 'Cả tòa nhà', ...usage.map((u) => u.floors)], list.map((m) => [m.id, m.name, `\`${kindOf(m)}\``, m.source, total(kindOf(m)), ...usage.map((u) => count(kindOf(m), u))]))}

## Theo tầng

${usage.map((u) => { const used = list.filter((m) => u.counts[kindOf(m)]); return `**${u.floors}, ${u.name}** (${used.length} loại): ${used.map((m) => `${m.id} ${m.name} (${u.counts[kindOf(m)]})`).join(', ')}.`; }).join('\n\n')}

**Chưa dùng ở tầng nào** (${unused.length} loại): ${unused.map((m) => `${m.id} ${m.name}`).join(', ')}.

Không tính vào đây: tường, vách ngăn, ống kỹ thuật, thảm và vạch sơn, vì chúng được cắt theo từng chỗ chứ không phải model.
`);
console.log(`Đã ghi DANH-SACH-MODEL.md: ${list.length} model, ${unused.length} chưa dùng.`);
