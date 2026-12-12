"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { api } from "@/lib/client/api";
import { useUI } from "../Toaster";

export function ActionButton(props: {
  url: string;
  method?: string;
  body?: unknown;
  label: string;
  confirm?: string;
  danger?: boolean;
  variant?: "primary" | "ghost" | "danger" | "gold";
  prompt?: { label: string; field: string };
  success?: string;
}) {
  const router = useRouter();
  const { toast, confirm } = useUI();
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  const [text, setText] = useState("");

  const run = async (extra?: Record<string, string>) => {
    if (props.confirm && !(await confirm(props.confirm, { danger: props.danger }))) return;
    setBusy(true);
    try {
      await api(props.url, { method: props.method ?? "PATCH", body: { ...(props.body as object), ...extra } });
      toast("success", props.success ?? "Feito!");
      setAsking(false);
      router.refresh();
    } catch (e) {
      toast("error", (e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const cls = { primary: "btn-primary", ghost: "btn-ghost", danger: "btn-danger", gold: "btn-gold" }[props.variant ?? "ghost"];
  if (asking && props.prompt)
    return (
      <span className="inline-flex items-center gap-1.5">
        <input autoFocus className="input w-56 py-1.5 text-xs" placeholder={props.prompt.label} value={text} onChange={(e) => setText(e.target.value)} />
        <button className="btn-danger px-2.5 py-1.5 text-xs" disabled={!text.trim() || busy} onClick={() => run({ [props.prompt!.field]: text })}>OK</button>
        <button className="btn-ghost px-2.5 py-1.5 text-xs" onClick={() => setAsking(false)}>×</button>
      </span>
    );
  return (
    <button className={`${cls} px-3 py-1.5 text-xs`} disabled={busy} onClick={() => (props.prompt ? setAsking(true) : run())}>
      {busy && <Loader2 className="size-3.5 animate-spin" />} {props.label}
    </button>
  );
}
