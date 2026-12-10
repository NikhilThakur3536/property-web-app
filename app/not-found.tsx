import Link from "next/link";

export default function NotFound() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-4 bg-gray-50 p-6 text-center">
      <h1 className="text-5xl font-bold text-emerald-700">404</h1>
      <p className="text-lg text-muted-foreground">This page could not be found.</p>
      <Link
        href="/overview"
        className="rounded-md bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800"
      >
        Back to dashboard
      </Link>
    </main>
  );
}
