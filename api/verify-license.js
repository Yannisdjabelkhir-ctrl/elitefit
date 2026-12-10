import { verifyLicense } from "./_license.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Méthode non autorisée" });
  }
  const { licenseKey } = req.body || {};
  const check = await verifyLicense(licenseKey);
  return res.status(check.ok ? 200 : 403).json({ valid: check.ok, reason: check.reason });
}
