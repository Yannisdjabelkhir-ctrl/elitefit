import { verifyLicense } from "./_license.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Méthode non autorisée" });
  }
  const { licenseKey } = req.body || {};
  const result = await verifyLicense(licenseKey);
  const status = result.valid ? 200 : result.reason === "config" || result.reason === "network" ? 503 : 403;
  return res.status(status).json(result);
}
