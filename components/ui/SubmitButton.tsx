"use client";

import { useFormStatus } from "react-dom";

/** 폼 제출 중에는 눌리지 않고 흐려짐 */
export function SubmitButton({ children, className = "", pendingText, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { pendingText?: string }) {
  const { pending } = useFormStatus();
  return (
    <button {...rest} type="submit" disabled={pending || rest.disabled} aria-busy={pending} className={`cursor-pointer transition-opacity disabled:cursor-default disabled:opacity-50 ${className}`}>
      {pending && pendingText ? pendingText : children}
    </button>
  );
}
