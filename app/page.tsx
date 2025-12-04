import { LoginForm } from '@/components/loginForm'

export default function Home() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-linear-to-br from-slate-900 to-slate-800 p-4">
      <LoginForm />
    </main>
  );
}
