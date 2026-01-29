import ptBR from "./pt-BR";
import enUS from "./en-US";

export type Language = "pt-BR" | "en-US";

export const dict = {
  "pt-BR": ptBR,
  "en-US": enUS,
};

export const DEFAULT_LANGUAGE = (): Language => {
  const nav = (navigator.language || "").toLowerCase();
  return nav.startsWith("pt") ? "pt-BR" : "en-US";
};
