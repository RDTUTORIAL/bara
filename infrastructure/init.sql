-- The entrypoint uses postgres only to bootstrap the local volume.
\getenv local_password POSTGRES_PASSWORD
CREATE ROLE bara LOGIN PASSWORD :'local_password';
ALTER ROLE postgres PASSWORD NULL;
GRANT USAGE, CREATE ON SCHEMA public TO bara;
