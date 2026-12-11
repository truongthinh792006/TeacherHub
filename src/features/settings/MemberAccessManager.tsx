import React, { useCallback, useEffect, useState } from 'react';
import {
  Users,
  UserPlus,
  Trash2,
  RefreshCw,
  Shield,
  Lock,
  Unlock,
} from 'lucide-react';
import { useAppContext } from '../../app/AppContext';
import { FirebaseService } from '../../lib/firebase.service';
import { AllowedUserRecord, UserRole } from '../../types';

/**
 * Bảng quản lý danh sách Gmail được phép truy cập TeacherHub.
 * Chỉ hiển thị và cho phép thao tác đối với Tổ trưởng (role === 'leader').
 */
export function MemberAccessManager() {
  const { firebaseAuth, showAlert, showConfirm, inputClass, btnPrimary } = useAppContext();

  const [members, setMembers] = useState<AllowedUserRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [emailsInput, setEmailsInput] = useState<string>('');
  const [newRole, setNewRole] = useState<UserRole>('member');

  const loadMembers = useCallback(async () => {
    setLoading(true);
    try {
      const list = await FirebaseService.listAllowedUsers();
      setMembers(list);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không thể tải danh sách tổ viên.';
      showAlert('Lỗi tải danh sách', msg);
    } finally {
      setLoading(false);
    }
  }, [showAlert]);

  useEffect(() => {
    if (firebaseAuth.isLeader) {
      loadMembers();
    }
  }, [firebaseAuth.isLeader, loadMembers]);

  if (!firebaseAuth.isLeader) return null;

  const handleAddMembers = async (e: React.FormEvent) => {
    e.preventDefault();
    const rawTokens = emailsInput
      .split(/[\n,;]+/)
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    const uniqueEmails = Array.from(new Set(rawTokens));
    const validEmails = uniqueEmails.filter((email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email));
    const invalidEmails = uniqueEmails.filter((email) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email));

    if (validEmails.length === 0) {
      showAlert('Email không hợp lệ', 'Vui lòng nhập ít nhất 1 địa chỉ Gmail hợp lệ.');
      return;
    }

    setSubmitting(true);
    try {
      const addedBy = firebaseAuth.user?.email || 'leader';
      await Promise.all(
        validEmails.map((email) =>
          FirebaseService.upsertAllowedUser({
            email,
            role: newRole,
            active: true,
            addedBy,
          }),
        ),
      );
      setEmailsInput('');
      await loadMembers();

      const extraNote =
        invalidEmails.length > 0
          ? `\n\nBỏ qua ${invalidEmails.length} dòng không đúng định dạng: ${invalidEmails.join(', ')}`
          : '';
      showAlert(
        'Đã cấp quyền',
        `Đã thêm ${validEmails.length} Gmail vào danh sách được phép truy cập.${extraNote}`,
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không thể thêm thành viên.';
      showAlert('Lỗi cấp quyền', msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (item: AllowedUserRecord) => {
    try {
      await FirebaseService.upsertAllowedUser({
        email: item.email,
        role: item.role,
        active: !item.active,
        displayName: item.displayName,
      });
      await loadMembers();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không thể cập nhật trạng thái.';
      showAlert('Lỗi', msg);
    }
  };

  const handleToggleRole = async (item: AllowedUserRecord) => {
    const nextRole: UserRole = item.role === 'leader' ? 'member' : 'leader';
    try {
      await FirebaseService.upsertAllowedUser({
        email: item.email,
        role: nextRole,
        active: item.active,
        displayName: item.displayName,
      });
      await loadMembers();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không thể đổi vai trò.';
      showAlert('Lỗi', msg);
    }
  };

  const handleDelete = (item: AllowedUserRecord) => {
    showConfirm(
      'Xóa quyền truy cập',
      `Xóa Gmail "${item.email}" khỏi danh sách? Người này sẽ không thể đăng nhập vào TeacherHub nữa.`,
      async () => {
        try {
          await FirebaseService.removeAllowedUser(item.email);
          await loadMembers();
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Không thể xóa email.';
          showAlert('Lỗi', msg);
        }
      },
    );
  };

  return (
    <div className="pb-6 border-b border-slate-200 dark:border-slate-700 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <Users className="text-indigo-500" size={20} /> Quản lý Gmail Tổ viên (Tổ trưởng)
          </h3>
          <p className="text-sm text-slate-500 mt-0.5">
            Chỉ những Gmail có trong danh sách dưới đây mới được phép đăng nhập vào TeacherHub.
          </p>
        </div>
        <button
          type="button"
          onClick={loadMembers}
          disabled={loading}
          className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors"
          title="Tải lại danh sách"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* Add Member Form */}
      <form
        onSubmit={handleAddMembers}
        className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 space-y-3"
      >
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
            Thêm Gmail tổ viên (có thể dán nhiều email, cách nhau bằng dấu phẩy hoặc xuống dòng)
          </label>
          <textarea
            rows={2}
            value={emailsInput}
            onChange={(e) => setEmailsInput(e.target.value)}
            placeholder="Ví dụ: giaovien1@gmail.com, giaovien2@gmail.com"
            className={`${inputClass} min-h-[68px] py-2 resize-y`}
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-500">Vai trò:</span>
            <select
              value={newRole}
              onChange={(e) => setNewRole(e.target.value as UserRole)}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="member">Tổ viên</option>
              <option value="leader">Tổ trưởng</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={submitting || !emailsInput.trim()}
            className={`${btnPrimary} text-xs py-2 px-4 min-h-[38px] disabled:opacity-50`}
          >
            <UserPlus size={15} />
            <span>{submitting ? 'Đang thêm...' : 'Thêm vào tổ'}</span>
          </button>
        </div>
      </form>

      {/* Member List */}
      <div className="space-y-2">
        {loading && members.length === 0 ? (
          <p className="text-xs text-slate-500 py-4 text-center">Đang tải danh sách tổ viên...</p>
        ) : members.length === 0 ? (
          <p className="text-xs text-slate-500 py-4 text-center">
            Chưa có tổ viên nào được thêm vào danh sách.
          </p>
        ) : (
          members.map((item) => {
            const isDefaultAdmin = FirebaseService.isDefaultLeader(item.email);
            return (
              <div
                key={item.email}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                      {item.email}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                        item.role === 'leader'
                          ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {item.role === 'leader' ? 'Tổ trưởng' : 'Tổ viên'}
                    </span>
                    {!item.active && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-500 border border-rose-500/20">
                        Đã khóa
                      </span>
                    )}
                    {isDefaultAdmin && (
                      <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                        <Shield size={11} /> Admin mặc định
                      </span>
                    )}
                  </div>
                </div>

                {!isDefaultAdmin && (
                  <div className="flex items-center gap-1.5 self-end sm:self-center">
                    <button
                      type="button"
                      onClick={() => handleToggleRole(item)}
                      className="px-2.5 py-1.5 text-[11px] font-semibold rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors"
                      title="Đổi vai trò Tổ viên / Tổ trưởng"
                    >
                      {item.role === 'leader' ? 'Hạ Tổ viên' : 'Lên Tổ trưởng'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleActive(item)}
                      className={`p-1.5 rounded-lg transition-colors ${
                        item.active
                          ? 'text-amber-600 hover:bg-amber-500/10'
                          : 'text-emerald-600 hover:bg-emerald-500/10'
                      }`}
                      title={item.active ? 'Tạm khóa tài khoản này' : 'Mở khóa tài khoản này'}
                    >
                      {item.active ? <Lock size={15} /> : <Unlock size={15} />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                      title="Xóa khỏi danh sách"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
