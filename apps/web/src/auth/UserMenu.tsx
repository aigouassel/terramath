import {
  Dropdown,
  DropdownItem,
  DropdownSection,
  DropdownSeparator,
  IconButton,
} from "@terramath/ui";
import { CircleUserRound, LogIn, LogOut, Menu, Settings, UserPlus } from "lucide-react";
import { useLocation, useNavigate } from "react-router";
import { signInPath } from "./returnPath.ts";
import { useCurrentUser } from "./useCurrentUser.ts";
import styles from "./UserMenu.module.css";

const icon = { size: 18, strokeWidth: 1.75, "aria-hidden": true } as const;

/**
 * Signed out: a burger menu with "Se connecter" and "Créer un compte". Signed in: the account
 * menu (email, settings, sign out). Usage and display are reached from the settings.
 */
export function UserMenu() {
  const { current, signOut } = useCurrentUser();
  const navigate = useNavigate();
  // Signing in from a page leads back to it.
  const { pathname, search } = useLocation();
  const here = pathname + search;

  if (current.kind === "loading") return null;
  if (current.kind === "visitor") {
    return (
      <Dropdown
        label="Menu de connexion"
        trigger={(props) => (
          <IconButton aria-label="Se connecter ou créer un compte" icon={<Menu size={22} strokeWidth={1.75} aria-hidden="true" />} {...props} />
        )}
      >
        {(close) => (
          <>
            <DropdownItem href={signInPath(here)} onClick={close} icon={<LogIn {...icon} />}>
              Se connecter
            </DropdownItem>
            <DropdownItem href={signInPath(here, { signUp: true })} onClick={close} icon={<UserPlus {...icon} />}>
              Créer un compte
            </DropdownItem>
          </>
        )}
      </Dropdown>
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
