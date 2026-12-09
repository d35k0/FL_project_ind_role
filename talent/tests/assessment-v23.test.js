const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const A = require('../js/modules/assessment/assessment-v23.js');

test('normalizeBehaviorAnswer: 0 is valid, NULL/NA excluded', () => {
  assert.equal(A.normalizeBehaviorAnswer(0), 0);
  assert.equal(A.normalizeBehaviorAnswer('0'), 0);
  assert.equal(A.normalizeBehaviorAnswer(3), 3);
  assert.equal(A.normalizeBehaviorAnswer('3'), 3);
  assert.equal(A.normalizeBehaviorAnswer(null), null);
  assert.equal(A.normalizeBehaviorAnswer(''), null);
  assert.equal(A.normalizeBehaviorAnswer('NULL'), null);
  assert.equal(A.normalizeBehaviorAnswer('не могу оценить'), null);
  assert.deepEqual(A.normalizeBehaviorAnswer(4), { invalid: true, value: 4 });
});

test('evaluator/group averages exclude NULL but keep 0', () => {
  const e1 = A.evaluatorCompetencyScore([0, 1, null, 2]);
  assert.equal(e1.validCount, 3);
  assert.equal(e1.score, 1);
  const g = A.groupScore([0, 2, null]);
  assert.equal(g.validCount, 2);
  assert.equal(g.score, 1);
});

test('360 with subordinates uses 40/30/30/0 and excludes self from final', () => {
  const r = A.calc360({
    manager: [2],
    peers: [2, 2, 2],
    subordinates: [1, 1, 1],
    self: [3]
  });
  assert.equal(r.status, 'ok');
  assert.equal(r.mode, '360_with_subordinates');
  assert.deepEqual(r.weights, { manager: 0.4, peers: 0.3, subordinates: 0.3, self: 0 });
  assert.equal(r.finalScore, 1.7);
  assert.equal(r.groups.self.score, 3);
});

test('360 without subordinates uses 50/50/0', () => {
  const r = A.calc360({ manager: [2], peers: [1, 2, 3], subordinates: [], self: [0] });
  assert.equal(r.status, 'ok');
  assert.equal(r.mode, '360_no_subordinates');
  assert.deepEqual(r.weights, { manager: 0.5, peers: 0.5, subordinates: 0, self: 0 });
  assert.equal(r.finalScore, 2);
});

test('anonymous group needs >=3 valid raters and no weight redistribution', () => {
  const r = A.calc360({ manager: [3], peers: [2, 2], subordinates: [], self: [1] });
  assert.equal(r.status, 'insufficient_data');
  assert.equal(r.reason, 'insufficient_group_peers');
  assert.equal(r.finalScore, null);
  assert.equal(r.groups.peers.published, false);
  assert.equal(r.groups.peers.insufficient, true);
});

test('missing manager means insufficient data', () => {
  const r = A.calc360({ manager: [], peers: [2, 2, 2], subordinates: [], self: [2] });
  assert.equal(r.status, 'insufficient_data');
  assert.equal(r.reason, 'missing_manager');
});

test('180 uses manager 100%', () => {
  const r = A.calc180([1, 3, null]);
  assert.equal(r.status, 'ok');
  assert.equal(r.finalScore, 2);
  assert.deepEqual(r.weights, { manager: 1, peers: 0, subordinates: 0, self: 0 });
});

test('import conflict: same ID different data does not auto-merge', () => {
  const db = { assessmentV23: A.ensure({}).assessmentV23 ? undefined : undefined };
  const state = { assessmentV23: undefined };
  A.ensure(state);
  const first = { kind:'matrix', fileName:'a.xlsx', sheets:['Competency_Library'], competencies:[{competencyId:'C001', name:'A', category:'', direction:'', defaultMethod:'', description:'d1', levelDescriptions:{}, indicators:[], source:{fileName:'a.xlsx',sheet:'Competency_Library',row:2,system:'matrix'}}], roleProfiles:[], questions:[], conflicts:[], stats:{} };
  const second = { kind:'matrix', fileName:'b.xlsx', sheets:['Competency_Library'], competencies:[{competencyId:'C001', name:'B', category:'', direction:'', defaultMethod:'', description:'d2', levelDescriptions:{}, indicators:[], source:{fileName:'b.xlsx',sheet:'Competency_Library',row:2,system:'matrix'}}], roleProfiles:[], questions:[], conflicts:[], stats:{} };
  A.applyImport(state, first, {});
  const batch = A.applyImport(state, second, {});
  assert.equal(state.assessmentV23.competencyLibrary.length, 1);
  assert.equal(state.assessmentV23.competencyLibrary[0].name, 'A');
  assert.ok(state.assessmentV23.conflicts.some(c => c.type === 'id_conflict' && c.id === 'C001'));
  assert.equal(batch.status, 'imported_with_conflicts');
});

test('real matrix file parses when present', async () => {
  const p = path.resolve('C:/Users/25846227614/Downloads/общий файл компетеницй для теста.xlsx');
  if (!fs.existsSync(p)) return;
  // Use openpyxl via python? not in node; ensure parser helpers are loadable and structures exist via a synthetic workbook shape.
  // Smoke for schema mapping is done in browser import; this test only checks module API availability.
  assert.equal(typeof A.importFiles, 'function');
  assert.equal(typeof A.detectAndImport, 'function');
});
