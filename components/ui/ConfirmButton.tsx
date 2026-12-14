"use client";

import { useFormStatus } from "react-dom";

/** 삭제 · 내보내기처럼 되돌릴 수 없는 동작은 한 번 더 묻기 */
export function ConfirmButton({ message, children, className = "", ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { message: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      {...rest}
      type="submit"
      disabled={pending}
      onClick={(e) => { if (!window.confirm(message)) e.preventDefault(); }}
      className={`cursor-pointer disabled:opacity-50 ${className}`}
    >
      {children}
    </button>
  );
}
