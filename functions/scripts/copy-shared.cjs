// Copies the app's date/money/alert rules into the functions source so the
// Cloud Function and the app create identical notifications.
const fs = require("fs");
const path = require("path");
const from = path.join(__dirname, "..", "..", "src", "lib", "profit.ts");
const to = path.join(__dirname, "..", "src", "shared", "profit.ts");
fs.mkdirSync(path.dirname(to), { recursive: true });
fs.writeFileSync(
  to,
  "// GENERATED from src/lib/profit.ts by scripts/copy-shared.cjs - do not edit.\n" +
    fs.readFileSync(from, "utf8"),
);
console.log("copied", path.relative(process.cwd(), from), "->", path.relative(process.cwd(), to));
