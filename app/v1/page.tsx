"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * The classic homepage is hidden for now: /v1 redirects to the homepage.
 * Done client-side because static export doesn't support config redirects.
 * To restore it, move app/_v1/page.tsx back here.
 */
export default function V1Redirect() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/");
  }, [router]);

  return null;
}
