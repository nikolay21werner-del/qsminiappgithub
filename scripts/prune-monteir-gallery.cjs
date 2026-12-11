const fs = require("node:fs");
const path = require("node:path");
const dir = process.argv[2];
if (!dir) throw Error("Pass the gallery directory");
const file = path.join(dir, "catalog.json");
const catalogue = JSON.parse(fs.readFileSync(file, "utf8"));
const removals = new Map([
 ["matrix/438-1", [".webp"]],
 ["goddess/3199-1", [".mp4", "-poster.webp"]],
]);
const filtered = catalogue.filter(({source, id}) => !removals.has(source + "/" + id));
for (const [stem, suffixes] of removals) {
 for (const suffix of suffixes) fs.rmSync(path.join(dir, stem + suffix), {force:true});
}
fs.writeFileSync(file, JSON.stringify(filtered) + "\n");
console.log("Gallery items:", filtered.length);
