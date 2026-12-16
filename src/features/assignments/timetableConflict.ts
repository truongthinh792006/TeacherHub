import { DayOfWeek, PeriodIndex, TimetableSession, TimetableSlot } from '../../types';

/**
 * Kiểm tra xung đột lịch phòng máy hoặc giáo viên trước khi thêm tiết vào Thời khóa biểu.
 */
export function detectTimetableSlotConflict(
  existingSlots: TimetableSlot[],
  candidate: {
    dayOfWeek: DayOfWeek;
    session: TimetableSession;
    period: PeriodIndex;
    room: string;
    teacherId: string;
    teacherName?: string;
  },
): string | null {
  const normalizedRoom = candidate.room.trim().toUpperCase();
  const sameCell = existingSlots.filter(
    (s) =>
      s.dayOfWeek === candidate.dayOfWeek &&
      s.session === candidate.session &&
      s.period === candidate.period,
  );

  const roomConflict =
    normalizedRoom && normalizedRoom !== 'LỚP HỌC'
      ? sameCell.find((s) => (s.room || '').trim().toUpperCase() === normalizedRoom)
      : undefined;
  if (roomConflict) {
    return `Phòng ${normalizedRoom} đã có ${roomConflict.teacherName} đặt dạy lớp ${roomConflict.className} vào tiết này.`;
  }

  const teacherConflict = sameCell.find((s) => s.teacherId === candidate.teacherId);
  if (teacherConflict) {
    return `${candidate.teacherName || 'Giáo viên'} đã có lịch dạy lớp ${teacherConflict.className} vào tiết này.`;
  }

  return null;
}

/**
 * Kiểm tra một ô Thời khóa biểu có bị trùng phòng máy hoặc trùng giáo viên không.
 */
export function hasCellConflict(slots: TimetableSlot[]): boolean {
  if (slots.length < 2) return false;
  const rooms = slots
    .map((s) => (s.room || '').trim().toUpperCase())
    .filter((r) => r && r !== 'LỚP HỌC');
  if (new Set(rooms).size < rooms.length) return true;
  const teachers = slots.map((s) => s.teacherId);
  return new Set(teachers).size < teachers.length;
}
