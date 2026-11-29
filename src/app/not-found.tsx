import Link from 'next/link';
import { Compass } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function NotFoundPage() {
  return (
    <div className="cv-mesh-bg flex min-h-screen items-center justify-center bg-[#080D19] px-4 text-[#F8FAFC]">
      <div className="cv-glass max-w-md rounded-2xl p-8 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#7565F6]/15 text-[#A5B4FC]">
          <Compass className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-bold">Page Not Found</h1>
        <p className="mt-2 text-sm text-slate-400">
          The requested CareerVector AI route does not exist or has moved.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Button asChild>
            <Link href="/dashboard">Open Workspace</Link>
          </Button>
          <Button variant="secondary" asChild>
            <Link href="/">Landing Page</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
