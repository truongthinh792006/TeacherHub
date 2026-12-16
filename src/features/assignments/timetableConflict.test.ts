import { describe, it, expect } from 'vitest';
import { detectTimetableSlotConflict, hasCellConflict } from './timetableConflict';
import { TimetableSlot } from '../../types';

const baseSlot: TimetableSlot = {
  id: 'tkb-1',
  dayOfWeek: 2,
  session: 'morning',
  period: 1,
  teacherId: 'gv-1',
  teacherName: 'Bùi Thị Yến Nhi',
  subject: 'Tin học',
  className: '10A1',
  room: 'PM1',
  createdAt: 1000,
  updatedAt: 1000,
};

describe('timetableConflict', () => {
  it('phát hiện trùng phòng máy cùng thứ/buổi/tiết', () => {
    const err = detectTimetableSlotConflict([baseSlot], {
      dayOfWeek: 2,
      session: 'morning',
      period: 1,
      room: 'pm1',
      teacherId: 'gv-2',
      teacherName: 'Đặng Thị Thúy Giang',
    });
    expect(err).toContain('Phòng PM1');
    expect(err).toContain('Bùi Thị Yến Nhi');
  });

  it('phát hiện trùng giáo viên dạy 2 lớp cùng tiết', () => {
    const err = detectTimetableSlotConflict([baseSlot], {
      dayOfWeek: 2,
      session: 'morning',
      period: 1,
      room: 'PM2',
      teacherId: 'gv-1',
      teacherName: 'Bùi Thị Yến Nhi',
    });
    expect(err).toContain('Bùi Thị Yến Nhi');
    expect(err).toContain('10A1');
  });

  it('cho phép nhiều lớp học lý thuyết ở LỚP HỌC cùng tiết nếu khác giáo viên', () => {
    const theorySlot: TimetableSlot = { ...baseSlot, room: 'Lớp học' };
    const err = detectTimetableSlotConflict([theorySlot], {
      dayOfWeek: 2,
      session: 'morning',
      period: 1,
      room: 'Lớp học',
      teacherId: 'gv-2',
      teacherName: 'Bùi Thị Kiều Oanh',
    });
    expect(err).toBeNull();
  });

  it('cho phép cùng phòng máy nhưng khác tiết hoặc khác buổi', () => {
    const err = detectTimetableSlotConflict([baseSlot], {
      dayOfWeek: 2,
      session: 'afternoon',
      period: 1,
      room: 'PM1',
      teacherId: 'gv-2',
    });
    expect(err).toBeNull();
  });

  it('hasCellConflict trả true khi trùng phòng máy hoặc trùng giáo viên', () => {
    const dupRoom: TimetableSlot = { ...baseSlot, id: 'tkb-2', teacherId: 'gv-2' };
    expect(hasCellConflict([baseSlot, dupRoom])).toBe(true);

    const validPair: TimetableSlot = { ...baseSlot, id: 'tkb-3', teacherId: 'gv-2', room: 'PM2' };
    expect(hasCellConflict([baseSlot, validPair])).toBe(false);
  });
});
