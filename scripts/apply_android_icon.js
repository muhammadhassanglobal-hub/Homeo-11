const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const androidMain = path.join(root, "android", "app", "src", "main");
const manifestPath = path.join(androidMain, "AndroidManifest.xml");
const iconSrcRoot = path.join(root, "assets", "android");
const resDestRoot = path.join(androidMain, "res");

// 1. Inject android:usesCleartextTraffic="true"
if (fs.existsSync(manifestPath)) {
  let manifest = fs.readFileSync(manifestPath, "utf8");
  if (!manifest.includes("android:usesCleartextTraffic")) {
    manifest = manifest.replace(
      "<application",
      '<application android:usesCleartextTraffic="true"'
    );
    fs.writeFileSync(manifestPath, manifest, "utf8");
    console.log("Injected android:usesCleartextTraffic=\"true\" into AndroidManifest.xml");
  }
}

// 2. Copy pre-generated custom launcher icons into all mipmap densities
if (fs.existsSync(iconSrcRoot) && fs.existsSync(resDestRoot)) {
  for (const density of fs.readdirSync(iconSrcRoot)) {
    const srcDensityDir = path.join(iconSrcRoot, density);
    const destDensityDir = path.join(resDestRoot, density);
    if (!fs.statSync(srcDensityDir).isDirectory()) continue;
    fs.mkdirSync(destDensityDir, { recursive: true });
    for (const file of fs.readdirSync(srcDensityDir)) {
      fs.copyFileSync(path.join(srcDensityDir, file), path.join(destDensityDir, file));
    }
  }
  // Remove adaptive icon XMLs if present so custom mipmap PNGs render cleanly across all Android versions
  const anydpi = path.join(resDestRoot, "mipmap-anydpi-v26");
  if (fs.existsSync(anydpi)) {
    fs.rmSync(anydpi, { recursive: true, force: true });
  }
  console.log("Applied custom Nexora POS Android launcher icons.");
}
