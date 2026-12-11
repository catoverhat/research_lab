// The app's icons, from lucide-react (ISC): line icons on a 24px grid, drawn at 20px in currentColor,
// one SVG per icon (no icon font). Decorative: the text next to them names the action, so they are
// aria-hidden. Add an icon here, by what it means in the app, rather than importing lucide elsewhere.
import { cn } from "@/shared/ui/cn";
import {
  ArrowRightLeft,
  Ban,
  Camera,
  CircleCheck,
  Contrast,
  CopyPlus,
  ExternalLink,
  FlaskConical,
  FolderOpen,
  Images,
  LoaderCircle,
  Lock,
  LogOut,
  Menu,
  Merge,
  Package,
  Printer,
  Save,
  Search,
  Trash2,
  User,
  X,
  Plus,
  ScanLine,
  ChevronRight,
  ArrowUpRight,
  type LucideIcon,
} from "lucide-react";

const icon = (Icon: LucideIcon) =>
  function AppIcon({ className }: { className?: string }) {
    return (
      <Icon
        size={20}
        aria-hidden="true"
        className={cn("shrink-0", className)}
      />
    );
  };

export const FlaskIcon = icon(FlaskConical);
export const MenuIcon = icon(Menu);
export const CloseIcon = icon(X);
export const FolderIcon = icon(FolderOpen);
export const BoxIcon = icon(Package);
export const PersonIcon = icon(User);
export const ContrastIcon = icon(Contrast);
export const LogoutIcon = icon(LogOut);
export const CompareIcon = icon(ArrowRightLeft);
export const PrintIcon = icon(Printer);
/** A frozen recipe: its composition no longer changes. */
export const LockIcon = icon(Lock);
export const SaveIcon = icon(Save);
/** Something was saved: the message next to it says what. */
export const SavedIcon = icon(CircleCheck);
export const DeleteIcon = icon(Trash2);
export const NewVersionIcon = icon(CopyPlus);
/** A link that opens in another tab. */
export const ExternalLinkIcon = icon(ExternalLink);
export const SearchIcon = icon(Search);
/** Empties a field (the same mark as CloseIcon, another meaning). */
export const ClearIcon = icon(X);
/** Takes a photo with the camera. */
export const CameraIcon = icon(Camera);
/** A submit button is working (give it `motion-safe:animate-spin`). */
export const LoadingIcon = icon(LoaderCircle);
/** Picks a photo from the gallery. */
export const GalleryIcon = icon(Images);
/** Voids a price: it stays in the history, marked, and stops counting. */
export const VoidIcon = icon(Ban);
/** Merges a supplier into the right one: its prices move and it disappears. */
export const MergeIcon = icon(Merge);
/** Creates or adds something: a product, a price. */
export const AddIcon = icon(Plus);
/** Captures with photos that wait to be processed or reviewed. */
export const CapturesIcon = icon(ScanLine);
/** Opens the page the link names («Revisar»). */
export const OpenIcon = icon(ChevronRight);
/** A link to another section of the app (another site is ExternalLinkIcon). */
export const OtherSectionIcon = icon(ArrowUpRight);
