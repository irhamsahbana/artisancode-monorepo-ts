import * as React from "react";

import { cn } from "@/lib/utils";

export interface OtpInputProps {
  value: string;
  onChange: (value: string) => void;
  onComplete?: (value: string) => void;
  disabled?: boolean;
  autoFocus?: boolean;
  className?: string;
}

export function OtpInput({
  value = "",
  onChange,
  onComplete,
  disabled = false,
  autoFocus = true,
  className,
}: OtpInputProps) {
  const length = 6;
  const inputRefs = React.useRef<(HTMLInputElement | null)[]>([]);

  const digits = React.useMemo(() => {
    const arr = value.split("").slice(0, length);
    while (arr.length < length) arr.push("");
    return arr;
  }, [value, length]);

  React.useEffect(() => {
    if (autoFocus && inputRefs.current[0] && !disabled) {
      inputRefs.current[0].focus();
    }
  }, [autoFocus, disabled]);

  const handlePastedData = (pasted: string, startIndex: number) => {
    const nextDigits = [...digits];
    const incoming = pasted.slice(0, length - startIndex).split("");
    for (let i = 0; i < incoming.length; i++) {
      const char = incoming[i];
      if (char !== undefined && startIndex + i < length) {
        nextDigits[startIndex + i] = char;
      }
    }
    const nextVal = nextDigits.join("").slice(0, length);
    onChange(nextVal);

    const targetFocus = Math.min(startIndex + incoming.length, length - 1);
    inputRefs.current[targetFocus]?.focus();

    if (nextVal.length === length) {
      onComplete?.(nextVal);
    }
  };

  const handleChange = (
    index: number,
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const cleanVal = e.target.value.replace(/\D/g, "");

    if (!cleanVal) {
      const nextDigits = [...digits];
      nextDigits[index] = "";
      onChange(nextDigits.join(""));
      return;
    }

    if (cleanVal.length > 1) {
      handlePastedData(cleanVal, index);
      return;
    }

    const nextDigits = [...digits];
    nextDigits[index] = cleanVal;
    const nextVal = nextDigits.join("");
    onChange(nextVal);

    if (nextVal.length === length) {
      onComplete?.(nextVal);
    } else if (index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    if (e.key === "Backspace") {
      if (!digits[index] && index > 0) {
        e.preventDefault();
        const nextDigits = [...digits];
        nextDigits[index - 1] = "";
        onChange(nextDigits.join(""));
        inputRefs.current[index - 1]?.focus();
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < length - 1) {
      e.preventDefault();
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasteData = e.clipboardData.getData("text/plain").replace(/\D/g, "");
    if (!pasteData) return;
    handlePastedData(pasteData, 0);
  };

  return (
    <div
      className={cn(
        "flex w-full items-center justify-between gap-1.5 sm:gap-2",
        className,
      )}
    >
      {Array.from({ length }).map((_, index) => (
        <input
          key={index}
          ref={(el) => {
            inputRefs.current[index] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={index === 0 ? "one-time-code" : "off"}
          pattern="[0-9]*"
          maxLength={index === 0 ? length : 1}
          disabled={disabled}
          value={digits[index]}
          onChange={(e) => handleChange(index, e)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onPaste={handlePaste}
          onFocus={(e) => e.target.select()}
          aria-label={`Digit ${index + 1}`}
          className={cn(
            "h-12 w-10 sm:h-12 sm:w-11 text-center font-mono text-xl font-bold tracking-tight",
            "rounded-md border border-input bg-background shadow-xs transition-colors",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
            "disabled:cursor-not-allowed disabled:opacity-50",
          )}
        />
      ))}
    </div>
  );
}
