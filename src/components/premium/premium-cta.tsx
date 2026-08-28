"use client";

import { useState } from "react";
import Link from "next/link";
import { Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MpesaModal } from "./mpesa-modal";

export function PremiumCta({ authenticated }: { authenticated: boolean }) {
  const [open, setOpen] = useState(false);

  if (!authenticated) {
    return (
      <Link
        href="/login?next=/premium"
        className="btn-accent w-full"
      >
        <Smartphone size={18} /> SIGN IN TO PAY WITH M-PESA
      </Link>
    );
  }

  return (
    <>
      <Button className="w-full" size="lg" onClick={() => setOpen(true)}>
        <Smartphone size={18} /> PAY WITH M-PESA · KSh 100
      </Button>
      <MpesaModal open={open} onClose={() => setOpen(false)} />
    </>
  );
}
