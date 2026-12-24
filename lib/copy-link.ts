import { toast } from "sonner";
import { trackEvent } from "./analytics";

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      return document.execCommand("copy");
    } catch {
      return false;
    } finally {
      ta.remove();
    }
  }
}

export async function copyLinkWithToast(url: string, places: number) {
  const copied = await copyText(url);
  if (copied) {
    trackEvent("share_copied", { places });
    toast.success("Link copied", {
      description: "Anyone with this link can open the same page.",
    });
  } else {
    toast.error("Could not copy link", {
      description: "Copy it from the address bar instead.",
    });
  }
}
