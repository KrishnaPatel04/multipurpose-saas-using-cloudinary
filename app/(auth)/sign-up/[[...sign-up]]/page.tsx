import { SignUp } from "@clerk/nextjs";
import { Suspense } from "react";

export default function Page() {
  return (
    <div className="flex min-h-screen w-full items-center justify-center p-4">
      <Suspense>
        <SignUp />
      </Suspense>
    </div>
  );
}