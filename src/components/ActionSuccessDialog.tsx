import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ACTION_SUCCESS_EVENT } from "@/lib/notifications";

export function ActionSuccessDialog() {
  const [message, setMessage] = useState("");

  useEffect(() => {
    const handleSuccess = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail;
      if (detail) setMessage(detail);
    };
    window.addEventListener(ACTION_SUCCESS_EVENT, handleSuccess);
    return () => window.removeEventListener(ACTION_SUCCESS_EVENT, handleSuccess);
  }, []);

  return (
    <Dialog open={!!message} onOpenChange={(isOpen) => !isOpen && setMessage("")}>
      <DialogContent className="max-w-sm border-sky-900 bg-[#061a2c] text-center text-white" dir="rtl">
        <div className="mx-auto flex size-16 items-center justify-center rounded-full border-2 border-emerald-400/70 text-emerald-400">
          <Check className="size-9" strokeWidth={2.5} />
        </div>
        <DialogHeader className="items-center text-center">
          <DialogTitle className="text-xl text-white">تم بنجاح!</DialogTitle>
          <DialogDescription className="text-slate-300">{message}</DialogDescription>
        </DialogHeader>
        <div className="flex justify-center">
          <Button onClick={() => setMessage("")} className="bg-amber-500 text-white hover:bg-amber-600">رائع</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
