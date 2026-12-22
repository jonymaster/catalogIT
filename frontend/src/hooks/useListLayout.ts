import { useState } from "react";
import { useIsDesktop } from "./useIsDesktop";

export function useListLayout() {
  const mobile = !useIsDesktop();
  const [table, setTable] = useState(false);
  return { mobile, table, setTable };
}
