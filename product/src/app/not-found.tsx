import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-120 flex-col items-center justify-center gap-3 px-4 text-center">
      <h1 className="text-title">Page not found</h1>
      <p className="text-muted">That page doesn&rsquo;t exist, or it has moved.</p>
      <Link href="/">Go to the home page</Link>
    </main>
  );
}
