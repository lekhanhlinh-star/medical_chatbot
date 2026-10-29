import test from 'node:test'
import assert from 'node:assert/strict'
import { PATIENT_CASES, getPatientCase } from '../src/data/patientCases.js'

test('five accepted cases retain distinct backend IDs and patient avatars', () => {
  assert.deepEqual(PATIENT_CASES.map(({ id }) => id), ['gdm', 'gdm2', 'ppd', 'ckd', 'ckd2'])
  assert.equal(new Set(PATIENT_CASES.map(({ image }) => image)).size, 5)
  assert.equal(getPatientCase('ckd2').title, '慢性腎臟病教案2')
  assert.equal(getPatientCase('ckd2').roleType, 'dietitian')
  assert.match(getPatientCase('ckd2').image, /CKD2_patient\.png$/)
  assert.equal(getPatientCase('ckd').roleGender, 'male')
  assert.equal(getPatientCase('unknown').id, 'gdm')
})
