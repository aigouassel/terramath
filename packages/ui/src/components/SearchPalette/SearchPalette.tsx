import { Search } from "lucide-react";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type Ref,
} from "react";
import { useLinkComponent } from "../../provider/LinkProvider.tsx";
import { cx } from "../../utils/cx.ts";
import { Spinner } from "../Spinner/Spinner.tsx";
import styles from "./SearchPalette.module.css";

/** A proposal of the palette: a link, with what to show of it. */
export type SearchOption = {
  /** Unique within the palette. */
  id: string;
  href: string;
  /** The main line (may hold rendered formulas). */
  title: ReactNode;
  /** A quieter line under it: where the result sits ("Fiche de cours · Algèbre linéaire"). */
  meta?: ReactNode;
  /** Before the title (a tag, a small icon). */
  leading?: ReactNode;
};

/** Proposals of one kind, under a label ("Notions", "Fiches"). An empty group is not shown. */
export type SearchGroup = { label: string; options: SearchOption[] };

export type SearchPaletteProps = {
  open: boolean;
  /** Called on Escape, a click on the backdrop, or after following a proposal. */
  onClose: () => void;
  /** Names the palette and its field for screen readers ("Rechercher dans TerraMath"). */
  label: string;
  query: string;
  onQueryChange: (query: string) => void;
  placeholder?: string;
  groups: SearchGroup[];
  /** Results are on their way: a spinner in the field, announced through `status`. */
  loading?: boolean;
  /**
   * What to say instead of the proposals when there are none ("Aucun résultat", an error).
   * It is announced to screen readers when it changes.
   */
  status?: ReactNode;
  /** Enter with no proposal chosen (the full results page). Not called on an empty query. */
  onSubmit?: (query: string) => void;
  /** Under the proposals ("Voir tous les résultats"). */
  footer?: ReactNode;
  className?: string;
};

/**
 * A search in a modal, on the native <dialog>: a field on top, proposals under it, grouped.
 * The field is an ARIA combobox: the arrows move through the proposals while the focus stays
 * in the field (aria-activedescendant), Enter follows the one chosen, or calls `onSubmit` when
 * none is. Each proposal is a link of the app (LinkProvider): the palette knows no router.
 */
export function SearchPalette({
  open,
  onClose,
  label,
  query,
  onQueryChange,
  placeholder,
  groups,
  loading = false,
  status,
  onSubmit,
  footer,
  className,
}: SearchPaletteProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listboxId = useId();
  const statusId = useId();
  const optionPrefix = useId();
  const RouterLink = useLinkComponent();
  const [active, setActive] = useState(-1);

  const shown = groups.filter((group) => group.options.length > 0);
  const options = shown.flatMap((group) => group.options);
  const optionId = (index: number) => `${optionPrefix}-${index}`;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      inputRef.current?.select();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // New proposals: none is chosen, Enter goes to the full results again.
  const signature = options.map((o) => o.id).join("\n");
  useEffect(() => setActive(-1), [signature]);

  useEffect(() => {
    if (active >= 0) document.getElementById(optionId(active))?.scrollIntoView({ block: "nearest" });
  });

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      // Closed here rather than by the <dialog>: the browser's own Escape may first clear a field.
      event.preventDefault();
      onClose();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (options.length === 0) return;
      const step = event.key === "ArrowDown" ? 1 : -1;
      // From "none chosen", down goes to the first, up to the last.
      setActive((current) => (current === -1 ? (step === 1 ? 0 : options.length - 1) : (current + step + options.length) % options.length));
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (active >= 0) document.getElementById(optionId(active))?.click();
      else if (query.trim()) onSubmit?.(query);
    }
  };

  // A click on the backdrop lands on the <dialog> itself, outside its panel.
  const onClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === event.currentTarget) onClose();
  };

  let index = -1;
  return (
    <dialog ref={ref} className={cx(styles.dialog, className)} aria-label={label} onClose={onClose} onClick={onClick}>
      <div className={styles.panel}>
        <div className={styles.field}>
          <Search size={20} strokeWidth={1.75} aria-hidden="true" className={styles.fieldIcon} />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-label={label}
            aria-expanded={options.length > 0}
            aria-controls={listboxId}
            aria-autocomplete="list"
            aria-describedby={statusId}
            {...(active >= 0 ? { "aria-activedescendant": optionId(active) } : {})}
            className={styles.input}
            value={query}
            placeholder={placeholder}
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="search"
            onChange={(event) => onQueryChange(event.target.value)}
            onKeyDown={onKeyDown}
          />
          {loading && <Spinner size={18} className={cx(styles.spinner)} />}
        </div>

        <div id={listboxId} role="listbox" aria-label={label} className={styles.listbox} hidden={options.length === 0}>
          {shown.map((group) => (
            <div key={group.label} role="group" aria-label={group.label} className={styles.group}>
              <div className={styles.groupLabel} aria-hidden="true">
                {group.label}
              </div>
              {group.options.map((option) => {
                index += 1;
                const position = index;
                return (
                  <RouterLink
                    key={option.id}
                    id={optionId(position)}
                    href={option.href}
                    role="option"
                    aria-selected={position === active}
                    tabIndex={-1}
                    className={cx(styles.option, position === active && styles.active)}
                    onMouseMove={() => position !== active && setActive(position)}
                    onClick={onClose}
                  >
                    {option.leading && <span className={styles.leading}>{option.leading}</span>}
                    <span className={styles.text}>
                      <span className={styles.title}>{option.title}</span>
                      {option.meta && <span className={styles.meta}>{option.meta}</span>}
                    </span>
                  </RouterLink>
                );
              })}
            </div>
          ))}
        </div>

        {/* Always in the page, empty when there is nothing to say: a live region that appears
            is not announced. */}
        <div id={statusId} role="status" className={styles.status}>
          {options.length === 0 && status}
        </div>

        {footer && (
          <div className={styles.footer} onClick={(event) => event.target instanceof Element && event.target.closest("a") && onClose()}>
            {footer}
          </div>
        )}
      </div>
    </dialog>
  );
}

export type SearchButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "aria-label"> & {
  /** The text in the button, and its name for screen readers ("Rechercher"). */
  label: string;
  /** The keyboard shortcut, as shown ("⌘K", "Ctrl K"); hidden when the button is reduced to its icon. */
  shortcut?: string;
  ref?: Ref<HTMLButtonElement>;
};

/**
 * What opens the palette, in the header: a button drawn like a field, with the shortcut. On a
 * narrower window, the icon alone, on a 44 px target. Spread the shortcut in `aria-keyshortcuts` too.
 */
export function SearchButton({ label, shortcut, type = "button", className, ...rest }: SearchButtonProps) {
  // The visible label names the button: reduced to its icon, the label is only hidden from sight.
  return (
    <button type={type} className={cx(styles.button, className)} {...rest}>
      <Search size={18} strokeWidth={1.75} aria-hidden="true" />
      <span className={styles.buttonLabel}>{label}</span>
      {shortcut && (
        <kbd className={styles.shortcut} aria-hidden="true">
          {shortcut}
        </kbd>
      )}
    </button>
  );
}
