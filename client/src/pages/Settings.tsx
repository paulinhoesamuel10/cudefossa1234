import { useLocation } from "wouter";
import { useI18n } from "@/i18n/LanguageContext";

export default function Settings() {
  const [, setLocation] = useLocation();
  const { language, setLanguage, t } = useI18n();

  return (
    <div className="p-4 space-y-4">
      <button className="text-sm opacity-80" onClick={() => setLocation("/")}>
        ← {t.common.back}
      </button>

      <h1 className="text-xl font-semibold">{t.common.settings}</h1>

      <div className="rounded-xl border border-white/10 p-4 space-y-3">
        <div className="text-sm opacity-80">🌐 {t.common.language}</div>

        <div className="space-y-2">
          <button
            className={`w-full text-left rounded-lg px-3 py-2 border border-white/10 ${
              language === "pt-BR" ? "bg-white/10" : ""
            }`}
            onClick={() => setLanguage("pt-BR")}
          >
            🇧🇷 {t.common.portugueseBR}
          </button>

          <button
            className={`w-full text-left rounded-lg px-3 py-2 border border-white/10 ${
              language === "en-US" ? "bg-white/10" : ""
            }`}
            onClick={() => setLanguage("en-US")}
          >
            🇺🇸 {t.common.englishUS}
          </button>
        </div>
      </div>
    </div>
  );
}
