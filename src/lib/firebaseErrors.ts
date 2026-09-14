/**
 * Vietnamese error formatter for Firebase Auth & Firestore errors
 */
export function formatFirebaseError(err: unknown): string {
  if (!err) return 'Đã xảy ra lỗi không xác định.';
  const errorObj = err as { code?: string; message?: string };
  const code = errorObj?.code || '';
  const message = errorObj?.message || String(err);

  if (code === 'auth/unauthorized-domain' || message.includes('unauthorized-domain')) {
    return 'Tên miền trang web chưa được cấp phép trong Firebase Console. Hướng dẫn: Vào Firebase Console > Authentication > Settings > Authorized domains > Thêm "truongthinh792006.github.io".';
  }
  if (code === 'auth/popup-closed-by-user' || message.includes('popup-closed-by-user')) {
    return 'Cửa sổ đăng nhập Google đã bị đóng trước khi hoàn tất xác thực.';
  }
  if (code === 'auth/popup-blocked' || message.includes('popup-blocked')) {
    return 'Trình duyệt đã chặn Popup đăng nhập. Vui lòng cho phép Pop-up trên trình duyệt để tiếp tục.';
  }
  if (
    code === 'auth/user-not-found' ||
    code === 'auth/wrong-password' ||
    code === 'auth/invalid-credential' ||
    message.includes('invalid-credential')
  ) {
    return 'Email hoặc mật khẩu không chính xác. Nếu chưa có tài khoản, vui lòng chọn tab "Đăng ký mới".';
  }
  if (code === 'auth/email-already-in-use' || message.includes('email-already-in-use')) {
    return 'Email này đã được đăng ký trước đó. Vui lòng chuyển sang tab "Đăng nhập" hoặc bấm "Quên mật khẩu".';
  }
  if (code === 'auth/weak-password' || message.includes('weak-password')) {
    return 'Mật khẩu quá ngắn. Vui lòng đặt mật khẩu từ 6 ký tự trở lên.';
  }
  if (code === 'auth/invalid-email' || message.includes('invalid-email')) {
    return 'Địa chỉ email không đúng định dạng. Vui lòng kiểm tra lại.';
  }
  if (code === 'auth/operation-not-allowed' || message.includes('operation-not-allowed')) {
    return 'Phương thức đăng nhập này chưa được kích hoạt trong Firebase Console (Authentication > Sign-in method).';
  }
  if (code === 'auth/network-request-failed' || message.includes('network-request-failed')) {
    return 'Lỗi kết nối mạng đến Google Cloud. Vui lòng kiểm tra đường truyền Internet.';
  }
  if (code === 'auth/too-many-requests' || message.includes('too-many-requests')) {
    return 'Tạm thời bị khóa do thử sai nhiều lần. Vui lòng thử lại sau vài phút.';
  }
  if (
    code === 'permission-denied' ||
    message.includes('permission-denied') ||
    message.includes('Missing or insufficient permissions')
  ) {
    return 'Không có quyền ghi dữ liệu lên Cloud Firestore. Vui lòng kiểm tra Rules trên Firebase Console (allow read, write: if request.auth != null;).';
  }

  return message;
}
