import {
  Dropdown,
  DropdownItem,
  DropdownSection,
  DropdownSeparator,
  IconButton,
  LinkButton,
} from "@terramath/ui";
import { CircleUserRound, Citrus, LogOut, Settings } from "lucide-react";
import { useLocation, useNavigate } from "react-router";
import { signInPath } from "./returnPath.ts";
import { useCurrentUser } from "./useCurrentUser.ts";
import styles from "./UserMenu.module.css";

const icon = { size: 18, strokeWidth: 1.75, "aria-hidden": true } as const;

type Props = {
  /** Also offer "Créer un compte" to a signed-out visitor (home page, discovery mode). */
  signUp?: boolean;
};

/**
 * Signed out: "Se connecter" (and "Créer un compte"). Signed in: the account menu (email,
 * settings, the lemon page, sign out). Usage and display are reached from the settings.
 */
export function UserMenu({ signUp = false }: Props) {
  const { current, signOut } = useCurrentUser();
  const navigate = useNavigate();
  // Signing in from a page leads back to it.
  const { pathname, search } = useLocation();
  const here = pathname + search;

  if (current.kind === "loading") return null;
  if (current.kind === "visitor") {
    return (
      <>
        <LinkButton variant="invisible" href={signInPath(here)} className={signUp ? styles.hideNarrow : undefined}>
          Se connecter
        </LinkButton>
        {signUp && (
          <LinkButton variant="primary" href={signInPath(here, { signUp: true })}>
            Créer un compte
          </LinkButton>
        )}
      </>
    );
  }

  const { user } = current;

  async function leave() {
    await signOut();
    navigate("/", { replace: true });
  }

  return (
    <Dropdown
      label="Menu du compte"
      trigger={(props) => (
        <IconButton aria-label="Menu du compte" icon={<CircleUserRound size={22} strokeWidth={1.75} aria-hidden="true" />} {...props} />
      )}
    >
      {(close) => (
        <>
          <DropdownSection>
            <span>
              Connecté·e en tant que
              <br />
              <span className={styles.email}>{user.email}</span>
            </span>
          </DropdownSection>
          <DropdownSeparator />
          <DropdownItem href="/parametres" onClick={close} icon={<Settings {...icon} />}>
            Paramètres
          </DropdownItem>
          <DropdownItem href="/citron" onClick={close} icon={<Citrus {...icon} />}>
            Le citron
          </DropdownItem>
          <DropdownSeparator />
          <DropdownItem
            onClick={() => {
              close();
              void leave();
            }}
            icon={<LogOut {...icon} />}
          >
            Se déconnecter
          </DropdownItem>
        </>
      )}
    </Dropdown>
  );
}
