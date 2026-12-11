import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { ALLOWED_TRANSITIONS, canTransition, OrderStatus, transitionSources } from './order-status.js';
import { ORDER_FLOW_TRANSITIONS, ORDER_STATUSES } from './order-status.test.constants.js';

function isOrderFlowTransition(from: OrderStatus, to: OrderStatus): boolean {
  return ORDER_FLOW_TRANSITIONS.some(([flowFrom, flowTo]) => flowFrom === from && flowTo === to);
}

describe('canTransition', () => {
  for (const from of ORDER_STATUSES) {
    for (const to of ORDER_STATUSES) {
      const allowed = isOrderFlowTransition(from, to);

      it(`${allowed ? 'allows' : 'forbids'} ${OrderStatus[from]} → ${OrderStatus[to]}`, () => {
        assert.equal(canTransition(from, to), allowed);
      });
    }
  }
});

describe('ALLOWED_TRANSITIONS', () => {
  it('has the targets of the order flow for every status', () => {
    for (const from of ORDER_STATUSES) {
      const flowTargets = ORDER_FLOW_TRANSITIONS.filter(([flowFrom]) => flowFrom === from).map(([, to]) => to);

      assert.deepEqual(new Set(ALLOWED_TRANSITIONS[from]), new Set(flowTargets));
    }
  });
});

describe('transitionSources', () => {
  for (const to of ORDER_STATUSES) {
    const flowSources = ORDER_FLOW_TRANSITIONS.filter(([, flowTo]) => flowTo === to).map(([from]) => from);

    it(`gives the sources of ${OrderStatus[to]}`, () => {
      assert.deepEqual(new Set(transitionSources(to)), new Set(flowSources));
    });
  }
});
