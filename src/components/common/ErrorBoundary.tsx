import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RotateCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'অপ্রত্যাশিত ত্রুটি ঘটেছে।',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('UI ErrorBoundary:', error, info);
  }

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F7F8FA] p-5 text-[#0B192C] dark:bg-[#0B1526] dark:text-white">
          <div className="w-full max-w-md rounded-3xl border border-[#E2E8F0] bg-white p-7 text-center shadow-sm dark:border-[#24395A] dark:bg-[#13223A]">
            <h1 className="text-xl font-bold">একটি সমস্যা হয়েছে</h1>
            <p className="mt-2 text-sm leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#102447] px-6 text-sm font-semibold text-white hover:bg-[#17365D]"
            >
              <RotateCw className="h-4 w-4" />
              <span>আবার চেষ্টা করুন</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
