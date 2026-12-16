import pool from '../src/config/db';
import * as examService from '../src/services/exam.service';

jest.mock('../src/config/db');

const mockQuery = pool.query as jest.Mock;

describe('examService.createExam', () => {
  it('inserts and returns the exam', async () => {
    const exam = { id: 'e1', course_id: 'c1', name: 'Midterm', date: '2025-06-01', total_marks: 100 };
    mockQuery.mockResolvedValueOnce({ rows: [exam] });

    const result = await examService.createExam({ course: 'c1', name: 'Midterm', date: '2025-06-01', totalMarks: 100 });
    expect(result).toMatchObject({ name: 'Midterm', total_marks: 100 });
  });
});

describe('examService.addResult', () => {
  it('throws if exam not found', async () => {
    mockQuery.mockResolvedValueOnce({ rows: [] });
    await expect(examService.addResult({ exam: 'bad', student: 's1', marksObtained: 80 })).rejects.toThrow('Exam not found');
  });

  it('calculates grade and upserts result', async () => {
    mockQuery
      .mockResolvedValueOnce({ rows: [{ total_marks: 100 }] })
      .mockResolvedValueOnce({ rows: [{ id: 'r1', marks_obtained: 92, grade: 'A+' }] });

    const result = await examService.addResult({ exam: 'e1', student: 's1', marksObtained: 92 });
    expect(result.grade).toBe('A+');
  });
});

describe('examService.getStudentResults', () => {
  it('throws if student not found', async () => {
    mockQuery.mockResolvedValueOnce({ rows: [] });
    await expect(examService.getStudentResults('u_nobody')).rejects.toThrow('Student not found');
  });
});
