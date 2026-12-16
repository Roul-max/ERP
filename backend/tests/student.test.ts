import pool from '../src/config/db';
import * as studentService from '../src/services/student.service';

jest.mock('../src/config/db');

const mockQuery = pool.query as jest.Mock;
const mockConnect = pool.connect as jest.Mock;

describe('studentService.getAllStudents', () => {
  it('returns paginated students', async () => {
    mockQuery
      .mockResolvedValueOnce({ rows: [{ count: '2' }] })
      .mockResolvedValueOnce({
        rows: [
          { id: 's1', user_id: 'u1', user_name: 'Alice', user_email: 'alice@test.com', department: 'CS', batch: '2024', is_active: true, roll_number: 'R001', contact_number: null, address: null, created_at: new Date(), updated_at: new Date() },
          { id: 's2', user_id: 'u2', user_name: 'Bob',   user_email: 'bob@test.com',   department: 'EE', batch: '2024', is_active: true, roll_number: 'R002', contact_number: null, address: null, created_at: new Date(), updated_at: new Date() },
        ],
      });

    const result = await studentService.getAllStudents({ page: '1', limit: '10' });
    expect(result.total).toBe(2);
    expect(result.students).toHaveLength(2);
    expect(result.students[0].user.name).toBe('Alice');
  });

  it('filters by department', async () => {
    mockQuery
      .mockResolvedValueOnce({ rows: [{ count: '1' }] })
      .mockResolvedValueOnce({
        rows: [{ id: 's1', user_id: 'u1', user_name: 'Alice', user_email: 'alice@test.com', department: 'CS', batch: '2024', is_active: true, roll_number: 'R001', contact_number: null, address: null, created_at: new Date(), updated_at: new Date() }],
      });

    const result = await studentService.getAllStudents({ department: 'CS' });
    expect(result.total).toBe(1);
    expect(result.students[0].department).toBe('CS');
  });
});

describe('studentService.deleteStudent', () => {
  it('throws if student not found', async () => {
    mockQuery.mockResolvedValueOnce({ rows: [] });
    await expect(studentService.deleteStudent('nonexistent')).rejects.toThrow('Student not found');
  });

  it('deletes the user row on success', async () => {
    mockQuery
      .mockResolvedValueOnce({ rows: [{ user_id: 'u1' }] })
      .mockResolvedValueOnce({ rows: [] });

    await expect(studentService.deleteStudent('s1')).resolves.toBeUndefined();
    expect(mockQuery).toHaveBeenCalledWith(expect.stringContaining('DELETE FROM users'), ['u1']);
  });
});
