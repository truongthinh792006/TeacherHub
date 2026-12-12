import React, { useState, useEffect } from 'react';
import {
  Plus,
  Calendar,
  User,
  Users,
  AlertCircle,
  FileText,
  Paperclip,
  CheckCircle2,
  Clock,
  Edit2,
  Trash2,
  X,
  Upload,
  CheckSquare,
  ChevronRight,
  Filter,
} from 'lucide-react';
import { DepartmentTask, Member, TaskPriority, TaskStatus } from '../../types';
import { initialDepartmentTasks, initialMembers } from '../../lib/mockData';
import { useAppContext } from '../../app/AppContext';

const STORAGE_KEY_TASKS = 'tocm_department_tasks';

export function DepartmentTasksPage() {
  const { isLeader, canManage, currentUser } = useAppContext();
  const [members] = useState<Member[]>(() => {
    try {
      const saved = localStorage.getItem('tocm_members');
      return saved ? JSON.parse(saved) : initialMembers;
    } catch {
      return initialMembers;
    }
  });

  const [tasks, setTasks] = useState<DepartmentTask[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_TASKS);
      return saved ? JSON.parse(saved) : initialDepartmentTasks;
    } catch {
      return initialDepartmentTasks;
    }
  });

  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);

  // Form states matching exact screenshot fields
  const [formTitle, setFormTitle] = useState<string>('');
  const [formLeaderId, setFormLeaderId] = useState<string>('');
  const [formCoordinators, setFormCoordinators] = useState<string>('');
  const [formAssignedDate, setFormAssignedDate] = useState<string>(
    new Date().toISOString().split('T')[0],
  );
  const [formDueDate, setFormDueDate] = useState<string>('');
  const [formPriority, setFormPriority] = useState<TaskPriority>('Trung bình');
  const [formSubmissionReq, setFormSubmissionReq] = useState<string>('');
  const [formAttachments, setFormAttachments] = useState<string[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_TASKS, JSON.stringify(tasks));
    } catch (e) {
      console.error(e);
    }
  }, [tasks]);

  const openAddModal = () => {
    setEditingTaskId(null);
    setFormTitle('');
    setFormLeaderId(members[0]?.id || '');
    setFormCoordinators('');
    setFormAssignedDate(new Date().toISOString().split('T')[0]);
    setFormDueDate('');
    setFormPriority('Trung bình');
    setFormSubmissionReq('');
    setFormAttachments([]);
    setIsModalOpen(true);
  };

  const openEditModal = (task: DepartmentTask) => {
    setEditingTaskId(task.id);
    setFormTitle(task.title);
    setFormLeaderId(task.leaderId);
    setFormCoordinators(task.coordinators);
    setFormAssignedDate(task.assignedDate);
    setFormDueDate(task.dueDate);
    setFormPriority(task.priority);
    setFormSubmissionReq(task.submissionRequirements);
    setFormAttachments(task.attachments || []);
    setIsModalOpen(true);
  };

  const handleSaveTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;

    const leader = members.find((m) => m.id === formLeaderId) || members[0];
    const leaderName = leader ? leader.name : 'Giáo viên phụ trách';

    if (editingTaskId) {
      setTasks((prev) =>
        prev.map((t) =>
          t.id === editingTaskId
            ? {
                ...t,
                title: formTitle.trim(),
                leaderId: formLeaderId,
                leaderName,
                coordinators: formCoordinators.trim(),
                assignedDate: formAssignedDate,
                dueDate: formDueDate || formAssignedDate,
                priority: formPriority,
                submissionRequirements: formSubmissionReq.trim(),
                attachments: formAttachments,
                updatedAt: Date.now(),
              }
            : t,
        ),
      );
    } else {
      const newTask: DepartmentTask = {
        id: 'task-' + Date.now(),
        title: formTitle.trim(),
        leaderId: formLeaderId,
        leaderName,
        coordinators: formCoordinators.trim(),
        assignedDate: formAssignedDate,
        dueDate: formDueDate || formAssignedDate,
        priority: formPriority,
        submissionRequirements: formSubmissionReq.trim(),
        attachments: formAttachments,
        status: 'Chưa bắt đầu',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      setTasks((prev) => [newTask, ...prev]);
    }
    setIsModalOpen(false);
  };

  const handleDeleteTask = (id: string) => {
    if (window.confirm('Bạn có chắc muốn xoá công việc này không?')) {
      setTasks((prev) => prev.filter((t) => t.id !== id));
    }
  };

  const handleStatusChange = (id: string, newStatus: TaskStatus) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status: newStatus, updatedAt: Date.now() } : t)),
    );
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const fileNames: string[] = [];
      for (let i = 0; i < e.target.files.length; i++) {
        fileNames.push(e.target.files[i].name);
      }
      setFormAttachments((prev) => [...prev, ...fileNames]);
    }
  };

  const filteredTasks = tasks.filter((t) => {
    if (statusFilter === 'all') return true;
    return t.status === statusFilter;
  });

  const getPriorityBadgeClass = (priority: TaskPriority) => {
    switch (priority) {
      case 'Khẩn cấp':
        return 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300 border-red-200';
      case 'Cao':
        return 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200';
      case 'Trung bình':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border-blue-200';
      case 'Thấp':
      default:
        return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200';
    }
  };

  const getStatusBadgeClass = (status: TaskStatus) => {
    switch (status) {
      case 'Hoàn thành':
        return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200';
      case 'Chờ duyệt sản phẩm':
        return 'bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300 border-purple-200';
      case 'Đang thực hiện':
        return 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border-blue-200';
      case 'Chưa bắt đầu':
      default:
        return 'bg-slate-50 text-slate-600 dark:bg-slate-800/60 dark:text-slate-400 border-slate-200';
    }
  };

  return (
    <div className="space-y-5 font-sans pb-12">
      {/* Header Bar */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
          Công việc của tổ
        </h1>
        {canManage && (
          <button
            onClick={openAddModal}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-all flex items-center gap-1.5"
          >
            <Plus size={15} />
            <span>Thêm công việc</span>
          </button>
        )}
      </div>

      {/* Status Filter Tabs (if tasks exist) */}
      {tasks.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {[
            { id: 'all', label: 'Tất cả' },
            { id: 'Chưa bắt đầu', label: 'Chưa bắt đầu' },
            { id: 'Đang thực hiện', label: 'Đang thực hiện' },
            { id: 'Chờ duyệt sản phẩm', label: 'Chờ duyệt' },
            { id: 'Hoàn thành', label: 'Hoàn thành' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap ${
                statusFilter === tab.id
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* Task List / Empty State View */}
      {filteredTasks.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 shadow-sm flex flex-col items-center justify-center text-center min-h-[180px]">
          <p className="text-xs text-slate-400 font-normal">Chưa có công việc nào.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredTasks.map((task) => (
            <div
              key={task.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-3 hover:border-slate-300 dark:hover:border-slate-700 transition-all"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getPriorityBadgeClass(
                        task.priority,
                      )}`}
                    >
                      {task.priority}
                    </span>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${getStatusBadgeClass(
                        task.status,
                      )}`}
                    >
                      {task.status}
                    </span>
                  </div>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white pt-1">
                    {task.title}
                  </h3>
                </div>

                <div className="flex items-center gap-2 self-start">
                  <select
                    value={task.status}
                    onChange={(e) => handleStatusChange(task.id, e.target.value as TaskStatus)}
                    className="text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1 text-slate-700 dark:text-slate-300 outline-none font-medium"
                  >
                    <option value="Chưa bắt đầu">Chưa bắt đầu</option>
                    <option value="Đang thực hiện">Đang thực hiện</option>
                    <option value="Chờ duyệt sản phẩm">Chờ duyệt</option>
                    <option value="Hoàn thành">Hoàn thành</option>
                  </select>

                  {(canManage || task.leaderId === currentUser?.id) && (
                    <button
                      onClick={() => openEditModal(task)}
                      className="p-1.5 text-slate-400 hover:text-blue-600 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                      title="Sửa công việc"
                    >
                      <Edit2 size={14} />
                    </button>
                  )}

                  {canManage && (
                    <button
                      onClick={() => handleDeleteTask(task.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                      title="Xoá công việc"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>

              {/* Task Details Info Row */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
                <div className="flex items-center gap-1.5">
                  <User size={13} className="text-slate-400" />
                  <span>
                    Chủ trì: <strong className="text-slate-800 dark:text-slate-200">{task.leaderName}</strong>
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <Users size={13} className="text-slate-400" />
                  <span className="truncate">
                    Phối hợp: {task.coordinators || 'Cả tổ'}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <Clock size={13} className="text-slate-400" />
                  <span>
                    Hạn chót: <strong className="text-slate-800 dark:text-slate-200">{task.dueDate}</strong>
                  </span>
                </div>
              </div>

              {/* Submission / Attachments */}
              {(task.submissionRequirements || (task.attachments && task.attachments.length > 0)) && (
                <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl space-y-1.5 text-xs">
                  {task.submissionRequirements && (
                    <p className="text-slate-700 dark:text-slate-300">
                      <strong>Sản phẩm cần nộp:</strong> {task.submissionRequirements}
                    </p>
                  )}
                  {task.attachments && task.attachments.length > 0 && (
                    <div className="flex items-center gap-2 flex-wrap pt-1">
                      <span className="text-slate-500 font-medium">Tệp đính kèm:</span>
                      {task.attachments.map((file, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 px-2 py-0.5 rounded-md text-[11px] text-slate-700 dark:text-slate-200 shadow-sm"
                        >
                          <Paperclip size={11} className="text-slate-400" />
                          <span>{file}</span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* MODAL / FORM: THÊM CÔNG VIỆC (Exact match Screenshot 4) */}
      {/* ----------------------------------------------------------------- */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-xl w-full p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {editingTaskId ? 'Chỉnh sửa công việc' : 'Thêm công việc'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-full"
              >
                <X size={18} />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSaveTask} className="space-y-4 text-xs">
              {/* 1. Nội dung công việc */}
              <div>
                <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                  Nội dung công việc *
                </label>
                <input
                  type="text"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="Xây dựng kế hoạch giáo dục tổ năm học 2026-2027"
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-800 dark:text-slate-100"
                  required
                />
              </div>

              {/* 2. Người chủ trì */}
              <div>
                <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                  Người chủ trì *
                </label>
                <select
                  value={formLeaderId}
                  onChange={(e) => setFormLeaderId(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-800 dark:text-slate-100"
                  required
                >
                  <option value="">-- Chọn --</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.role === 'to_truong' ? 'Tổ trưởng' : m.role === 'to_pho' ? 'Tổ phó' : 'Giáo viên'})
                    </option>
                  ))}
                </select>
              </div>

              {/* 3. Người phối hợp */}
              <div>
                <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                  Người phối hợp (không bắt buộc)
                </label>
                <input
                  type="text"
                  value={formCoordinators}
                  onChange={(e) => setFormCoordinators(e.target.value)}
                  placeholder="Cả tổ / Tên một vài người"
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-800 dark:text-slate-100"
                />
              </div>

              {/* 4. Ngày giao & Hạn hoàn thành in row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                    Ngày giao
                  </label>
                  <input
                    type="date"
                    value={formAssignedDate}
                    onChange={(e) => setFormAssignedDate(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-800 dark:text-slate-100"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                    Hạn hoàn thành
                  </label>
                  <input
                    type="date"
                    value={formDueDate}
                    onChange={(e) => setFormDueDate(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-800 dark:text-slate-100"
                    placeholder="dd/mm/yyyy"
                    required
                  />
                </div>
              </div>

              {/* 5. Mức ưu tiên */}
              <div>
                <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                  Mức ưu tiên
                </label>
                <select
                  value={formPriority}
                  onChange={(e) => setFormPriority(e.target.value as TaskPriority)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-800 dark:text-slate-100"
                >
                  <option value="Thấp">Thấp</option>
                  <option value="Trung bình">Trung bình</option>
                  <option value="Cao">Cao</option>
                  <option value="Khẩn cấp">Khẩn cấp</option>
                </select>
              </div>

              {/* 6. Sản phẩm cần nộp */}
              <div>
                <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                  Sản phẩm cần nộp (không bắt buộc)
                </label>
                <input
                  type="text"
                  value={formSubmissionReq}
                  onChange={(e) => setFormSubmissionReq(e.target.value)}
                  placeholder="File kế hoạch tổ"
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-800 dark:text-slate-100"
                />
              </div>

              {/* 7. Tệp đính kèm */}
              <div>
                <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                  Tệp đính kèm (không bắt buộc, chọn được nhiều tệp)
                </label>
                <div className="flex items-center gap-3">
                  <label className="cursor-pointer px-3.5 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-sm transition-colors">
                    Chọn tệp
                    <input
                      type="file"
                      multiple
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>
                  <span className="text-xs text-slate-500 truncate">
                    {formAttachments.length === 0
                      ? 'Không có tệp nào được chọn'
                      : `${formAttachments.length} tệp đã chọn: ${formAttachments.join(', ')}`}
                  </span>
                </div>
              </div>

              {/* 8. Submit Button */}
              <button
                type="submit"
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-xl font-bold text-xs shadow-md transition-colors mt-3"
              >
                {editingTaskId ? 'Lưu thay đổi' : 'Thêm công việc'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
