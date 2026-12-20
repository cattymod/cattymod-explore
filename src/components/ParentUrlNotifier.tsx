import { useEffect } from "react";
import { useLocation } from "react-router-dom";

export default function ParentUrlNotifier() {
  const { pathname, search, hash } = useLocation();

  useEffect(() => {
    window.parent.postMessage(
      { url: window.location.href },
      "https://cattymod.app",
    );
  }, [pathname, search, hash]);

  return null;
}