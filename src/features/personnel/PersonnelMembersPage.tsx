import React, { useState, useEffect } from 'react';
import {
  Users,
  Download,
  Plus,
  GitFork,
  Edit2,
  ShieldCheck,
  UserX,
  X,
  Phone,
  Mail,
  MapPin,
  CheckCircle,
  KeyRound,
} from 'lucide-react';
import { Member, Role } from '../../types';
import { initialMembers } from '../../lib/mockData';
import { useAppContext } from '../../app/AppContext';

const STORAGE_KEY_MEMBERS = 'tocm_members';

export interface PersonnelMembersPageProps {
  onNavigateToOrgChart?: () => void;
}

export function PersonnelMembersPage({ onNavigateToOrgChart }: PersonnelMembersPageProps) {
  const { isLeader, currentUser } = useAppContext();
  const [members, setMembers] = useState<Member[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_MEMBERS);
      return saved ? JSON.parse(saved) : initialMembers;
    } catch {
      return initialMembers;
    }
  });

  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);

  // Form states
  const [formName, setFormName] = useState<string>('');
  const [formUsername, setFormUsername] = useState<string>('');
  const [formPassword, setFormPassword] = useState<string>('123');
  const [formEmail, setFormEmail] = useState<string>('');
  const [formPhone, setFormPhone] = useState<string>('');
  const [formRole, setFormRole] = useState<Role>('giao_vien');
  const [formSubject, setFormSubject] = useState<string>('Tin học');
  const [formCampus, setFormCampus] = useState<string>('Điểm chính');
  const [formCanApprove, setFormCanApprove] = useState<boolean>(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_MEMBERS, JSON.stringify(members));
    } catch (e) {
      console.error(e);
    }
  }, [members]);

  const openAddModal = () => {
    setEditingMemberId(null);
    setFormName('');
    setFormUsername('');
    setFormPassword('123');
    setFormEmail('');
    setFormPhone('');
    setFormRole('giao_vien');
    setFormSubject('Tin học');
    setFormCampus('Điểm chính');
    setFormCanApprove(false);
    setIsModalOpen(true);
  };

  const openEditModal = (member: Member) => {
    setEditingMemberId(member.id);
    setFormName(member.name);
    setFormUsername(member.username || '');
    setFormPassword(member.password || '123');
    setFormEmail(member.email);
    setFormPhone(member.phone);
    setFormRole(member.role);
    setFormSubject(member.subject);
    setFormCampus(member.campus || 'Điểm chính');
    setFormCanApprove(member.canApproveDocuments);
    setIsModalOpen(true);
  };

  const handleSaveMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) return;

    if (editingMemberId) {
      setMembers((prev) =>
        prev.map((m) =>
          m.id === editingMemberId
            ? {
                ...m,
                name: formName.trim(),
                username: formUsername.trim() || m.username,
                password: formPassword.trim() || m.password || '123',
                email: formEmail.trim(),
                phone: formPhone.trim(),
                role: formRole,
                subject: formSubject,
                campus: formCampus,
                canApproveDocuments: formRole === 'to_truong' ? true : formCanApprove,
                updatedAt: Date.now(),
              }
            : m,
        ),
      );
    } else {
      const generatedUsername =
        formUsername.trim() ||
        formName
          .trim()
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]/g, '');

      const newMember: Member = {
        id: 'mem-' + Date.now(),
        name: formName.trim(),
        username: generatedUsername,
        password: formPassword.trim() || '123',
        email: formEmail.trim() || `${generatedUsername}@tochuyenmon.edu.vn`,
        phone: formPhone.trim(),
        role: formRole,
        subject: formSubject,
        campus: formCampus,
        canApproveDocuments: formRole === 'to_truong' ? true : formCanApprove,
        isActive: true,
        joinedDate: new Date().toISOString().split('T')[0],
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      setMembers((prev) => [...prev, newMember]);
    }
    setIsModalOpen(false);
  };

  const handleToggleApprove = (id: string) => {
    setMembers((prev) =>
      prev.map((m) =>
        m.id === id ? { ...m, canApproveDocuments: !m.canApproveDocuments, updatedAt: Date.now() } : m,
      ),
    );
  };

  const handleToggleActive = (id: string) => {
    setMembers((prev) =>
      prev.map((m) =>
        m.id === id ? { ...m, isActive: !m.isActive, updatedAt: Date.now() } : m,
      ),
    );
  };

  const handleExportCsv = () => {
    const headers = ['Họ và tên', 'Chức vụ', 'Môn dạy', 'Email', 'Điện thoại', 'Điểm trường', 'Quyền duyệt', 'Trạng thái'];
    const rows = members.map((m) => [
      m.name,
      m.role === 'to_truong' ? 'Tổ trưởng' : m.role === 'to_pho' ? 'Tổ phó' : 'Giáo viên',
      m.subject,
      m.email,
      m.phone,
      m.campus || 'Điểm chính',
      m.canApproveDocuments ? 'Có quyền duyệt' : 'Không',
      m.isActive ? 'Đang công tác' : 'Vô hiệu hoá',
    ]);
    const csvContent =
      'data:text/csv;charset=utf-8,\uFEFF' +
      [headers.join(','), ...rows.map((e) => e.map((val) => `"${val}"`).join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Danh_sach_to_vien_TIN_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getRoleBadge = (role: Role) => {
    switch (role) {
      case 'to_truong':
        return 'bg-[#0f1e36] text-white';
      case 'to_pho':
        return 'bg-blue-900 text-white';
      case 'giao_vien':
      default:
        return 'bg-slate-700 text-white';
    }
  };

  const getRoleLabel = (role: Role) => {
    switch (role) {
      case 'to_truong':
        return 'Tổ trưởng';
      case 'to_pho':
        return 'Tổ phó';
      case 'giao_vien':
      default:
        return 'Giáo viên';
    }
  };

  return (
    <div className="space-y-4 font-sans pb-12">
      {/* Header with Title and 3 Action Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
            Tổ viên
          </h1>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {onNavigateToOrgChart && (
            <button
              onClick={onNavigateToOrgChart}
              className="px-3.5 py-2 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold shadow-sm transition-all flex items-center gap-1.5"
            >
              <GitFork size={14} className="text-slate-500" />
              <span>Sơ đồ nhân sự</span>
            </button>
          )}

          <button
            onClick={handleExportCsv}
            className="px-3.5 py-2 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold shadow-sm transition-all flex items-center gap-1.5"
          >
            <Download size={14} className="text-slate-500" />
            <span>Tải danh sách</span>
          </button>

          {isLeader && (
            <button
              onClick={openAddModal}
              className="px-4 py-2 bg-[#0f1e36] hover:bg-[#1a2e4c] text-white rounded-xl text-xs font-semibold shadow-sm transition-all flex items-center gap-1.5"
            >
              <Plus size={14} />
              <span>+ Thêm giáo viên</span>
            </button>
          )}
        </div>
      </div>

      {/* Subtitle Instruction Note */}
      <div className="p-3 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
        {isLeader ? (
          <>
            Bấm <em>"Cấp quyền duyệt tài liệu"</em> để uỷ quyền cho tổ phó (hoặc ai đó) được duyệt hồ sơ nộp sản phẩm thay bạn.{' '}
            <em>"Vô hiệu hoá"</em> dùng khi ai đó chuyển trường/nghỉ việc — họ không đăng nhập được nữa nhưng dữ liệu cũ vẫn giữ nguyên.
          </>
        ) : (
          <span className="text-slate-700 dark:text-slate-300">
            ℹ️ <strong>Chế độ Giáo viên:</strong> Bạn đang xem danh sách nhân sự tổ chuyên môn. Quyền thêm giáo viên, cấp tài khoản và uỷ quyền duyệt thuộc về Tổ trưởng.
          </span>
        )}
      </div>

      {/* Member Cards List */}
      <div className="space-y-3 pt-1">
        {members.map((member) => {
          const isMe = currentUser?.id === member.id;
          const canEditThisMember = isLeader || isMe;

          return (
            <div
              key={member.id}
              className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all ${
                !member.isActive ? 'opacity-50 grayscale' : 'hover:border-slate-300 dark:hover:border-slate-700'
              } ${isMe ? 'ring-2 ring-amber-400/40' : ''}`}
            >
              {/* Left: Avatar + Info */}
              <div className="flex items-center gap-3.5">
                {/* Avatar circle */}
                <div className="w-11 h-11 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 font-bold text-base shadow-sm flex-shrink-0">
                  {member.name.charAt(0).toUpperCase()}
                </div>

                {/* Names & Badges */}
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      {member.name}
                      {isMe && (
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-400 text-slate-950 font-black">
                          Tôi
                        </span>
                      )}
                    </h3>
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${getRoleBadge(
                        member.role,
                      )}`}
                    >
                      {getRoleLabel(member.role)}
                    </span>
                    {member.canApproveDocuments && member.role !== 'to_truong' && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200">
                        Có quyền duyệt
                      </span>
                    )}
                    {!member.isActive && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-200 text-slate-600">
                        Đã vô hiệu hoá
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400">
                    <span>Thành viên • {member.subject} {member.campus ? `• ${member.campus}` : ''}</span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-mono text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded-md border border-amber-200/50">
                      <KeyRound size={11} />
                      <span>
                        TK: <strong>{member.username || member.email}</strong>
                        {isLeader || isMe ? (
                          <> | MK: <strong>{member.password || '123'}</strong></>
                        ) : (
                          <> | MK: <strong>••••••</strong></>
                        )}
                      </span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Right: Actions */}
              <div className="flex items-center gap-2 self-end sm:self-auto pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-800 w-full sm:w-auto justify-end">
                {isLeader && member.role !== 'to_truong' && (
                  <button
                    onClick={() => handleToggleApprove(member.id)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors flex items-center gap-1 ${
                      member.canApproveDocuments
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                    title={member.canApproveDocuments ? 'Bỏ quyền duyệt tài liệu' : 'Cấp quyền duyệt tài liệu'}
                  >
                    <ShieldCheck size={13} />
                    <span>{member.canApproveDocuments ? 'Đã cấp quyền' : 'Cấp quyền duyệt'}</span>
                  </button>
                )}

                {isLeader && member.role !== 'to_truong' && (
                  <button
                    onClick={() => handleToggleActive(member.id)}
                    className={`p-1.5 rounded-lg text-xs transition-colors ${
                      member.isActive
                        ? 'text-slate-400 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800'
                        : 'text-emerald-600 hover:bg-emerald-50'
                    }`}
                    title={member.isActive ? 'Vô hiệu hoá tài khoản' : 'Kích hoạt lại'}
                  >
                    <UserX size={15} />
                  </button>
                )}

                {canEditThisMember && (
                  <button
                    onClick={() => openEditModal(member)}
                    className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 px-3 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    Sửa
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* MODAL: THÊM / SỬA GIÁO VIÊN */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {editingMemberId ? 'Chỉnh sửa thông tin giáo viên' : 'Thêm giáo viên & Cấp tài khoản'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-full"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveMember} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                  Họ và tên *
                </label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Thầy/Cô ..."
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                  required
                />
              </div>

              {/* Account Credentials Group */}
              <div className="grid grid-cols-2 gap-3 p-3 rounded-2xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-800/40">
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-300 flex items-center gap-1">
                    <KeyRound size={12} className="text-amber-500" /> Tên đăng nhập *
                  </label>
                  <input
                    type="text"
                    value={formUsername}
                    onChange={(e) => setFormUsername(e.target.value)}
                    placeholder="VD: kieuoanh, thuygiang"
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 font-mono text-slate-800 dark:text-slate-200"
                    required
                  />
                </div>

                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-300">
                    Mật khẩu *
                  </label>
                  <input
                    type="text"
                    value={formPassword}
                    onChange={(e) => setFormPassword(e.target.value)}
                    placeholder="Mặc định: 123"
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 font-mono text-slate-800 dark:text-slate-200"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                    Chức vụ trong tổ *
                  </label>
                  <select
                    value={formRole}
                    onChange={(e) => setFormRole(e.target.value as Role)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 font-medium"
                  >
                    <option value="giao_vien">Giáo viên</option>
                    <option value="to_pho">Tổ phó</option>
                    <option value="to_truong">Tổ trưởng</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                    Môn giảng dạy
                  </label>
                  <input
                    type="text"
                    value={formSubject}
                    onChange={(e) => setFormSubject(e.target.value)}
                    placeholder="Tin học"
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                    Điện thoại
                  </label>
                  <input
                    type="text"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    placeholder="0912 345 678"
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 font-medium"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                    Điểm trường
                  </label>
                  <input
                    type="text"
                    value={formCampus}
                    onChange={(e) => setFormCampus(e.target.value)}
                    placeholder="Điểm chính"
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                  Địa chỉ Email
                </label>
                <input
                  type="email"
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  placeholder="giaovien@school.edu.vn"
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 font-medium"
                />
              </div>

              {formRole !== 'to_truong' && (
                <label className="flex items-center gap-2 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={formCanApprove}
                    onChange={(e) => setFormCanApprove(e.target.checked)}
                    className="w-4 h-4 rounded text-blue-600"
                  />
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    Cấp quyền duyệt tài liệu / hồ sơ nộp
                  </span>
                </label>
              )}

              <button
                type="submit"
                className="w-full bg-[#0f1e36] hover:bg-[#1a2e4c] text-white py-2.5 rounded-xl font-bold text-xs shadow-md transition-colors mt-2"
              >
                {editingMemberId ? 'Lưu thay đổi' : 'Thêm giáo viên'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
