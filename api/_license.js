// Vérification des clés de licence Gumroad (abonnement EliteFit Premium).
// Fichier préfixé par "_" : Vercel ne l'expose pas comme route.
//
// Variables d'environnement Vercel :
//   GUMROAD_PRODUCT_ID  -> ID produit Gumroad de "EliteFit Premium — Accès app mensuel"
//                          (si absent, on utilise le permalink "qeznbz", accepté seulement
//                           pour les anciens produits Gumroad)

const cache = new Map(); // clé -> { ok, expires }
const CACHE_MS = 10 * 60 * 1000;

export async function verifyLicense(rawKey) {
  const key = String(rawKey || "").trim();
  if (!key || key.length > 100) return { ok: false, reason: "Clé manquante" };

  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return hit.result;

  const params = new URLSearchParams({ license_key: key, increment_uses_count: "false" });
  if (process.env.GUMROAD_PRODUCT_ID) params.set("product_id", process.env.GUMROAD_PRODUCT_ID);
  else params.set("product_permalink", "qeznbz");

  let result;
  try {
    const r = await fetch("https://api.gumroad.com/v2/licenses/verify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params.toString(),
    });
    const data = await r.json().catch(() => ({}));
    const p = data.purchase || {};

    if (!data.success) result = { ok: false, reason: "Clé de licence invalide" };
    else if (p.refunded || p.chargebacked || p.disputed) result = { ok: false, reason: "Achat remboursé ou contesté" };
    else if (p.subscription_ended_at || p.subscription_failed_at) result = { ok: false, reason: "Abonnement inactif" };
    else result = { ok: true };
  } catch {
    // Gumroad injoignable : on ne met pas en cache pour réessayer au prochain appel
    return { ok: false, reason: "Vérification impossible, réessaie dans un instant" };
  }

  cache.set(key, { result, expires: Date.now() + CACHE_MS });
  return result;
}

// À appeler en tête des routes réservées au Premium.
// Renvoie true si l'accès est autorisé, sinon répond 403 et renvoie false.
export async function requirePremium(req, res) {
  const check = await verifyLicense(req.headers["x-license-key"]);
  if (!check.ok) {
    res.status(403).json({ error: "Réservé aux abonnés EliteFit Premium", reason: check.reason });
    return false;
  }
  return true;
}
