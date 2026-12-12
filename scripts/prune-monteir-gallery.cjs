const fs = require("node:fs");
const path = require("node:path");
const dir = process.argv[2];
if (!dir) throw Error("Pass the gallery directory");
const file = path.join(dir, "catalog.json");
const catalogue = JSON.parse(fs.readFileSync(file, "utf8"));
const removals = new Map([
 // Imported help screens, promotions and visibly branded clips are not gallery templates.
 ["matrix/438-1", [".webp"]],
 ...["405-1","398-1","376-1","362-1","362-2","362-3","362-4","361-1","327-1","162-2","140-2"]
  .map(id => ["matrix/"+id, [".webp"]]),
 ["goddess/3146-1", [".webp"]],
 ...["409-1","414-1"].map(id => ["matrix/"+id, [".mp4", "-poster.webp"]]),
 ["goddess/3199-1", [".mp4", "-poster.webp"]],
]);
const filtered = catalogue.filter(({source, id}) => !removals.has(source + "/" + id));
for (const [stem, suffixes] of removals) {
 for (const suffix of suffixes) fs.rmSync(path.join(dir, stem + suffix), {force:true});
}
fs.writeFileSync(file, JSON.stringify(filtered) + "\n");
console.log("Gallery items:", filtered.length);
