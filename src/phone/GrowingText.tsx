import { useLayoutEffect, useRef, type ComponentProps } from "react";

// A text field as tall as its text. Set by hand, because Firefox may not support
// `field-sizing`. Put any border on the parent: it isn't part of scrollHeight.
export function GrowingText({ className = "", ...props }: ComponentProps<"textarea">) {
  const field = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = field.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [props.value]);
  return <textarea ref={field} rows={1} className={`block w-full resize-none bg-transparent outline-none placeholder:text-faint ${className}`} {...props} />;
}
