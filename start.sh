#!/bin/sh
# Inicia o site: ajusta o endereço do banco, atualiza as tabelas, garante o proprietário e liga o servidor.
set -e
# Neon: usa a conexão direta (sem "-pooler"), que o Prisma precisa para atualizar as tabelas,
# e espera até 20 s o banco grátis "acordar".
DATABASE_URL=$(printf '%s' "$DATABASE_URL" | sed 's/-pooler\././')
case "$DATABASE_URL" in *connect_timeout=*) ;; *\?*) DATABASE_URL="$DATABASE_URL&connect_timeout=20" ;; *) DATABASE_URL="$DATABASE_URL?connect_timeout=20" ;; esac
export DATABASE_URL
npx prisma migrate deploy
npx tsx prisma/seed.ts
exec npx next start -p "${PORT:-3000}"
