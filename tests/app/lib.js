// Shared by the app tests.  W is the work folder that setup.js prepares (it ends with a slash).
const path = require('path');
const W = path.join(__dirname, '.work') + path.sep;
module.exports = {
  W,
  // the same SheetJS file the app loads; in Node it reads and writes files through these two helpers
  XLSX: (function () { const fs = require('fs'), X = require(path.join(W, 'node_modules/xlsx/dist/xlsx.full.min.js'));
    X.readFile = (f, o) => X.read(fs.readFileSync(f), Object.assign({ type: 'buffer' }, o));
    X.writeFile = (wb, f, o) => fs.writeFileSync(f, X.write(wb, Object.assign({ type: 'buffer', bookType: /\.csv$/i.test(f) ? 'csv' : 'xlsx' }, o)));
    return X; })(),
  blankCss: path.join(__dirname, 'blank.css'),
  hasTemplate: () => require('fs').existsSync(path.join(W, 'tpl_blank.xlsx'))
};
