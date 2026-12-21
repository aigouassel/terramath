/*
 * @terramath/ui — the TerraMath design system ("Carnet").
 *
 * Knows nothing of the app's data: a domain tag takes a tone, not a Domain; the answer
 * preview takes rendered content, not Markdown. apps/web maps its data to these props.
 * Import the styles once at the app's entry: `import "@terramath/ui/styles.css"`.
 */

export { LinkProvider, useLinkComponent, type LinkComponent, type LinkComponentProps } from "./provider/LinkProvider.tsx";
export { cx } from "./utils/cx.ts";
export { VisuallyHidden } from "./utils/VisuallyHidden.tsx";

// Components
export { AnimatedLogo, type AnimatedLogoProps } from "./components/AnimatedLogo/AnimatedLogo.tsx";
export { Banner, type BannerProps, type BannerVariant } from "./components/Banner/Banner.tsx";
export { Breadcrumb, type BreadcrumbItem, type BreadcrumbProps } from "./components/Breadcrumb/Breadcrumb.tsx";
export { SideNav, type SideNavItem, type SideNavProps } from "./components/SideNav/SideNav.tsx";
export { Button, LinkButton, type ButtonProps, type ButtonSize, type ButtonVariant, type LinkButtonProps } from "./components/Button/Button.tsx";
export { Card, type CardProps } from "./components/Card/Card.tsx";
export { Checkbox, CheckboxGroup, type CheckboxGroupProps, type CheckboxProps } from "./components/Checkbox/Checkbox.tsx";
export { CheckIndicator, type CheckIndicatorProps } from "./components/CheckIndicator/CheckIndicator.tsx";
export { DataTable, type DataTableColumn, type DataTableProps } from "./components/DataTable/DataTable.tsx";
export { CardGrid, CardGridItem, type CardGridItemProps, type CardGridProps } from "./components/CardGrid/CardGrid.tsx";
export { Dialog, type DialogProps } from "./components/Dialog/Dialog.tsx";
export {
  SearchButton,
  SearchPalette,
  type SearchButtonProps,
  type SearchGroup,
  type SearchOption,
  type SearchPaletteProps,
} from "./components/SearchPalette/SearchPalette.tsx";
export { Divider } from "./components/Divider/Divider.tsx";
export { Eyebrow, type EyebrowProps } from "./components/Eyebrow/Eyebrow.tsx";
export { EmptyState, type EmptyStateProps } from "./components/EmptyState/EmptyState.tsx";
export {
  TerraMap,
  type FocusReach,
  type TerraMapEdge,
  type TerraMapGroup,
  type TerraMapLabels,
  type TerraMapNode,
  type TerraMapProps,
} from "./components/TerraMap/TerraMap.tsx";
export { MapFilters, type MapFilterFacet, type MapFiltersLabels, type MapFiltersProps } from "./components/MapFilters/MapFilters.tsx";
export { PlaceSheet, type PlaceSheetLabels, type PlaceSheetProps } from "./components/PlaceSheet/PlaceSheet.tsx";
export { IconButton, type IconButtonProps } from "./components/IconButton/IconButton.tsx";
export { IndexCard, IndexGrid, type IndexCardProps, type IndexGridProps } from "./components/IndexCard/IndexCard.tsx";
export { Link, TextButton, type LinkProps } from "./components/Link/Link.tsx";
export { LemonMark, Logo, type LogoProps } from "./components/Logo/Logo.tsx";
export { Prose, type ProseProps } from "./components/Prose/Prose.tsx";
export { SelectMenu, type SelectMenuOption, type SelectMenuProps } from "./components/SelectMenu/SelectMenu.tsx";
export { SegmentedControl, type SegmentedControlProps, type SegmentedOption } from "./components/SegmentedControl/SegmentedControl.tsx";
export { Switch, type SwitchProps } from "./components/Switch/Switch.tsx";
export { Skeleton, type SkeletonProps } from "./components/Skeleton/Skeleton.tsx";
export { Spinner, type SpinnerProps } from "./components/Spinner/Spinner.tsx";
export { Tag, TAG_TONES, type TagProps, type TagTone } from "./components/Tag/Tag.tsx";
export { TextField, type TextFieldProps } from "./components/TextField/TextField.tsx";
export { Tooltip, type TooltipProps } from "./components/Tooltip/Tooltip.tsx";

// Composites
export { AnswerField, type AnswerFieldProps } from "./components/AnswerField/AnswerField.tsx";
export {
  Conversation,
  ConversationMessage,
  type ConversationMessageProps,
  type ConversationProps,
} from "./components/Conversation/Conversation.tsx";
export { ProgressNote, type ProgressNoteProps } from "./components/ProgressNote/ProgressNote.tsx";
export { QuestionCard, type QuestionCardProps } from "./components/QuestionCard/QuestionCard.tsx";
export { ReferenceList, type Reference, type ReferenceListProps } from "./components/ReferenceList/ReferenceList.tsx";
export {
  RegistryItem,
  RegistryList,
  RegistryRow,
  type RegistryRowProps,
} from "./components/RegistryRow/RegistryRow.tsx";
export { Proof, type ProofProps } from "./components/Proof/Proof.tsx";
export { Statement, type StatementProps } from "./components/Statement/Statement.tsx";
export { SolutionBox, type SolutionBoxProps } from "./components/SolutionBox/SolutionBox.tsx";

// Layout
export { AppHeader, type AppHeaderProps } from "./components/AppHeader/AppHeader.tsx";
export {
  Dropdown,
  DropdownItem,
  DropdownSection,
  DropdownSeparator,
  type DropdownItemProps,
  type DropdownProps,
} from "./components/Dropdown/Dropdown.tsx";
export { Page, PageTitle, type PageProps, type PageTitleProps } from "./components/Page/Page.tsx";
export { Section, type SectionProps } from "./components/Section/Section.tsx";
export { SectionTitle, type SectionTitleProps } from "./components/SectionTitle/SectionTitle.tsx";
export {
  TableOfContents,
  type TableOfContentsItem,
  type TableOfContentsProps,
} from "./components/TableOfContents/TableOfContents.tsx";
