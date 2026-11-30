import type { ReactNode } from "react";
// B lives at /kit/noticss, A at /kit/noticss/a.
const route = (href: string) => (href.endsWith("/a") ? "#a" : "#b");
export default function Link({ href, children, ...rest }: { href: string; children: ReactNode; [k: string]: unknown }) {
  return <a href={route(href)} {...rest}>{children}</a>;
}
