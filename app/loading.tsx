import { StethoscopeLoader } from "@/components/ui/StethoscopeLoader";

export default function Loading() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-canvas px-4">
      <StethoscopeLoader size={96} label="Loading…" />
    </div>
  );
}
