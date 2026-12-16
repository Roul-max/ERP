import pool from '../src/config/db';
import * as financeService from '../src/services/finance.service';

jest.mock('../src/config/db');

const mockQuery = pool.query as jest.Mock;

describe('financeService.createFee', () => {
  it('inserts and returns the fee', async () => {
    const fee = { id: 'f1', student_id: 's1', amount: 95000, type: 'Tuition', status: 'Pending' };
    mockQuery.mockResolvedValueOnce({ rows: [fee] });

    const result = await financeService.createFee({ student: 's1', amount: 95000, type: 'Tuition', dueDate: '2025-07-15' });
    expect(result).toMatchObject({ amount: 95000, type: 'Tuition', status: 'Pending' });
  });
});

describe('financeService.getFeesByStudent', () => {
  it('throws if student not found', async () => {
    mockQuery.mockResolvedValueOnce({ rows: [] });
    await expect(financeService.getFeesByStudent('u_nobody')).rejects.toThrow('Student not found');
  });

  it('returns fees for a valid student', async () => {
    mockQuery
      .mockResolvedValueOnce({ rows: [{ id: 's1' }] })
      .mockResolvedValueOnce({ rows: [{ id: 'f1', amount: 95000, status: 'Paid' }] });

    const result = await financeService.getFeesByStudent('u1');
    expect(result).toHaveLength(1);
    expect(result[0].status).toBe('Paid');
  });
});

describe('financeService.payFee', () => {
  it('throws if fee not found', async () => {
    mockQuery.mockResolvedValueOnce({ rows: [] });
    await expect(financeService.payFee('bad-id', 'TXN123')).rejects.toThrow('Fee not found');
  });

  it('throws if fee already paid', async () => {
    mockQuery.mockResolvedValueOnce({ rows: [{ status: 'Paid' }] });
    await expect(financeService.payFee('f1', 'TXN123')).rejects.toThrow('already paid');
  });

  it('marks fee as paid and returns updated row', async () => {
    mockQuery
      .mockResolvedValueOnce({ rows: [{ status: 'Pending' }] })
      .mockResolvedValueOnce({ rows: [{ id: 'f1', status: 'Paid', transaction_id: 'TXN123' }] });

    const result = await financeService.payFee('f1', 'TXN123');
    expect(result.status).toBe('Paid');
    expect(result.transaction_id).toBe('TXN123');
  });
});
