import type { Domain, Level } from "@terramath/sdk";
import type { BreadcrumbItem } from "@terramath/ui";
import { DOMAIN_LABELS, LEVEL_LABELS } from "../i18n/labels.ts";
import { levelAnchor } from "./domainProgramme.ts";
import { capitalized } from "./filters.ts";

/**
 * The paths of the breadcrumb, always from the domains index (never from where the user came):
 * Domaines › domain › level › notion. The last item is the current page, without a link.
 */
export function domainBreadcrumb(domain: Domain, level?: Level): BreadcrumbItem[] {
  const name = capitalized(DOMAIN_LABELS[domain]);
  if (!level) return [{ label: "Domaines", href: "/" }, { label: name }];
  return [{ label: "Domaines", href: "/" }, { label: name, href: `/domaines/${domain}` }, { label: LEVEL_LABELS[level] }];
}

type NotionRef = { slug: string; title: string; domain: Domain; level: Level };

/** A notion's page, which is also where its sheets are read. */
export function notionBreadcrumb(notion: NotionRef): BreadcrumbItem[] {
  const domainHref = `/domaines/${notion.domain}`;
  return [
    { label: "Domaines", href: "/" },
    { label: capitalized(DOMAIN_LABELS[notion.domain]), href: domainHref },
    { label: LEVEL_LABELS[notion.level], href: `${domainHref}#${levelAnchor(notion.level)}` },
    { label: notion.title },
  ];
}
