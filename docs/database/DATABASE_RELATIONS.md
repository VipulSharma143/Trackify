# Database Relations

**No collections exist yet, therefore no relationships exist.**

## Rules for future relations
- Decide on purpose, per relationship, between embedding (data is read together and bounded in size) and referencing by `<referenced>Id` (data is shared, large or changes independently).
- MongoDB does not enforce references: the service layer owns consistency and decides what happens to dependents on delete (default: refuse to delete a parent that still has children).
- Index every referencing field.
- Document each relationship here: parent, child, embed or reference, cardinality, delete behavior, index.
- Avoid many-to-many without an explicit link collection.

## Relationship table (empty)
| Parent | Child | Embed / reference | Cardinality | On delete |
|---|---|---|---|---|
| — | — | — | — | — |
