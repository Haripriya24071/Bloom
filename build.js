const fs = require('node:fs')
const source = fs.readFileSync(require.resolve('three'),'utf8')
fs.writeFileSync('media/three.js', 'window.THREE = {};\n(function(exports){\n'+source+'\n})(window.THREE);')
fs.copyFileSync('node_modules/three/LICENSE','media/THREE-LICENSE.txt')
