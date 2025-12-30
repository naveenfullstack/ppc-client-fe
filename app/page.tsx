"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useVisitorTracking } from "@/shared/hooks/useVisitorTracking";

export default function Home() {
  const router = useRouter();

  useVisitorTracking({
    sendToAPI: true,
    cacheDuration: 24 * 60 * 60 * 1000,
  });

  useEffect(() => {
    router.push("/auth");
  }, [router]);

  return null;
}
