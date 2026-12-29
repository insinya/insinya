// Who can read and change what, tested against the real Firestore rules engine (the Firebase emulator).
// Run with: npm run test:rules
const { test, before, after, beforeEach, describe } = require('node:test');
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');
const { doc, getDoc, setDoc, updateDoc, deleteDoc, collection, getDocs } = require('firebase/firestore');
const { rulesFor } = require('./extract');

const TEACHER = 'teacher@example.com';
const [host, port] = (process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080').split(':');
const as = (env, who) => who === 'nobody' ? env.unauthenticatedContext().firestore()
  : env.authenticatedContext(who.uid, { email: who.email, email_verified: who.verified !== false }).firestore();
const teacher = { uid: 'teacher', email: TEACHER };
const teacherUnverified = { uid: 'teacher2', email: TEACHER, verified: false };
const student = { uid: 'student1', email: 'student1@example.com' };
const student2 = { uid: 'student2', email: 'student2@example.com' };
const lookalike = { uid: 'fake', email: 'Teacher@Example.com.evil.test' };

// ---------------------------------------------------------------- the class project: grades, attendance, stamps
describe('class project: only the teacher can read or change anything', () => {
  let env;
  before(async () => {
    env = await initializeTestEnvironment({ projectId: 'demo-insinya-class',
      firestore: { rules: rulesFor('rulesMain', TEACHER), host, port: Number(port) } });
  });
  after(() => env.cleanup());
  beforeEach(async () => {
    await env.clearFirestore();
    await env.withSecurityRulesDisabled(async c => {
      const db = c.firestore();
      await setDoc(doc(db, 'roster/s01'), { name: 'Reyes, Ana', sch: '99-1001', blk: 'BSIT 1A' });
      await setDoc(doc(db, 'gbs/quiz1'), { s: { s01: 7 } });
      await setDoc(doc(db, 'awd/2026-12-17'), { e: { a1: { sid: 's01', pts: 3 } } });
    });
  });

  test('the teacher can read and change grades', async () => {
    const db = as(env, teacher);
    await assertSucceeds(getDoc(doc(db, 'gbs/quiz1')));
    await assertSucceeds(setDoc(doc(db, 'gbs/quiz1'), { s: { s01: 9 } }));
    await assertSucceeds(deleteDoc(doc(db, 'awd/2026-12-17')));
  });
  test('a student signed in with Google cannot change a grade', async () => {
    const db = as(env, student);
    await assertFails(setDoc(doc(db, 'gbs/quiz1'), { s: { s01: 10 } }));
    await assertFails(updateDoc(doc(db, 'gbs/quiz1'), { 's.s01': 10 }));
    await assertFails(deleteDoc(doc(db, 'gbs/quiz1')));
  });
  test('a student cannot give themselves stamps or attendance', async () => {
    const db = as(env, student);
    await assertFails(setDoc(doc(db, 'awd/2026-12-18'), { e: { x: { sid: 's01', pts: 99 } } }));
    await assertFails(setDoc(doc(db, 'att/BSIT-1A'), { d: { '20261218': { s01: 'p' } } }));
    await assertFails(setDoc(doc(db, 'roster/s99'), { name: 'Fake, Student' }));
  });
  test('a student cannot read grades, the class list or any record', async () => {
    const db = as(env, student);
    await assertFails(getDoc(doc(db, 'gbs/quiz1')));
    await assertFails(getDoc(doc(db, 'roster/s01')));
    await assertFails(getDocs(collection(db, 'roster')));
  });
  test('someone not signed in can do nothing', async () => {
    const db = as(env, 'nobody');
    await assertFails(getDoc(doc(db, 'gbs/quiz1')));
    await assertFails(setDoc(doc(db, 'gbs/quiz1'), { s: { s01: 10 } }));
  });
  test('the teacher\'s email without Google\'s verification is refused', async () => {
    const db = as(env, teacherUnverified);
    await assertFails(getDoc(doc(db, 'gbs/quiz1')));
    await assertFails(setDoc(doc(db, 'gbs/quiz1'), { s: { s01: 10 } }));
  });
  test('a look-alike email is refused', async () => {
    const db = as(env, lookalike);
    await assertFails(setDoc(doc(db, 'gbs/quiz1'), { s: { s01: 10 } }));
  });
});

// ---------------------------------------------------------------- the students' page project
for (const [name, label] of [['rulesPub', 'students\' page rules'], ['rulesHelp', 'students\' page rules with the help inbox']]) {
  describe('students\' page project (' + label + ')', () => {
    let env;
    before(async () => {
      env = await initializeTestEnvironment({ projectId: 'demo-insinya-' + name.toLowerCase(),
        firestore: { rules: rulesFor(name, TEACHER), host, port: Number(port) } });
    });
    after(() => env.cleanup());
    beforeEach(async () => {
      await env.clearFirestore();
      await env.withSecurityRulesDisabled(async c => {
        await setDoc(doc(c.firestore(), 'pub/d0'), { j: '{"r":{},"b":{}}' });
      });
    });

    test('anyone can read the published (encrypted) data', async () => {
      await assertSucceeds(getDoc(doc(as(env, 'nobody'), 'pub/d0')));
      await assertSucceeds(getDoc(doc(as(env, student), 'pub/d0')));
    });
    test('only the teacher can publish or change it', async () => {
      await assertSucceeds(setDoc(doc(as(env, teacher), 'pub/d0'), { j: '{}' }));
      await assertFails(setDoc(doc(as(env, student), 'pub/d0'), { j: '{"forged":true}' }));
      await assertFails(setDoc(doc(as(env, 'nobody'), 'pub/d0'), { j: '{"forged":true}' }));
      await assertFails(deleteDoc(doc(as(env, student), 'pub/d0')));
      await assertFails(setDoc(doc(as(env, teacherUnverified), 'pub/d0'), { j: '{}' }));
    });
    test('nothing outside the published data can be read or written', async () => {
      await assertFails(getDoc(doc(as(env, student), 'other/x')));
      await assertFails(setDoc(doc(as(env, student), 'other/x'), { a: 1 }));
    });
  });
}

// ---------------------------------------------------------------- the help inbox (teachers write to the developer)
describe('help inbox', () => {
  let env;
  const msg = (who, extra) => Object.assign({ uid: who.uid, email: who.email, name: 'T', school: 'S', cat: 'q',
    text: 'How do I add a block?', at: 1, from: 't', v: 'v86', dev: 'phone', hasImg: false }, extra || {});
  before(async () => {
    env = await initializeTestEnvironment({ projectId: 'demo-insinya-help',
      firestore: { rules: rulesFor('rulesHelp', TEACHER), host, port: Number(port) } });
  });
  after(() => env.cleanup());
  beforeEach(() => env.clearFirestore());

  test('a signed-in teacher can send a message and read only their own', async () => {
    await assertSucceeds(setDoc(doc(as(env, student), 'help/m1'), msg(student)));
    await assertSucceeds(getDoc(doc(as(env, student), 'help/m1')));
    await assertFails(getDoc(doc(as(env, student2), 'help/m1')));
  });
  test('a message cannot pretend to come from someone else', async () => {
    await assertFails(setDoc(doc(as(env, student), 'help/m2'), msg(student, { uid: student2.uid })));
    await assertFails(setDoc(doc(as(env, student), 'help/m3'), msg(student, { email: student2.email })));
  });
  test('a message cannot carry extra fields, a wrong sender type or more than 4,000 characters', async () => {
    await assertFails(setDoc(doc(as(env, student), 'help/m4'), msg(student, { admin: true })));
    await assertFails(setDoc(doc(as(env, student), 'help/m5'), msg(student, { from: 'd' })));
    await assertFails(setDoc(doc(as(env, student), 'help/m6'), msg(student, { text: 'x'.repeat(4001) })));
  });
  test('nobody but the developer can change or delete a message', async () => {
    await env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), 'help/m7'), msg(student)));
    await assertFails(updateDoc(doc(as(env, student), 'help/m7'), { text: 'changed' }));
    await assertFails(deleteDoc(doc(as(env, student), 'help/m7')));
    await assertSucceeds(updateDoc(doc(as(env, teacher), 'help/m7'), { text: 'answered' }));
  });
  test('screenshots are limited in size and to their sender', async () => {
    await assertSucceeds(setDoc(doc(as(env, student), 'helpimg/i1'), { uid: student.uid, img: 'x'.repeat(1000) }));
    await assertFails(setDoc(doc(as(env, student), 'helpimg/i2'), { uid: student.uid, img: 'x'.repeat(400001) }));
    await assertFails(getDoc(doc(as(env, student2), 'helpimg/i1')));
  });
  test('signed-out visitors and unverified emails cannot write', async () => {
    await assertFails(setDoc(doc(as(env, 'nobody'), 'help/m8'), msg({ uid: 'x', email: 'x@example.com' })));
    const unv = { uid: 'u9', email: 'u9@example.com', verified: false };
    await assertFails(setDoc(doc(as(env, unv), 'help/m9'), msg(unv)));
  });
  test('the inbox settings belong to the developer only', async () => {
    await assertFails(setDoc(doc(as(env, student), 'helpmeta/x'), { a: 1 }));
    await assertSucceeds(setDoc(doc(as(env, teacher), 'helpmeta/x'), { a: 1 }));
  });
});
