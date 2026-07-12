import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-bg px-6 text-center">
      <p className="font-condensed text-[80px] font-extrabold leading-none tracking-tight text-accent">
        404
      </p>
      <div>
        <h1 className="font-condensed text-2xl font-bold uppercase tracking-tight text-text">
          Page not found
        </h1>
        <p className="mt-2 text-sm text-t2">
          This page doesn&apos;t exist or was moved
        </p>
      </div>
      <Link
        href="/home"
        className="rounded-xl bg-accent px-6 py-3 font-bold text-bg shadow-glow-green transition-opacity hover:opacity-90"
      >
        Back to home
      </Link>
    </div>
  );
}
