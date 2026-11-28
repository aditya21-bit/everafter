import fs from "fs";
const body = {
  agent_framework: "opencode",
  agent_llm_model: "deepseek-v4.1-flash-free",
  agent_goal: "Fix photo uploads in the EverAfter card editor",
  sdk_framework: "nodejs",
};
const res = await fetch("https://api.cloudinary.com/v1_1/provisioning/clouds", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
  signal: AbortSignal.timeout(60000),
});
const text = await res.text();
console.log("status", res.status);
fs.writeFileSync("D:/EverAfter/everafter-server/_claimable-cloud.json", text);
try {
  const json = JSON.parse(text);
  console.log("id", json.id);
  console.log("expires_at", json.expires_at);
  console.log("claim_url", json.claim_url);
  const pe = json.product_environments?.[0] ?? {};
  console.log("cloud_name", pe.cloud_name);
  console.log("api_key", pe.api_key);
  console.log("api_secret_len", pe.api_secret?.length);
} catch {
  console.log(text.slice(0, 1000));
}
