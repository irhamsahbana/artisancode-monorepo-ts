import * as React from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";

interface SheetBaseContextValue {
  isMobile: boolean;
}

const SheetBaseContext = React.createContext<SheetBaseContextValue>({
  isMobile: false,
});

export function useSheetBase() {
  return React.useContext(SheetBaseContext);
}

export function SheetBaseHeader({
  className,
  children,
  ...props
}: React.ComponentProps<"div">) {
  const { isMobile } = useSheetBase();
  if (isMobile) {
    return (
      <SheetHeader className={cn("p-0 pb-3 text-left", className)} {...props}>
        {children}
      </SheetHeader>
    );
  }
  return (
    <DialogHeader className={cn("text-left", className)} {...props}>
      {children}
    </DialogHeader>
  );
}

export function SheetBaseTitle({
  className,
  children,
  ...props
}: React.ComponentProps<typeof DialogTitle>) {
  const { isMobile } = useSheetBase();
  if (isMobile) {
    return (
      <SheetTitle className={className} {...props}>
        {children}
      </SheetTitle>
    );
  }
  return (
    <DialogTitle className={className} {...props}>
      {children}
    </DialogTitle>
  );
}

export function SheetBaseDescription({
  className,
  children,
  ...props
}: React.ComponentProps<typeof DialogDescription>) {
  const { isMobile } = useSheetBase();
  if (isMobile) {
    return (
      <SheetDescription className={className} {...props}>
        {children}
      </SheetDescription>
    );
  }
  return (
    <DialogDescription className={className} {...props}>
      {children}
    </DialogDescription>
  );
}

export function SheetBaseBody({
  className,
  children,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("-m-1 min-h-0 flex-1 overflow-y-auto p-1", className)}
      {...props}
    >
      {children}
    </div>
  );
}

export function SheetBaseFooter({
  className,
  children,
  ...props
}: React.ComponentProps<"div">) {
  const { isMobile } = useSheetBase();
  if (isMobile) {
    return (
      <SheetFooter
        className={cn(
          // Full-width stacked buttons; reversed so the primary action (last) sits on top
          "flex-col-reverse gap-2 border-t p-0 pt-3 *:w-full",
          className,
        )}
        {...props}
      >
        {children}
      </SheetFooter>
    );
  }
  return (
    <DialogFooter
      className={cn(
        "mt-auto flex flex-row justify-end gap-2 border-t pt-3",
        className,
      )}
      {...props}
    >
      {children}
    </DialogFooter>
  );
}

export interface SheetBaseProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: React.ReactNode;
  description?: React.ReactNode;
  header?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  dialogClassName?: string;
  sheetClassName?: string;
  headerClassName?: string;
  footerClassName?: string;
  bodyClassName?: string;
  scrollable?: boolean;
  preventAutoFocus?: boolean;
  side?: "top" | "bottom" | "left" | "right";
  isMobile?: boolean;
  showCloseButton?: boolean;
}

export function SheetBase({
  open,
  onOpenChange,
  title,
  description,
  header,
  footer,
  children,
  className,
  dialogClassName,
  sheetClassName,
  headerClassName,
  footerClassName,
  bodyClassName,
  scrollable = true,
  preventAutoFocus = true,
  side = "bottom",
  isMobile: isMobileOverride,
  showCloseButton = true,
}: SheetBaseProps) {
  const detectedIsMobile = useIsMobile();
  const isMobile = isMobileOverride ?? detectedIsMobile;

  const contextValue = React.useMemo(() => ({ isMobile }), [isMobile]);

  const bodyContent = scrollable ? (
    <SheetBaseBody className={bodyClassName}>{children}</SheetBaseBody>
  ) : bodyClassName ? (
    <div className={bodyClassName}>{children}</div>
  ) : (
    children
  );

  const headerContent = header ? (
    header
  ) : title || description ? (
    <SheetBaseHeader className={headerClassName}>
      {title ? (
        <SheetBaseTitle>{title}</SheetBaseTitle>
      ) : (
        <SheetBaseTitle className="sr-only">Dialog</SheetBaseTitle>
      )}
      {description && (
        <SheetBaseDescription>{description}</SheetBaseDescription>
      )}
    </SheetBaseHeader>
  ) : null;

  const footerContent = footer ? (
    <SheetBaseFooter className={footerClassName}>{footer}</SheetBaseFooter>
  ) : null;

  return (
    <SheetBaseContext.Provider value={contextValue}>
      {isMobile ? (
        <Sheet open={open} onOpenChange={onOpenChange}>
          <SheetContent
            side={side}
            showCloseButton={showCloseButton}
            className={cn(
              "flex max-h-[92dvh] flex-col gap-0 overflow-hidden rounded-t-2xl p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]",
              sheetClassName,
            )}
            onOpenAutoFocus={(e) => {
              if (preventAutoFocus) {
                e.preventDefault();
              }
            }}
          >
            {headerContent}
            {bodyContent}
            {footerContent}
          </SheetContent>
        </Sheet>
      ) : (
        <Dialog open={open} onOpenChange={onOpenChange}>
          <DialogContent
            showCloseButton={showCloseButton}
            className={cn(
              "flex max-h-[92dvh] flex-col overflow-hidden p-4 sm:max-w-lg sm:p-6",
              className,
              dialogClassName,
            )}
          >
            {headerContent}
            {bodyContent}
            {footerContent}
          </DialogContent>
        </Dialog>
      )}
    </SheetBaseContext.Provider>
  );
}

SheetBase.Header = SheetBaseHeader;
SheetBase.Title = SheetBaseTitle;
SheetBase.Description = SheetBaseDescription;
SheetBase.Body = SheetBaseBody;
SheetBase.Footer = SheetBaseFooter;
