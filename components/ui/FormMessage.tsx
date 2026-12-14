export function FormMessage({ state }: { state?: { error?: string; ok?: string } }) {
  if (!state?.error && !state?.ok) return null;
  return (
    <p role={state.error ? "alert" : "status"} className={`m-0 text-[13px] font-medium ${state.error ? "text-danger" : "text-accent-text"}`}>
      {state.error ?? state.ok}
    </p>
  );
}
