/**
 * data/schema/design.schema.json is documentation for editors; the build's
 * validator is the source of truth. This keeps the two from drifting.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { SOURCE_FOLDERS, SOURCE_FORMATS } from "../lib/artwork.js";
import { ALLOWED_LICENSES, ARTWORK_TYPES, DIFFICULTY_LEVELS, GRID_TYPES, MOTIFS, PALETTES, REGIONS, SHAPES } from "../constants/designs.js";
import { DESIGN_FIELDS } from "../lib/validate-data.js";

const schema = JSON.parse(readFileSync(new URL("../data/schema/design.schema.json", import.meta.url), "utf8"));
const design = schema.$defs.design.properties;
const ids = (list) => list.map((item) => item.id);
const same = (a, b, what) => assert.deepEqual([...a].sort(), [...b].sort(), what);

describe("design JSON schema", () => {
  it("lists exactly the fields the validator accepts", () => same(Object.keys(design), DESIGN_FIELDS, "fields"));
  it("uses the same vocabularies as constants/designs.js", () => {
    same(design.difficulty.enum, ids(DIFFICULTY_LEVELS), "difficulty");
    same(design.palette.enum, PALETTES, "palette");
    same(design.grid.oneOf[1].properties.type.enum, GRID_TYPES, "grid.type");
    same(design.motifs.items.enum, ids(MOTIFS), "motifs");
    same(design.regions.items.enum, ids(REGIONS), "regions");
    same(design.shape.enum, ids(SHAPES), "shape");
    same(design.credit.properties.license.enum, ALLOWED_LICENSES, "license");
  });
  it("allows the same source formats and folders as lib/artwork.js", () => {
    const pattern = schema.$defs.design.properties.source.properties.file.pattern;
    const formats = /\(([a-z|]+)\)\$/.exec(pattern)[1].split("|");
    same(formats, SOURCE_FORMATS, "formats");
    same(/^\^\(([a-z|]+)\)/.exec(pattern)[1].split("|"), SOURCE_FOLDERS, "folders");
    same(schema.$defs.design.properties.artworkType.enum, ARTWORK_TYPES.map((type) => type.id), "artwork types");
  });
});
