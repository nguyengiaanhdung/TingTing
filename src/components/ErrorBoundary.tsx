import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || 'Đã có sự cố không mong muốn.' };
  }

  componentDidCatch(error: Error) {
    console.error('Ting Ting UI Error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F6F7F5] dark:bg-[#0D1310] p-6">
          <div className="max-w-md w-full rounded-3xl bg-white dark:bg-[#17201C] border border-stone-200 dark:border-stone-800 p-6 text-center">
            <h2 className="text-lg font-bold text-stone-900 dark:text-stone-100">
              Đã xảy ra lỗi hiển thị
            </h2>
            <p className="text-sm text-stone-600 dark:text-stone-400 mt-2">
              Vui lòng tải lại ứng dụng Ting Ting để tiếp tục quản lý chi tiêu gia đình.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 min-h-[44px] px-6 rounded-xl bg-orange-500 text-white text-sm font-semibold hover:bg-orange-600 cursor-pointer"
            >
              Tải lại trang
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
