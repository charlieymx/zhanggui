const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
html = html.replace(/<link rel="stylesheet" href="(css\/[^"]+)">/g, (m, href) => {
  const code = fs.readFileSync(path.join(root, href), 'utf8');
  return `<style>\n${code}\n</style>`;
});
html = html.replace(/<script src="(js\/[^"]+)"><\/script>/g, (m, src) => {
  const code = fs.readFileSync(path.join(root, src), 'utf8');
  return `<script>\n${code}\n</script>`;
});
const out = process.argv[2] || path.join(root, 'dist', 'index.html');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, html, 'utf8');
console.log('built', out, 'bytes=' + Buffer.byteLength(html, 'utf8'));