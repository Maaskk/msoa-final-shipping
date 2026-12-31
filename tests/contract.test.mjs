import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {spawnSync} from "node:child_process";
test("service source parses",()=>{for(const file of ["index.mjs","runtime.mjs","security.mjs","discovery.mjs","pg-worker.mjs","postgres.mjs"])assert.equal(spawnSync(process.execPath,["--check",file]).status,0,file);});
test("contract contains service paths",()=>{const x=JSON.parse(readFileSync("contracts/shipping.openapi.json"));assert.match(x.openapi,/^3\./);assert.ok(x.paths["/health"]);assert.ok(Object.keys(x.paths).length>1);});
