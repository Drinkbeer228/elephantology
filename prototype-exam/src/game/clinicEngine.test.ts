import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyInspection,
  applyReward,
  buildConclusionOptions,
  CALMNESS_RESUME_THRESHOLD,
  CALMNESS_STEP_AWAY_THRESHOLD,
  CONDITIONS,
  CONDITION_ORDER,
  createClinicSession,
  getProtocolReadiness,
  submitClinicReport,
  TOOLS,
  ZONES,
} from './clinicEngine';

test('session creates 3 unique clinical conclusion options containing the true condition', () => {
  for (const cond of CONDITION_ORDER) {
    const session = createClinicSession({ caseNumber: 3, conditionId: cond });
    assert.equal(session.conclusionOptions.length, 3);
    assert.equal(new Set(session.conclusionOptions).size, 3);
    assert.ok(session.conclusionOptions.includes(cond));
  }
});

test('buildConclusionOptions rotates answer positions deterministically', () => {
  const a = buildConclusionOptions('ear_overheat', 1);
  const b = buildConclusionOptions('ear_overheat', 2);
  assert.equal(a.length, 3);
  assert.equal(b.length, 3);
  assert.notDeepEqual(a, b);
});

test('rushing invasive tools reduces calmness more than steady paced exams with prior hand contact', () => {
  let steady = createClinicSession({ caseNumber: 1, conditionId: 'sole_dryness' });
  steady = { ...steady, selectedTool: 'hands' };
  const contactRes = applyInspection(steady, 'feet', 1000);
  const afterContact = { ...contactRes.nextState, selectedTool: 'hoof_pick' as const };
  const steadyPick = applyInspection(afterContact, 'feet', 4000);

  let rushed = createClinicSession({ caseNumber: 1, conditionId: 'sole_dryness' });
  rushed = { ...rushed, selectedTool: 'hoof_pick', lastActionTimestampMs: 1000 };
  const rushedPick = applyInspection(rushed, 'feet', 1400);

  assert.ok(
    rushedPick.entry!.calmnessDelta < steadyPick.entry!.calmnessDelta,
    'Rushed hoof pick should reduce calmness more sharply than calm paced check after hand contact'
  );
});

test('dropping calmness below 30% causes Margo to step away and blocks exams until rewarded', () => {
  let state = createClinicSession({ caseNumber: 1, conditionId: 'ear_overheat' });
  state = { ...state, calmness: 36, selectedTool: 'hoof_pick', lastActionTimestampMs: 1000 };

  const dropRes = applyInspection(state, 'ears', 1500);
  assert.equal(dropRes.triggeredStepAway, true);
  assert.equal(dropRes.nextState.elephantSteppedAway, true);
  assert.ok(dropRes.nextState.calmness < CALMNESS_STEP_AWAY_THRESHOLD);

  // Blocked while stepped away
  const blocked = applyInspection(dropRes.nextState, 'ears', 5000);
  assert.equal(blocked.blockedByStress, true);
  assert.equal(blocked.entry, null);

  // Reward restores calmness and resumes once >= threshold
  let rewarded = applyReward(dropRes.nextState, 6000);
  if (rewarded.nextState.calmness < CALMNESS_RESUME_THRESHOLD) {
    rewarded = applyReward(rewarded.nextState, 8000);
  }
  assert.equal(rewarded.nextState.elephantSteppedAway, false);
  assert.ok(rewarded.nextState.calmness >= CALMNESS_RESUME_THRESHOLD);
});

test('ear_overheat key clue unlocks conclusion readiness and evaluates report accurately', () => {
  let state = createClinicSession({ caseNumber: 2, conditionId: 'ear_overheat' });
  assert.equal(getProtocolReadiness(state).readyForConclusion, false);

  state = { ...state, selectedTool: 'thermal' };
  const res = applyInspection(state, 'ears', 3000);
  assert.equal(res.entry?.isKeyClue, true);
  assert.equal(res.entry?.severity, 'notable');
  assert.equal(getProtocolReadiness(res.nextState).readyForConclusion, true);

  const submitted = submitClinicReport(res.nextState, 'ear_overheat', 0);
  assert.equal(submitted.submittedReport?.isCorrect, true);
  assert.ok((submitted.submittedReport?.protocolScore ?? 0) >= 85);
});

test('healthy condition requires inspecting at least 3 zones with an instrument to unlock conclusion', () => {
  let state = createClinicSession({ caseNumber: 4, conditionId: 'healthy' });
  state = { ...state, selectedTool: 'hands' };
  state = applyInspection(state, 'ears', 1000).nextState;
  state = applyInspection(state, 'trunk', 3000).nextState;
  state = applyInspection(state, 'flanks', 5000).nextState;
  // Still only hands used
  assert.equal(getProtocolReadiness(state).readyForConclusion, false);

  state = { ...state, selectedTool: 'thermal' };
  state = applyInspection(state, 'ears', 8000).nextState;
  assert.equal(getProtocolReadiness(state).readyForConclusion, true);
});

test('all visible clinical text metadata contains strictly Russian (no Latin characters)', () => {
  const latinPattern = /[A-Za-z]/;
  for (const zone of ZONES) {
    assert.equal(latinPattern.test(zone.name), false, `Zone name has Latin: ${zone.name}`);
    assert.equal(latinPattern.test(zone.subtitle), false, `Zone subtitle has Latin: ${zone.subtitle}`);
  }
  for (const tool of TOOLS) {
    assert.equal(latinPattern.test(tool.name), false, `Tool name has Latin: ${tool.name}`);
    assert.equal(latinPattern.test(tool.subtitle), false, `Tool subtitle has Latin: ${tool.subtitle}`);
    assert.equal(latinPattern.test(tool.calmnessLabel), false, `Tool calmness label has Latin`);
  }
  for (const cond of Object.values(CONDITIONS)) {
    assert.equal(latinPattern.test(cond.title), false, `Condition title has Latin: ${cond.title}`);
    assert.equal(latinPattern.test(cond.shortSummary), false, `Condition summary has Latin`);
    assert.equal(latinPattern.test(cond.clinicalExplanation), false, `Condition explanation has Latin`);
    assert.equal(latinPattern.test(cond.careRecommendation), false, `Condition care has Latin`);
  }
});
