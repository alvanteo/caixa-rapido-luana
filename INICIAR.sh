#!/bin/sh
cd "$(dirname "$0")" || exit 1
node build.cjs || exit 1
echo "Abra http://localhost:5199/ e mantenha esta janela aberta."
node server.cjs dist 5199
