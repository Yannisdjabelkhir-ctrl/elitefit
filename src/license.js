// Clé de licence Gumroad stockée sur l'appareil. Elle est revérifiée
// côté serveur à chaque appel IA : la stocker ne suffit pas à tricher.
export const LICENSE_STORAGE_KEY = "elitefit_license";
export const GUMROAD_URL = "https://seghir6.gumroad.com/l/qeznbz";

export function getLicenseKey() {
  try { return localStorage.getItem(LICENSE_STORAGE_KEY) || ""; } catch { return ""; }
}

export function premiumHeaders() {
  return { "Content-Type": "application/json", "X-License-Key": getLicenseKey() };
}

// Vérifie une clé auprès du serveur. Renvoie { valid, reason }.
export async function checkLicense(key) {
  try {
    const r = await fetch("/api/verify-license", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ licenseKey: key }),
    });
    const data = await r.json().catch(() => ({}));
    return { valid: !!data.valid, reason: data.reason };
  } catch {
    return { valid: false, reason: "Connexion impossible, réessaie" };
  }
}

// Boutique EliteFit (Etsy) : ebooks PDF et produits physiques, utilisés hors de l'app.
export const ETSY_SHOP_URL = "https://fitbyseghir.etsy.com";

// true quand l'app tourne dans l'app Android du Play Store (TWA app.elitefit.twa).
// Dans ce cas, aucun lien ni texte ne doit renvoyer vers un paiement hors Google Play
// pour le Premium (règles de paiement Google Play).
const TWA_FLAG = "elitefit_play_app";
export const IS_PLAY_APP = (() => {
  try {
    if (document.referrer.startsWith("android-app://app.elitefit.twa")) {
      sessionStorage.setItem(TWA_FLAG, "1");
      return true;
    }
    return sessionStorage.getItem(TWA_FLAG) === "1";
  } catch { return false; }
})();
