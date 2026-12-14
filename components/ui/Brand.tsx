/** SSLOG 로고 A안: 검정 둥근 아이콘 + 기울어진 폴라로이드 */
export function LogoMark({ size = 40 }: { size?: number }) {
  return (
    <span
      aria-hidden="true"
      className="flex shrink-0 items-center justify-center bg-[#111114]"
      style={{ width: size, height: size, borderRadius: Math.round(size * 0.27) }}
    >
      <span
        className="flex bg-white"
        style={{
          width: Math.round(size * 0.52),
          height: Math.round(size * 0.61),
          borderRadius: Math.max(2, Math.round(size * 0.06)),
          transform: "rotate(-8deg)",
          padding: `${Math.round(size * 0.07)}px ${Math.round(size * 0.07)}px ${Math.round(size * 0.16)}px`,
          boxSizing: "border-box",
        }}
      >
        <span className="grow rounded-[2px] bg-[#2FD3AE]" />
      </span>
    </span>
  );
}

export function Wordmark({ className = "text-[28px]" }: { className?: string }) {
  return <span className={`font-logo font-bold leading-none ${className}`}>sslog</span>;
}

const PALETTE = ["bg-p1", "bg-p2", "bg-p3", "bg-p4", "bg-p5"];

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/** 프로필 사진, 없으면 이름 첫 글자 */
export function Avatar({ name, image, id, size = 36, className = "" }: { name?: string | null; image?: string | null; id?: string; size?: number; className?: string }) {
  const label = (name ?? "?").trim().charAt(0) || "?";
  if (image) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={image} alt="" width={size} height={size} className={`shrink-0 rounded-full object-cover ${className}`} style={{ width: size, height: size }} />;
  }
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-full font-bold text-fg ${PALETTE[hash(id ?? label) % PALETTE.length]} ${className}`}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.38) }}
    >
      {label}
    </span>
  );
}

export const tint = (seed: string) => PALETTE[hash(seed) % PALETTE.length];
