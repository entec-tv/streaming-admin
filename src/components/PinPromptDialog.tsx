import { useCallback, useRef, useState } from "react";
import { Eye, EyeOff, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export interface PinPromptOptions {
  title: string;
  description?: string;
  confirmLabel?: string;
  /** Allow submitting an empty value (e.g. "leave empty to remove the lock"). */
  allowEmpty?: boolean;
  /** Ask the user to type the PIN twice (for setting a new PIN). */
  confirm?: boolean;
}

/**
 * Promise-based replacement for window.prompt for PIN entry.
 * `askPin` resolves with the entered value, or null when the user cancels.
 */
export function usePinPrompt() {
  const [options, setOptions] = useState<PinPromptOptions | null>(null);
  const [value, setValue] = useState("");
  const [confirmValue, setConfirmValue] = useState("");
  const [visible, setVisible] = useState(false);
  const resolver = useRef<((pin: string | null) => void) | null>(null);

  const close = useCallback((result: string | null) => {
    resolver.current?.(result);
    resolver.current = null;
    setOptions(null);
  }, []);

  const askPin = useCallback((next: PinPromptOptions) => {
    resolver.current?.(null);
    setValue("");
    setConfirmValue("");
    setVisible(false);
    setOptions(next);
    return new Promise<string | null>((resolve) => {
      resolver.current = resolve;
    });
  }, []);

  const needsConfirm = Boolean(options?.confirm) && value.length > 0;
  const mismatch = needsConfirm && confirmValue.length > 0 && confirmValue !== value;
  const canSubmit = (Boolean(options?.allowEmpty) || value.length > 0) && (!needsConfirm || confirmValue === value);

  const pinDialog = (
    <Dialog open={options !== null} onOpenChange={(open) => !open && close(null)}>
      <DialogContent className="w-[calc(100%-2rem)] sm:max-w-[400px] bg-[#131720] border-white/[0.1] text-white" dir="rtl">
        <DialogHeader className="text-right sm:text-right">
          <div className="mb-2 flex size-11 items-center justify-center rounded-full bg-[#00CC99]/15 text-[#00CC99]">
            <LockKeyhole className="size-5" />
          </div>
          <DialogTitle>{options?.title}</DialogTitle>
          {options?.description && <DialogDescription className="text-slate-400">{options.description}</DialogDescription>}
        </DialogHeader>
        <form
          className="space-y-5 pt-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (canSubmit) close(value);
          }}
        >
          <div className="relative">
            <Input
              autoFocus
              type={visible ? "text" : "password"}
              autoComplete="off"
              maxLength={32}
              value={value}
              onChange={(event) => setValue(event.target.value.replace(/\s/g, ""))}
              placeholder="PIN"
              dir="ltr"
              className="h-11 pl-11 font-mono text-left tracking-widest bg-[#0C0F14] border-white/[0.1] focus-visible:ring-[#00CC99]"
            />
            <button
              type="button"
              onClick={() => setVisible((v) => !v)}
              aria-label={visible ? "إخفاء الرمز" : "إظهار الرمز"}
              className="absolute left-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-slate-400 hover:text-white"
            >
              {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          {needsConfirm && (
            <div className="space-y-1.5">
              <Input
                type={visible ? "text" : "password"}
                autoComplete="off"
                maxLength={32}
                value={confirmValue}
                onChange={(event) => setConfirmValue(event.target.value.replace(/\s/g, ""))}
                placeholder="تأكيد PIN"
                aria-label="تأكيد رمز PIN"
                aria-invalid={mismatch}
                dir="ltr"
                className={`h-11 font-mono text-left tracking-widest bg-[#0C0F14] border-white/[0.1] focus-visible:ring-[#00CC99] ${mismatch ? "border-red-500/60" : ""}`}
              />
              {mismatch && <p className="text-xs text-red-400">الرمزان غير متطابقين</p>}
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => close(null)} className="text-slate-300 hover:text-white">
              إلغاء
            </Button>
            <Button type="submit" disabled={!canSubmit} className="bg-[#00CC99] hover:bg-[#19DBA9] text-[#081016] font-extrabold">
              {options?.confirmLabel ?? "تأكيد"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );

  return { askPin, pinDialog };
}
