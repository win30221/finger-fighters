const fs = require('node:fs');
const path = require('node:path');
const esbuild = require('esbuild');
const read = file => fs.readFileSync(path.join(__dirname, file), 'utf8');

// The scene, animation and combat code share a single module scope.
function source() {
  const parts = [
    'scene', 'surface', 'shadow', 'open-mesh', 'skin', 'fighter', 'movement',
    'items', 'interface', 'combos', 'cpu', 'practice', 'combat', 'dash', 'controls'
  ];
  return parts.map(part => read('src/' + part + '.js')).join('\n');
}
module.exports = { source };

if (require.main === module) {
  const code = esbuild.buildSync({
    stdin: {contents: source(), resolveDir: __dirname, sourcefile: 'main.js'},
    bundle: true,
    format: 'iife',
    platform: 'browser',
    target: 'es2020',
    write: false,
    minify: true
  }).outputFiles[0].text;
  const license = read('node_modules/three/LICENSE');
  const shell = read('src/shell.html').replace('/*game*/', () => '/* Three.js\n' + license + '*/\n' + code);
  function emit(file, mode, title) {
    const html = shell.replace('data-default="local"', 'data-default="' + mode + '"')
                      .replace('<title>指尖對決 · 雙人格鬥', '<title>指尖對決 · ' + title);
    fs.writeFileSync(path.join(__dirname, file), html);
  }
  fs.mkdirSync(path.join(__dirname, 'dist'), {recursive:true});
  emit('index.html', 'cpu', '挑戰電腦');
  emit('dist/duel.html', 'local', '雙人格鬥');
  emit('dist/practice.html', 'practice', '練習模式');
}
