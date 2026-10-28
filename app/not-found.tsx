import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="atmosphere-workspace relative flex h-dvh items-center justify-center overflow-hidden px-4">
      <div className="glass-panel relative z-10 w-full max-w-md rounded-2xl p-5 text-center sm:p-8">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Page not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">That route does not exist in ProdTruth.</p>
        <Button className="mt-6" asChild>
          <Link href="/">Back home</Link>
        </Button>
      </div>
    </div>
  );
}
