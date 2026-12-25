const fs = require("fs");
const path = require("path");

const srcDir = path.resolve(__dirname, "..", "frontend");
const destDir = path.resolve(__dirname, "..", "www");

fs.rmSync(destDir, { recursive: true, force: true });
fs.mkdirSync(destDir, { recursive: true });

for (const file of fs.readdirSync(srcDir)) {
  const srcPath = path.join(srcDir, file);
  const destPath = path.join(destDir, file);
  if (file.endsWith(".html")) {
    let html = fs.readFileSync(srcPath, "utf8");
    html = html
      .replace(/\/static\//g, "./")
      .replace(/href="\/favicon\.ico"/g, 'href="./favicon.ico"')
      .replace(/href="\/icon\.png"/g, 'href="./icon.png"')
      .replace(/href="\/manifest\.json"/g, 'href="./manifest.json"');
    fs.writeFileSync(destPath, html, "utf8");
  } else {
    fs.copyFileSync(srcPath, destPath);
  }
}

console.log("Prepared www/ from frontend/ with relative asset paths.");
