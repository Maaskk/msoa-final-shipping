// Run with DATABASE_URL and MIGRATE_SQLITE set to a final document-layout database.
import {database} from "../runtime.mjs";
if(!process.env.DATABASE_URL||!process.env.MIGRATE_SQLITE)throw Error("Set DATABASE_URL and MIGRATE_SQLITE");
const db=database("shipping");
console.log("Migration completed; documents:",db.prepare("SELECT COUNT(*) AS n FROM documents").get().n);
process.exit(0);
