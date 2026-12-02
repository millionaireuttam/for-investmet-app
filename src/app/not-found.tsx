import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <div className="text-6xl font-semibold tracking-tight text-primary">404</div>
      <h1 className="mt-4 text-xl font-semibold">This page went off the charts</h1>
      <p className="mt-2 text-sm text-muted">The page you&apos;re looking for doesn&apos;t exist.</p>
      <Link href="/" className="mt-6 rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-fg hover:bg-primary-hover">
        Back to dashboard
      </Link>
    </div>
  );
}
