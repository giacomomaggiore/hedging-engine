import type { MDXComponents } from "mdx/types";
import type { ComponentProps } from "react";

function DocumentationLink({ href, target, rel, ...props }: ComponentProps<"a">) {
  const external = href?.startsWith("http") ?? false;

  return (
    <a
      href={href}
      target={target ?? (external ? "_blank" : undefined)}
      rel={rel ?? (external ? "noopener noreferrer" : undefined)}
      {...props}
    />
  );
}

export function useMDXComponents(): MDXComponents {
  return { a: DocumentationLink };
}
