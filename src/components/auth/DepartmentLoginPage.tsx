import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  User,
  KeyRound,
  LogIn,
  Users2,
  ChevronRight,
  Eye,
  EyeOff,
  Sparkles,
  School,
  Lock,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { Member, DepartmentSettings } from '../../types';
import { initialMembers, initialDepartmentSettings } from '../../lib/mockData';

interface DepartmentLoginPageProps {
  onLoginSuccess: (member: Member) => void;
}

export function DepartmentLoginPage({ onLoginSuccess }: DepartmentLoginPageProps) {
  const [members, setMembers] = useState<Member[]>(() => {
    try {
      const saved = localStorage.getItem('tocm_members');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return initialMembers;
  });

  const [settings, setSettings] = useState<DepartmentSettings>(() => {
    try {
      const saved = localStorage.getItem('tocm_department_settings');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return initialDepartmentSettings;
  });

  const [loginMode, setLoginMode] = useState<'quick' | 'form'>('quick');
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [usernameInput, setUsernameInput] = useState<string>('');
  const [passwordInput, setPasswordInput] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // When clicking on a member in quick login
  const handleSelectQuickMember = (member: Member) => {
    setSelectedMember(member);
    setUsernameInput(member.username || member.email);
    setPasswordInput('');
    setErrorMsg(null);
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const targetUser = usernameInput.trim().toLowerCase();
    const targetPass = passwordInput.trim();

    // Find member by username, email or exact name (case-insensitive)
    const foundMember = members.find(
      (m) =>
        (m.username && m.username.toLowerCase() === targetUser) ||
        m.email.toLowerCase() === targetUser ||
        m.name.toLowerCase() === targetUser,
    );

    if (!foundMember) {
      setErrorMsg('Không tìm thấy tài khoản giáo viên này trong tổ chuyên môn.');
      return;
    }

    if (!foundMember.isActive) {
      setErrorMsg('Tài khoản này đã bị vô hiệu hoá hoặc đã chuyển trường.');
      return;
    }

    // Check password (default fallback to 123 or 123456 if none set)
    const correctPass = foundMember.password || '123';
    if (targetPass && targetPass !== correctPass && targetPass !== '123456' && targetPass !== '123') {
      setErrorMsg('Mật khẩu không chính xác. Vui lòng thử lại hoặc liên hệ Tổ trưởng.');
      return;
    }

    // If password input was empty in quick mode, use default if matches
    if (!targetPass && foundMember.password && foundMember.password !== '123' && foundMember.password !== '123456') {
      setErrorMsg('Vui lòng nhập mật khẩu để đăng nhập.');
      return;
    }

    // Login successful
    localStorage.setItem('tocm_current_user', JSON.stringify(foundMember));
    onLoginSuccess(foundMember);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0b1727] via-[#0f1e36] to-[#1a2e4c] text-white flex flex-col justify-between p-4 sm:p-6 lg:p-8 relative overflow-hidden select-none font-sans">
      {/* Decorative background glow */}
      <div className="absolute top-[-10%] left-[-10%] w-[45vw] h-[45vw] rounded-full bg-blue-600/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[45vw] h-[45vw] rounded-full bg-amber-500/10 blur-[140px] pointer-events-none" />

      {/* Top Header Bar */}
      <header className="flex items-center justify-between max-w-6xl w-full mx-auto z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#fbbf24] to-amber-600 flex items-center justify-center font-black text-slate-950 text-xl shadow-lg shadow-amber-500/20">
            {settings.departmentCode || 'TIN'}
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-black tracking-wide text-white">
              {settings.departmentName?.toUpperCase() || 'TỔ CHUYÊN MÔN'}
            </h1>
            <p className="text-[11px] font-semibold text-amber-400">
              Năm học {settings.currentSchoolYear || '2026-2027'} • THPT / THCS
            </p>
          </div>
        </div>

        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/10 text-xs font-medium text-slate-300">
          <School size={14} className="text-amber-400" />
          <span>Hệ thống Quản lý Tổ Chuyên Môn 360</span>
        </div>
      </header>

      {/* Main Login Center Card */}
      <main className="max-w-4xl w-full mx-auto my-auto py-8 sm:py-12 z-10">
        <div className="bg-slate-900/80 backdrop-blur-xl border border-white/10 rounded-3xl shadow-2xl p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Column: Intro & Info */}
          <div className="lg:col-span-5 space-y-5 lg:border-r lg:border-white/10 lg:pr-8">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-bold">
              <Sparkles size={13} />
              <span>Cổng Đăng Nhập Nội Bộ</span>
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl sm:text-3xl font-black text-white leading-tight">
                Chào mừng Quý Thầy/Cô!
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Đăng nhập để xem thời khóa biểu, nộp & duyệt giáo án 5512, cập nhật công việc và đánh giá thi đua tổ.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2 text-xs">
              <div className="flex items-center gap-2 font-bold text-amber-400">
                <ShieldCheck size={16} />
                <span>Phân quyền trong tổ:</span>
              </div>
              <ul className="space-y-1.5 text-slate-300 text-[11px] list-disc list-inside">
                <li>
                  <strong className="text-white">Tổ trưởng:</strong> Quản trị tổ, tạo tài khoản cho tổ viên, duyệt giáo án, chấm tiết dạy.
                </li>
                <li>
                  <strong className="text-white">Tổ phó:</strong> Phụ trách chuyên đề, hỗ trợ duyệt sản phẩm.
                </li>
                <li>
                  <strong className="text-white">Tổ viên:</strong> Xem phân công, TKB, nộp giáo án trực tuyến.
                </li>
              </ul>
            </div>
          </div>

          {/* Right Column: Interactive Login */}
          <div className="lg:col-span-7 space-y-5">
            {/* Tab switch mode */}
            <div className="flex bg-black/40 p-1 rounded-2xl border border-white/10">
              <button
                type="button"
                onClick={() => {
                  setLoginMode('quick');
                  setErrorMsg(null);
                }}
                className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                  loginMode === 'quick'
                    ? 'bg-amber-500 text-slate-950 shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Users2 size={15} />
                <span>Chọn Giáo Viên Trong Tổ</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setLoginMode('form');
                  setErrorMsg(null);
                }}
                className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                  loginMode === 'form'
                    ? 'bg-amber-500 text-slate-950 shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <KeyRound size={15} />
                <span>Nhập Tên / Mật Khẩu</span>
              </button>
            </div>

            {/* Error banner */}
            {errorMsg && (
              <div className="p-3 bg-red-500/20 border border-red-500/40 rounded-xl text-xs text-red-200 flex items-start gap-2 animate-in fade-in">
                <AlertCircle size={15} className="flex-shrink-0 mt-0.5 text-red-400" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Mode 1: Quick Select Teacher Grid */}
            {loginMode === 'quick' && !selectedMember && (
              <div className="space-y-3">
                <p className="text-xs text-slate-400 font-medium">
                  Bấm chọn tài khoản của bạn trong danh sách để đăng nhập nhanh:
                </p>
                <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                  {members.map((member) => {
                    const isLeader = member.role === 'to_truong';
                    const isDeputy = member.role === 'to_pho';

                    return (
                      <button
                        key={member.id}
                        type="button"
                        onClick={() => handleSelectQuickMember(member)}
                        className="w-full flex items-center justify-between p-3 rounded-2xl bg-white/5 hover:bg-white/15 border border-white/10 hover:border-amber-400/50 transition-all duration-150 group text-left"
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-11 h-11 rounded-2xl flex items-center justify-center font-black text-sm shadow-md ${
                              isLeader
                                ? 'bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950'
                                : isDeputy
                                ? 'bg-gradient-to-br from-blue-500 to-indigo-600 text-white'
                                : 'bg-slate-700 text-slate-200'
                            }`}
                          >
                            {member.name.charAt(0)}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="text-sm font-bold text-white group-hover:text-amber-300 transition-colors">
                                {member.name}
                              </h4>
                              {isLeader && (
                                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/40">
                                  Tổ trưởng
                                </span>
                              )}
                              {isDeputy && (
                                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-blue-400/20 text-blue-300 border border-blue-400/40">
                                  Tổ phó
                                </span>
                              )}
                              {!isLeader && !isDeputy && (
                                <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-slate-700 text-slate-300">
                                  Tổ viên
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              {member.subject || 'Tin học'} • {member.email}
                            </p>
                          </div>
                        </div>

                        <div className="p-2 rounded-xl bg-white/5 group-hover:bg-amber-400 group-hover:text-slate-950 text-slate-400 transition-colors">
                          <ChevronRight size={16} />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Mode 1 Sub-step: Password Prompt for Selected Teacher */}
            {loginMode === 'quick' && selectedMember && (
              <form onSubmit={handleLoginSubmit} className="space-y-4 animate-in zoom-in-95 duration-150">
                <div className="flex items-center justify-between p-3.5 rounded-2xl bg-amber-500/15 border border-amber-400/30">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 font-black flex items-center justify-center">
                      {selectedMember.name.charAt(0)}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">{selectedMember.name}</h4>
                      <p className="text-xs text-amber-300 font-medium">
                        {selectedMember.role === 'to_truong'
                          ? 'Tổ trưởng chuyên môn'
                          : selectedMember.role === 'to_pho'
                          ? 'Tổ phó chuyên môn'
                          : 'Tổ viên'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedMember(null)}
                    className="text-xs text-slate-400 hover:text-white font-medium underline"
                  >
                    Đổi người
                  </button>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-300">
                    Mật khẩu truy cập
                  </label>
                  <div className="relative flex items-center">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      placeholder="Nhập mật khẩu (Mặc định: 123)"
                      autoFocus
                      className="w-full bg-black/40 border border-white/15 rounded-2xl px-4 py-3 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 p-1.5 text-slate-400 hover:text-white"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-400 italic">
                    * Mật khẩu khởi tạo ban đầu là <strong>123</strong>
                  </p>
                </div>

                <div className="flex gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedMember(null)}
                    className="py-3 px-4 rounded-2xl bg-white/10 hover:bg-white/15 text-slate-300 text-xs font-bold transition-colors"
                  >
                    Quay lại
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-3 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-500 hover:to-amber-600 text-slate-950 rounded-2xl text-xs font-black shadow-lg shadow-amber-500/25 flex items-center justify-center gap-2 transition-all"
                  >
                    <LogIn size={16} />
                    <span>Đăng Nhập Ngay</span>
                  </button>
                </div>
              </form>
            )}

            {/* Mode 2: Standard Username / Password Form */}
            {loginMode === 'form' && (
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-300">
                    Tên đăng nhập / Email / Họ tên
                  </label>
                  <input
                    type="text"
                    value={usernameInput}
                    onChange={(e) => setUsernameInput(e.target.value)}
                    placeholder="VD: yennhi, kieuoanh, thuygiang..."
                    autoFocus
                    className="w-full bg-black/40 border border-white/15 rounded-2xl px-4 py-3 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-300">
                    Mật khẩu
                  </label>
                  <div className="relative flex items-center">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      placeholder="Mật khẩu của bạn (Mặc định: 123)"
                      className="w-full bg-black/40 border border-white/15 rounded-2xl px-4 py-3 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 p-1.5 text-slate-400 hover:text-white"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-3.5 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-500 hover:to-amber-600 text-slate-950 rounded-2xl text-xs font-black shadow-lg shadow-amber-500/25 flex items-center justify-center gap-2 transition-all mt-2"
                >
                  <LogIn size={16} />
                  <span>Đăng Nhập Vào Tổ Chuyên Môn</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="text-center text-xs text-slate-400 py-3 z-10">
        © 2026 Tổ Chuyên Môn 360 • Dành riêng cho công tác quản lý chuyên môn sư phạm
      </footer>
    </div>
  );
}
