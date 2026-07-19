import * as db from '#server/db';
import { loadMappings } from '#server/db/mappings';
import { app } from '#server/payees/app';
import { createSchedule, updateSchedule } from '#server/schedules/app';
import {
  insertRule,
  loadRules,
  resetState,
} from '#server/transactions/transaction-rules';

beforeEach(async () => {
  await global.emptyDatabase()();
  resetState();
  await loadMappings();
  await loadRules();
});

describe('payees app', () => {
  describe('payees-get-rule-counts', () => {
    it('counts payee rules but excludes rules linked to completed schedules', async () => {
      const activePayeeId = await db.insertPayee({ name: 'Active Payee' });
      const completedPayeeId = await db.insertPayee({
        name: 'Completed Payee',
      });

      await insertRule({
        stage: 'pre',
        conditionsOp: 'and',
        conditions: [{ op: 'is', field: 'payee', value: activePayeeId }],
        actions: [{ op: 'set', field: 'category', value: null }],
      });

      const scheduleId = await createSchedule({
        conditions: [
          { op: 'is', field: 'payee', value: completedPayeeId },
          { op: 'is', field: 'date', value: '2020-12-20' },
        ],
      });
      await updateSchedule({
        schedule: { id: scheduleId, completed: true },
      });

      const counts = await app.handlers['payees-get-rule-counts']();

      expect(counts[activePayeeId]).toBe(1);
      expect(counts[completedPayeeId]).toBeUndefined();
    });
  });

  describe('payees-get-transaction-counts', () => {
    it('counts unique parent transactions for each payee', async () => {
      const accountId = await db.insertAccount({ name: 'Checking' });
      const payeeId = await db.insertPayee({ name: 'Groceries' });
      const secondPayeeId = await db.insertPayee({ name: 'Household' });

      await db.insertTransaction({
        account: accountId,
        payee: payeeId,
        date: '2026-01-01',
        amount: -100,
      });
      await db.insertTransaction({
        account: accountId,
        payee: payeeId,
        date: '2026-01-02',
        amount: -200,
      });

      const splitParentId = await db.insertTransaction({
        account: accountId,
        date: '2026-01-03',
        amount: -300,
        is_parent: true,
      });
      await db.insertTransaction({
        account: accountId,
        payee: payeeId,
        amount: -100,
        is_child: true,
        parent_id: splitParentId,
      });
      await db.insertTransaction({
        account: accountId,
        payee: payeeId,
        amount: -50,
        is_child: true,
        parent_id: splitParentId,
      });
      await db.insertTransaction({
        account: accountId,
        payee: secondPayeeId,
        amount: -150,
        is_child: true,
        parent_id: splitParentId,
      });

      const counts = await app.handlers['payees-get-transaction-counts']();

      expect(counts[payeeId]).toBe(3);
      expect(counts[secondPayeeId]).toBe(1);
    });
  });
});
