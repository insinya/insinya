// Two devices at once, against the real Firestore engine (the Firebase emulator): one device is offline (a phone in
// a room with no signal) while the other keeps working, then it comes back online. Each test writes exactly the way
// Insinya writes: scores, roll calls, stamps and settings are merged one student or one field at a time
// (set with merge), so changes for different students must all survive. Run with: npm run test:rules
const { test, before, after, beforeEach, describe } = require('node:test');
const assert = require('node:assert/strict');
const { initializeTestEnvironment } = require('@firebase/rules-unit-testing');
const { doc, getDoc, setDoc, deleteField, disableNetwork, enableNetwork, waitForPendingWrites } = require('firebase/firestore');
const { rulesFor } = require('./extract');

const TEACHER = 'teacher@example.com';
const [host, port] = (process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080').split(':');
// the same teacher signed in on two devices: two separate Firestore clients with their own offline queues
const device = (env, name) => env.authenticatedContext('teacher-' + name, { email: TEACHER, email_verified: true }).firestore();
const merge = (db, path, data) => setDoc(doc(db, path), data, { merge: true });   // Insinya's db.raw.merge
const read = async (env, path) => { let v; await env.withSecurityRulesDisabled(async c => { v = (await getDoc(doc(c.firestore(), path))).data(); }); return v; };
// write while offline: the write waits in the device's queue, so it is not awaited until the device is back online
const offline = async (db, writes) => { await disableNetwork(db); const pending = writes.map(w => w()); return pending; };
const online = async (db, pending) => { await enableNetwork(db); await waitForPendingWrites(db); await Promise.all(pending); };

describe('two devices at once: nothing written on one is lost because of the other', () => {
  let env, A, B;
  before(async () => {
    env = await initializeTestEnvironment({ projectId: 'demo-insinya-two',
      firestore: { rules: rulesFor('rulesMain', TEACHER), host, port: Number(port) } });
  });
  after(() => env.cleanup());
  beforeEach(async () => { await env.clearFirestore(); A = device(env, 'laptop'); B = device(env, 'phone'); });

  test('scores for different students on the same quiz, one device offline: all are kept', async () => {
    const p = await offline(B, [() => merge(B, 'gbs/quiz1', { s: { s03: 9 } }), () => merge(B, 'gbs/quiz1', { s: { s04: 10 } })]);
    await merge(A, 'gbs/quiz1', { s: { s01: 7 } });
    await merge(A, 'gbs/quiz1', { s: { s02: 8 } });
    await online(B, p);
    assert.deepEqual((await read(env, 'gbs/quiz1')).s, { s01: 7, s02: 8, s03: 9, s04: 10 });
  });

  test('the same student scored on both devices: the one that reaches the server last counts, nothing else changes', async () => {
    await merge(A, 'gbs/quiz1', { s: { s01: 7, s02: 8 } });
    const p = await offline(B, [() => merge(B, 'gbs/quiz1', { s: { s01: 6 } })]);
    await merge(A, 'gbs/quiz1', { s: { s01: 5 } });
    await online(B, p);
    assert.deepEqual((await read(env, 'gbs/quiz1')).s, { s01: 6, s02: 8 });
  });

  test('a roll call taken on the phone offline and one on the laptop, same block and day: every mark is kept', async () => {
    const day = '20270104', phone = {}, laptop = {};
    for (let i = 1; i <= 10; i++) laptop['s' + String(i).padStart(2, '0')] = 'p';
    for (let i = 11; i <= 20; i++) phone['s' + i] = i % 3 ? 'p' : 'l';
    const p = await offline(B, [() => merge(B, 'att2/bsit-1a', { v: 2, blk: 'BSIT 1A', d: { [day]: phone } })]);
    await merge(A, 'att2/bsit-1a', { v: 2, blk: 'BSIT 1A', d: { [day]: laptop } });
    await merge(A, 'att2/bsit-1a', { d: { 20270106: { s01: 'a' } } });
    await online(B, p);
    const d = (await read(env, 'att2/bsit-1a')).d;
    assert.deepEqual(d[day], { ...laptop, ...phone });
    assert.deepEqual(d['20270106'], { s01: 'a' });
  });

  test('changing one mark offline does not undo other marks taken meanwhile', async () => {
    await merge(A, 'att2/bsit-1a', { v: 2, d: { 20270104: { s01: 'p', s02: 'p' } } });
    const p = await offline(B, [() => merge(B, 'att2/bsit-1a', { d: { 20270104: { s01: 'l' } } })]);
    await merge(A, 'att2/bsit-1a', { d: { 20270104: { s02: 'a', s03: 'p' } } });
    await online(B, p);
    assert.deepEqual((await read(env, 'att2/bsit-1a')).d['20270104'], { s01: 'l', s02: 'a', s03: 'p' });
  });

  test('stamps given on both devices on the same day: all are kept; one removed offline stays removed', async () => {
    await merge(A, 'awd/20270104_0', { e: { a1: { sid: 's01', pts: 2, ts: 1 }, a2: { sid: 's02', pts: 1, ts: 2 } } });
    const p = await offline(B, [
      () => merge(B, 'awd/20270104_0', { e: { b1: { sid: 's05', pts: 3, ts: 3 } } }),
      () => merge(B, 'awd/20270104_0', { e: { a2: deleteField() } })]);
    await merge(A, 'awd/20270104_0', { e: { a3: { sid: 's07', pts: 1, ts: 4 } } });
    await online(B, p);
    assert.deepEqual(Object.keys((await read(env, 'awd/20270104_0')).e).sort(), ['a1', 'a3', 'b1']);
  });

  test('settings changed on both devices: each change is kept', async () => {
    const p = await offline(B, [() => merge(B, 'config/f', { late: 'z' })]);
    await merge(A, 'config/f', { terms: { p: 20261201, m: 20270104 } });
    await online(B, p);
    const c = await read(env, 'config/f');
    assert.equal(c.late, 'z');
    assert.deepEqual(c.terms, { p: 20261201, m: 20270104 });
  });

  test('a class-list entry edited on both devices: the later one replaces the whole entry (the known limit)', async () => {
    // a student's class-list entry is saved whole, so two different edits to the SAME student cannot both be kept
    await setDoc(doc(A, 'roster/s01'), { j: JSON.stringify({ name: 'Reyes, Ana', blk: 'BSIT 1A' }) });
    const p = await offline(B, [() => setDoc(doc(B, 'roster/s01'), { j: JSON.stringify({ name: 'Reyes, Ana', blk: 'BSIT 1B' }) })]);
    await setDoc(doc(A, 'roster/s01'), { j: JSON.stringify({ name: 'Reyes, Ana Marie', blk: 'BSIT 1A' }) });
    await online(B, p);
    assert.deepEqual(JSON.parse((await read(env, 'roster/s01')).j), { name: 'Reyes, Ana', blk: 'BSIT 1B' });
  });
});
