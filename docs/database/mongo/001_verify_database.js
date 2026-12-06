// 001_verify_database.js
// Read-only checks. NOT VERIFIED against a live server (no MongoDB available when written).
// MongoDB creates the database and collections on first write, so there is no create step.
// Run: mongosh "mongodb://localhost:27017/trackify_dev" --file docs/database/mongo/001_verify_database.js
// No credentials here. Never drop an existing database or collection.

print(`database: ${db.getName()}`);
print(`server version: ${db.version()}`);
print(`connectivity ok: ${db.adminCommand({ ping: 1 }).ok === 1}`);

// Collections in the current database (expected: none yet)
print('collections:');
db.getCollectionNames().forEach((name) => print(`  ${name}`));
