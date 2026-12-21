import "katex/dist/katex.min.css";
import Markdown from "react-markdown";
import rehypeKatex from "rehype-katex";
import remarkMath from "remark-math";
import { displayMathOnOwnLines } from "./displayMath.ts";
import styles from "./MathText.module.css";

/*
 * Renders text written by Claude or by the user: Markdown with LaTeX between $…$ and $$…$$.
 * Safe by default: react-markdown never renders raw HTML (no rehype-raw), and drops
 * dangerous link protocols; KaTeX runs with `trust: false`, so \href and friends are off.
 * A malformed formula is shown in red instead of breaking the page (`throwOnError: false`).
 * Typography comes from the design system: use <Md> (a Prose around it, with its tone); bare
 * MathText only goes in a slot that brings its own typography (a conversation message, a preview).
 */
export function MathText({
  children,
  className,
  inline = false,
}: {
  children: string;
  className?: string | undefined;
  /**
   * A single line inside a line of the interface (a heading in a list of results): a <span>,
   * its paragraph unwrapped. Only for a short text: a list or a display formula would break the line.
   */
  inline?: boolean;
}) {
  const Wrapper = inline ? "span" : "div";
  return (
    <Wrapper className={className ? `${styles.text} ${className}` : styles.text}>
      <Markdown
        remarkPlugins={[remarkMath]}
        rehypePlugins={[[rehypeKatex, { throwOnError: false, strict: "ignore", trust: false }]]}
        components={{
          a: (props) => <a {...props} target="_blank" rel="noreferrer" />,
          ...(inline && { p: ({ children: text }) => <>{text}</> }),
        }}
      >
        {inline ? children : displayMathOnOwnLines(children)}
      </Markdown>
    </Wrapper>
  );
}
