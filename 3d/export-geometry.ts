import { writeFileSync } from "node:fs";
import { buildGeometryExport } from "../lib/domain/product-geometry.ts";

writeFileSync(
  new URL("./geometry.json", import.meta.url),
  `${JSON.stringify(buildGeometryExport(), null, 2)}\n`
);
