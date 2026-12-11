"""Small compatibility wrapper for the SQL used by server.py."""

import re


class PostgresConnection:
    def __init__(self, dsn):
        import psycopg
        from psycopg.rows import dict_row

        self._conn = psycopg.connect(dsn, autocommit=True, row_factory=dict_row,
                                     connect_timeout=10)

    def execute(self, sql, params=()):
        statement = sql.strip()
        if statement.upper() == "BEGIN IMMEDIATE":
            statement = "BEGIN"
        elif statement.upper().startswith("INSERT OR IGNORE INTO"):
            statement = re.sub(r"^INSERT OR IGNORE INTO", "INSERT INTO", statement,
                               count=1, flags=re.IGNORECASE)
            statement = statement.rstrip(";") + " ON CONFLICT DO NOTHING"
        return self._conn.execute(statement.replace("?", "%s"), params)

    def executescript(self, script):
        for statement in script.split(";"):
            if statement.strip():
                self.execute(statement)

    def commit(self):
        self._conn.execute("COMMIT")

    def rollback(self):
        self._conn.execute("ROLLBACK")

    def close(self):
        self._conn.close()
