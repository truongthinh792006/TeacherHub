import React from 'react';
import { ShieldCheck, AlertCircle, RefreshCw, Lock } from 'lucide-react';
import { useAppContext } from '../../app/AppContext';

/**
 * Màn hình cổng xác thực toàn ứng dụng.
 * Chặn truy cập khi chưa đăng nhập hoặc Gmail chưa nằm trong danh sách Tổ trưởng cấp phép.
 */
export function AuthGate() {
  const { firebaseAuth } = useAppContext();

  if (firebaseAuth.isLoading) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 p-4">
        <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white font-bold text-xl shadow-md mb-4">
          T
        </div>
        <div className="flex items-center gap-2 text-sm font-medium">
          <RefreshCw size={16} className="animate-spin text-indigo-600 dark:text-indigo-400" />
          <span>Đang kiểm tra phiên đăng nhập...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-xl p-6 sm:p-8 space-y-6">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="w-14 h-14 bg-indigo-600 rounded-2xl flex items-center justify-center text-white font-bold text-2xl shadow-md">
            T
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              Teacher Hub Pro
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center justify-center gap-1.5">
              <Lock size={12} className="text-indigo-500" />
              <span>Không gian làm việc nội bộ Tổ Chuyên môn</span>
            </p>
          </div>
        </div>

        {/* Access Denied Alert */}
        {firebaseAuth.accessDeniedEmail && (
          <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-bold">
              <AlertCircle size={16} className="flex-shrink-0" />
              <span>Email chưa được cấp quyền</span>
            </div>
            <p className="text-xs leading-relaxed">
              Gmail <span className="font-semibold underline">{firebaseAuth.accessDeniedEmail}</span> chưa
              có trong danh sách tổ viên hoặc đang bị tạm khóa. Vui lòng liên hệ Tổ trưởng để thêm
              email, hoặc chọn tài khoản Gmail khác.
            </p>
          </div>
        )}

        {/* Google 1-Click Login */}
        <div className="space-y-3">
          <button
            onClick={() => firebaseAuth.loginWithGoogle()}
            disabled={firebaseAuth.isSyncing}
            className="w-full py-3.5 px-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white font-semibold text-sm flex items-center justify-center gap-3 shadow-sm transition-all disabled:opacity-60"
          >
            {firebaseAuth.isSyncing ? (
              <>
                <RefreshCw size={18} className="animate-spin" />
                <span>Đang xác thực & đồng bộ...</span>
              </>
            ) : (
              <>
                <svg className="w-5 h-5 bg-white rounded-full p-0.5" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                <span>
                  {firebaseAuth.accessDeniedEmail
                    ? 'Chọn Gmail khác để đăng nhập'
                    : 'Đăng nhập bằng Google (Gmail)'}
                </span>
              </>
            )}
          </button>

          <div className="flex items-start gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
            <ShieldCheck size={15} className="text-emerald-500 flex-shrink-0 mt-0.5" />
            <span>
              Chỉ cần chọn Gmail đã được Tổ trưởng thêm vào danh sách. Không cần đặt mật khẩu riêng,
              bảo mật trực tiếp qua xác thực Google.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
