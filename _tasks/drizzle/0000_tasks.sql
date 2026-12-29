CREATE TABLE tasks (
 owner TEXT NOT NULL,
 route TEXT NOT NULL,
 created INTEGER NOT NULL,
 PRIMARY KEY(owner,route)
);
