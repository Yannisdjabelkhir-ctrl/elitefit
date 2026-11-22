// Vérification des clés de licence Gumroad (abonnement EliteFit Premium).
// Les fichiers commençant par "_" dans /api ne sont pas exposés comme routes par Vercel.

const CACHE_MS = 10 * 60 * 1000; // garde le résultat 10 min pour ne pas appeler Gumroad à chaque message
const cache = new Map();

export async function verifyLicense(rawKey) {
  const licenseKey = (rawKey || "").trim();
  if (!licenseKey) return { valid: false, reason: "missing" };

  const productId = process.env.GUMROAD_PRODUCT_ID;
  if (!productId) {
    console.error("GUMROAD_PRODUCT_ID manquant dans les variables d'environnement Vercel");
    return { valid: false, reason: "config" };
  }

  const cached = cache.get(licenseKey);
  if (cached && cached.expires > Date.now()) return cached.result;

  let data;
  try {
    const r = await fetch("https://api.gumroad.com/v2/licenses/verify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        product_id: productId,
        license_key: licenseKey,
        increment_uses_count: "false",
      }),
    });
    data = await r.json().catch(() => ({}));
  } catch (e) {
    console.error("Gumroad injoignable:", e);
    return { valid: false, reason: "network" }; // pas mis en cache
  }

  let result;
  if (!data.success) {
    result = { valid: false, reason: "invalid" };
  } else {
    const p = data.purchase || {};
    if (p.refunded || p.chargebacked || p.disputed) {
      result = { valid: false, reason: "refunded" };
    } else if (p.subscription_ended_at || p.subscription_cancelled_at || p.subscription_failed_at) {
      result = { valid: false, reason: "inactive" };
    } else {
      result = { valid: true, email: p.email || null };
    }
  }

  cache.set(licenseKey, { result, expires: Date.now() + CACHE_MS });
  return result;
}

// À utiliser dans les routes premium : renvoie true si la requête peut continuer.
export async function requirePremium(req, res) {
  const result = await verifyLicense(req.headers["x-license-key"]);
  if (result.valid) return true;
  const status = result.reason === "config" || result.reason === "network" ? 503 : 403;
  res.status(status).json({ error: "premium_required", reason: result.reason });
  return false;
}
