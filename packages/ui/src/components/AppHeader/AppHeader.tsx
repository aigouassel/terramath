import { Menu, X } from "lucide-react";
import { useEffect, useEffectEvent, useId, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { cx } from "../../utils/cx.ts";
import { IconButton } from "../IconButton/IconButton.tsx";
import styles from "./AppHeader.module.css";

export type AppHeaderProps = {
  /** Left: the logo (linked home) or a back link ("‹ Registre"). */
  start: ReactNode;
  /**
   * Centre: navigation links (`<Link variant="nav" current={…}>`), centred on the bar
   * whatever the widths of the sides. On a phone, it moves into the burger menu, with `end`.
   */
  center?: ReactNode;
  /** Right: icon buttons (theme, account) or the visitor's "Se connecter / Créer un compte". */
  end?: ReactNode;
  /**
   * The search (a `SearchButton`), after `start`. It never folds into the burger menu: on a
   * phone, it moves to the right of the bar, next to the burger.
   */
  search?: ReactNode;
  className?: string;
};

/**
 * The 56 px bar on top of every screen, with a hairline under it. Its width and spacing never
 * change from one page to another (the widest column, `--measure-wider`), whatever the column
 * of the page under it: the logo and the buttons stay put while navigating.
 *
 * With a `center`, on a phone, `center` and `end` fold into a burger menu: a panel under the
 * bar. They are rendered once, whatever the width (the panel is the same element as the
 * desktop slots), so a control in `end` keeps its state when the window is resized.
 */
export function AppHeader({ start, center, end, search, className }: AppHeaderProps) {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const headerRef = useRef<HTMLElement>(null);
  const burgerRef = useRef<HTMLButtonElement>(null);
  const foldable = center !== undefined;

  const onPointerDown = useEffectEvent((event: PointerEvent) => {
    if (!headerRef.current?.contains(event.target as Node)) setOpen(false);
  });
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== "Escape") return;
    // A dropdown open inside the menu (the account menu) closes first, on its own.
    if (headerRef.current?.querySelector(`#${CSS.escape(menuId)} [aria-expanded="true"]`)) return;
    setOpen(false);
    burgerRef.current?.focus();
  });

  useEffect(() => {
    if (!open) return;
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  // Following a link of the menu leads to another page: the menu closes behind it.
  const closeOnLink = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target instanceof Element && event.target.closest("a")) setOpen(false);
  };

  const centerSlot = foldable && (
    <nav aria-label="Navigation principale" className={styles.center}>
      {center}
    </nav>
  );
  const endSlot = end && <div className={styles.end}>{end}</div>;

  return (
    <header ref={headerRef} className={cx(styles.header, className)}>
      <div className={cx(styles.inner, foldable && styles.withCenter)}>
        <div className={styles.start}>
          {start}
          {search && <div className={styles.search}>{search}</div>}
        </div>
        {foldable ? (
          <>
            <div className={styles.burger}>
              <IconButton
                ref={burgerRef}
                aria-label="Menu"
                aria-expanded={open}
                aria-controls={menuId}
                icon={
                  open ? (
                    <X size={22} strokeWidth={1.75} aria-hidden="true" />
                  ) : (
                    <Menu size={22} strokeWidth={1.75} aria-hidden="true" />
                  )
                }
                onClick={() => setOpen(!open)}
              />
            </div>
            <div id={menuId} className={cx(styles.menu, open && styles.open)} onClick={closeOnLink}>
              {centerSlot}
              {endSlot}
            </div>
          </>
        ) : (
          endSlot
        )}
      </div>
    </header>
  );
}
