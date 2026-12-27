"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "./Button";

interface CopyButtonProps {
  text: string;
  label: string;
  copied: string;
  failed: string;
  variant?: "primary" | "secondary";
}

export function CopyButton({ text, label, copied, failed, variant = "secondary" }: CopyButtonProps) {
  const [message, setMessage] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(text);
      setMessage(copied);
    } catch {
      setMessage(failed); // el navegador puede negar el portapapeles
    }
    timer.current = setTimeout(() => setMessage(""), 5000);
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-x-4 gap-y-2">
      <Button variant={variant} onClick={copy}>
        {label}
      </Button>
      <span role="status">{message}</span>
    </span>
  );
}
