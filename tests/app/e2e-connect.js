/* Test copy only (tests/app/setup.js puts this into .work/e2e/admin.html): connects the real app to the Firebase
   emulators on this computer and signs in without Google's window. Nothing here is in the app teachers use. */
(function () {
  var conn = { fb: { apiKey: 'demo-key', projectId: 'demo-insinya', authDomain: 'demo-insinya.firebaseapp.com', appId: '1:1:web:1' },
    pub: { apiKey: 'demo-key', projectId: 'demo-insinya-pub', authDomain: 'demo-insinya-pub.firebaseapp.com', appId: '1:1:web:2' },
    email: 'teacher@example.com', school: 'Sample School', name: 'Test Teacher' };
  try { if (!localStorage.getItem('cs_conn')) localStorage.setItem('cs_conn', JSON.stringify(conn)); } catch (e) {}
  window.__toasts = [];
  document.addEventListener('DOMContentLoaded', function () {
    var t = document.getElementById('toast'); if (!t || !window.MutationObserver) return;
    new MutationObserver(function () { var x = t.textContent.trim(); if (x && window.__toasts[window.__toasts.length - 1] !== x) window.__toasts.push(x); }).observe(t, { childList: true, subtree: true, characterData: true });
  });
  if (!window.firebase) return;
  function who() { try { var u = JSON.parse(localStorage.getItem('e2e_user') || 'null'); if (u) return u; } catch (e) {} return { sub: 'teacher-1', email: 'teacher@example.com', email_verified: true }; }
  function signIn() { return this.signInWithCredential(firebase.auth.GoogleAuthProvider.credential(JSON.stringify(who()))); }
  var orig = firebase.initializeApp.bind(firebase);
  firebase.initializeApp = function (cfg, name) {
    var a = orig(cfg, name);
    try { a.firestore().useEmulator('127.0.0.1', 8080); } catch (e) { console.log('e2e: firestore emulator not set: ' + e.message); }
    try { var au = a.auth(); au.useEmulator('http://127.0.0.1:9099', { disableWarnings: true }); au.signInWithPopup = signIn; au.signInWithRedirect = signIn; } catch (e) { console.log('e2e: auth emulator not set: ' + e.message); }
    return a;
  };
  try { firebase.auth.Auth.prototype.signInWithPopup = signIn; } catch (e) {}
})();
