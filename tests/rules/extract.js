// Takes the security rules straight out of admin.html, the same text the app tells teachers to paste,
// so these tests always check exactly what teachers are given.
const fs = require('fs'), path = require('path'), vm = require('vm');
const SRC = fs.readFileSync(path.join(__dirname, '..', '..', 'admin.html'), 'utf8');
function rulesFor(name, email) {
  const start = SRC.indexOf('function ' + name + '(em)');
  if (start < 0) throw new Error(name + ' not found in admin.html');
  const end = SRC.indexOf('\nfunction ', start + 10);
  const fn = vm.runInNewContext('(' + SRC.slice(start, end) + ')');
  return fn(email);
}
module.exports = { rulesFor };
