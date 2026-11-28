import { createApp } from "./app.js";
import { env } from "./config/env.js";

const app = createApp();

app.listen(env.port, () => {
  console.log(
    `CeylonCompass API running on http://localhost:${env.port} (Gemini configured: ${Boolean(
      env.geminiApiKey
    )}, model: ${env.geminiModel})`
  );
});
