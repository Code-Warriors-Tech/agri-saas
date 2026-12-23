import { formatLivestockSpecies } from "./livestock";
import { translate, type Locale } from "./i18n";
import { format } from "date-fns";
import { utcToZonedTime } from "date-fns-tz";

type FarmRow = {
  name: string;
  region: string;
  status: string;
  crops: { name: string }[];
};

type CropRow = {
  name: string;
  farmCrops: { name: string }[];
};

type LivestockRow = {
  label: string;
  species: string;
  headCount: number;
  healthStatus: string;
  farm: { name: string };
};

const BASE_KEYWORDS = {
  attention: ["attention", "issue", "status", "irrigation", "healthy", "need", "problem", "alert"],
  crop: ["crop", "action", "task", "harvest", "plant", "grow", "field"],
  farm: ["farm", "location", "region", "plot", "field"],
  livestock: ["livestock", "cattle", "herd", "animal", "poultry", "goat", "sheep", "pig"],
  subscription: ["subscription", "billing", "plan", "premium", "payment", "upgrade"],
};

const LOCALE_KEYWORDS: Partial<Record<Locale, Partial<Record<keyof typeof BASE_KEYWORDS, string[]>>>> = {
  ha: {
    attention: ["kulawa", "matsala", "gona", "lura"],
    crop: ["amfani", "shuka", "gona"],
    farm: ["gona", "yanki"],
    livestock: ["dabbobi", "shanu", "kaji"],
    subscription: ["biyan", "shirin", "tsarin"],
  },
  yo: {
    attention: ["ifiyesi", "aṣoju", "oko", "aṣeyọri"],
    crop: ["irugbin", "igbin", "oko"],
    farm: ["oko", "agbegbe"],
    livestock: ["ẹranko", "malu", "adie"],
    subscription: ["owo", "eto", "síṣe"],
  },
  ig: {
    attention: ["lekwasi", "nsogbu", "ubi"],
    crop: ["ọkụkụ", "kọrọ", "ubi"],
    farm: ["ubi", "mpaghara"],
    livestock: ["anụmanụ", "ehi", "ọkụkọ"],
    subscription: ["ụgwọ", "atụmatụ", "nde"],
  },
  fr: {
    attention: ["attention", "problème", "statut", "irrigation", "exploitation", "besoin"],
    crop: ["culture", "récolte", "tâche", "champ", "action"],
    farm: ["ferme", "exploitation", "région", "emplacement"],
    livestock: ["élevage", "bétail", "troupeau", "animal", "volaille"],
    subscription: ["abonnement", "facturation", "forfait", "plan"],
  },
  sw: {
    attention: ["tahadhari", "hali", "shamba", "hitaji"],
    crop: ["mazao", "mvua", "kazi", "shamba"],
    farm: ["shamba", "eneo", "mkoa"],
    livestock: ["mifugo", "ng'ombe", "kuku", "wanyama"],
    subscription: ["usajili", "malipo", "mpango"],
  },
};

function normalizeMessage(value: string) {
  return value.trim().toLowerCase();
}

function promptWords(locale: Locale, key: "assistant.prompt.farms" | "assistant.prompt.crops" | "assistant.prompt.subscription") {
  return normalizeMessage(translate(locale, key))
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word.length > 3);
}

function matchesTopic(message: string, topic: keyof typeof BASE_KEYWORDS, locale: Locale) {
  const terms = [
    ...BASE_KEYWORDS[topic],
    ...(LOCALE_KEYWORDS[locale]?.[topic] ?? []),
  ];

  if (topic === "attention") {
    terms.push(...promptWords(locale, "assistant.prompt.farms"));
  } else if (topic === "crop") {
    terms.push(...promptWords(locale, "assistant.prompt.crops"));
  } else if (topic === "subscription") {
    terms.push(...promptWords(locale, "assistant.prompt.subscription"));
  }

  return terms.some((term) => message.includes(term));
}

function unassignedFarmLabel(locale: Locale) {
  const labels: Record<Locale, string> = {
    en: "unassigned farm",
    ha: "gona da ba a sanya ba",
    yo: "oko ti a ko yan",
    ig: "ubi e nyereghị",
    fr: "exploitation non assignée",
    sw: "shamba lisilokabidhiwa",
  };
  return labels[locale] ?? labels.en;
}

export function getAssistantReply(
  message: string,
  locale: Locale,
  farms: FarmRow[],
  crops: CropRow[],
  livestock: LivestockRow[],
) {
  const normalized = normalizeMessage(message);
  const attentionFarms = farms.filter(
    (farm) => farm.status.toLowerCase() !== "active" && farm.status.toLowerCase() !== "healthy",
  );

  if (!normalized) {
    return translate(locale, "assistant.replies.empty");
  }

  if (farms.length === 0) {
    return translate(locale, "assistant.replies.noFarms");
  }

  if (matchesTopic(normalized, "attention", locale)) {
    if (attentionFarms.length === 0) {
      return translate(locale, "assistant.replies.allFarmsHealthy");
    }

    const summary = attentionFarms.map((farm) => `${farm.name} (${farm.region}): ${farm.status}`).join("; ");
    return translate(locale, "assistant.replies.farmsNeedAttention", { summary });
  }

  if (matchesTopic(normalized, "crop", locale)) {
    if (crops.length === 0) {
      return translate(locale, "assistant.replies.noCrops");
    }

    const summary = crops
      .map((crop) => `${crop.name} @ ${crop.farmCrops[0]?.name ?? unassignedFarmLabel(locale)}`)
      .join("; ");
    return translate(locale, "assistant.replies.cropsSummary", { summary });
  }

  if (matchesTopic(normalized, "farm", locale)) {
    const summary = farms
      .map((farm) => `${farm.name} (${farm.region}, ${farm.crops.length} crops, ${farm.status})`)
      .join("; ");
    return translate(locale, "assistant.replies.farmsList", { count: farms.length, summary });
  }

  if (matchesTopic(normalized, "livestock", locale)) {
    if (livestock.length === 0) {
      return translate(locale, "assistant.replies.noLivestock");
    }

    const needsCare = livestock.filter(
      (item) => item.healthStatus === "CRITICAL" || item.healthStatus === "TREATMENT",
    );
    const summary = livestock
      .map(
        (item) =>
          `${item.label} (${formatLivestockSpecies(item.species)}, ${item.headCount}, ${item.farm.name})`,
      )
      .join("; ");

    if (
      needsCare.length > 0 &&
      (matchesTopic(normalized, "attention", locale) ||
        normalized.includes("health") ||
        normalized.includes("lafiya") ||
        normalized.includes("santé") ||
        normalized.includes("afya"))
    ) {
      return translate(locale, "assistant.replies.livestockNeedCare", {
        count: needsCare.length,
        summary,
      });
    }

    return translate(locale, "assistant.replies.livestockSummary", { summary });
  }

  if (matchesTopic(normalized, "subscription", locale)) {
    return translate(locale, "assistant.replies.subscription");
  }

  // Generate actionable farm operation suggestions based on actual data
  return generateFarmSuggestions(locale, farms, crops, livestock);
}

function generateFarmSuggestions(
  locale: Locale,
  farms: FarmRow[],
  crops: CropRow[],
  livestock: LivestockRow[],
) {
  const suggestions: string[] = [];

  // Check for farms needing attention
  const attentionFarms = farms.filter(
    (farm) => farm.status.toLowerCase() !== "active" && farm.status.toLowerCase() !== "healthy",
  );

  if (attentionFarms.length > 0) {
    const farmNames = attentionFarms.map((f) => f.name).join(", ");
    suggestions.push(
      translate(locale, "assistant.replies.farmsNeedAttention", {
        summary: farmNames,
      }),
    );
  }

  // Crop-related suggestions
  if (crops.length > 0) {
    const cropNames = crops.map((c) => c.name).join(", ");
    // Check if any crops are near harvest (simplified - no date data, just suggest monitoring)
    suggestions.push(
      translate(locale, "assistant.replies.cropsSummary", {
        summary: cropNames,
      }),
    );
  }

  // Livestock health suggestions
  if (livestock.length > 0) {
    const needsCare = livestock.filter(
      (item) => item.healthStatus === "CRITICAL" || item.healthStatus === "TREATMENT",
    );
    if (needsCare.length > 0) {
      const summary = needsCare
        .map(
          (item) =>
            `${item.label} (${formatLivestockSpecies(item.species)}, ${item.headCount}, ${item.farm.name})`,
        )
        .join("; ");
      suggestions.push(
        translate(locale, "assistant.replies.livestockNeedCare", {
          count: needsCare.length,
          summary,
        }),
      );
    } else {
      const summary = livestock
        .map(
          (item) =>
            `${item.label} (${formatLivestockSpecies(item.species)}, ${item.headCount}, ${item.farm.name})`,
        )
        .join("; ");
      suggestions.push(
        translate(locale, "assistant.replies.livestockSummary", { summary }),
      );
    }
  }

  // Farm operations suggestions based on available data
  if (farms.length > 0 && crops.length > 0) {
    // Suggest crop rotation or planning based on existing crops
    const cropCount = crops.length;
    suggestions.push(
      translate(locale, "assistant.replies.farmsList", {
        count: farms.length,
        summary: farms.map((f) => `${f.name} (${f.crops.length} crops)`).join("; "),
      }),
    );
  }

  // General subscription/plan suggestion
  if (farms.length > 0) {
    suggestions.push(
      translate(locale, "assistant.replies.subscription"),
    );
  }

  // Return a random suggestion or the first one if available
  if (suggestions.length > 0) {
    return suggestions[0];
  }

  return translate(locale, "assistant.replies.fallback");
}

export function parseChatLocale(value: unknown): Locale {
  const locales: Locale[] = ["en", "ha", "yo", "ig", "fr", "sw"];
  return locales.includes(value as Locale) ? (value as Locale) : "en";
}
