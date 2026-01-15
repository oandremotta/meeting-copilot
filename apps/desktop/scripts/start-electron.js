const { spawn } = require("child_process");
const { join } = require("path");

const electronPath = join(__dirname, "../../../node_modules/electron/dist/electron.exe");
const appPath = join(__dirname, "..");

const env = { ...process.env };
delete env.ELECTRON_RUN_AS_NODE;

const child = spawn(electronPath, [appPath], {
  stdio: "inherit",
  env,
});

child.on("close", (code) => {
  process.exit(code || 0);
});

child.on("error", (err) => {
  console.error("Failed to start Electron:", err);
  process.exit(1);
});
