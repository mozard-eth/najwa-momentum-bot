// Sandbox entrypoint: copies PREDICTED.json to /output/PREDICTED.json. No network, no secrets.
import { copyFileSync, mkdirSync } from "node:fs";
mkdirSync("/output", { recursive: true });
copyFileSync("/bot/PREDICTED.json", "/output/PREDICTED.json");
console.log("PREDICTED.json copied");
