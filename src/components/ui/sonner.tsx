import { Toaster as Sonner } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

/** Short, translated toasts at the bottom of the screen (SPEC §2.5). */
const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      position="bottom-center"
      duration={3500}
      className="toaster group no-print"
      toastOptions={{
        classNames: {
          toast:
            "group toast !rounded-card !border-2 !border-teal !bg-card !text-ink !font-sans !text-body !shadow-soft",
          description: "!text-muted-foreground",
          actionButton: "!bg-rose-button !text-white",
          cancelButton: "!bg-muted !text-ink",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
