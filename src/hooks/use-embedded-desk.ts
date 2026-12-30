import { createContext, useContext } from "react";

export const EmbeddedDeskContext = createContext(false);

export function useEmbeddedDesk() {
  return useContext(EmbeddedDeskContext);
}
