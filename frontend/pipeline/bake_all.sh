#!/usr/bin/env bash
# usage: bake_all.sh <python> <work dir> draft|final [sun samples]   Work dir holds one layout. Runs one bake at a time and skips finished maps; BAKE_THREADS limits the cores used.
PY="$1"; W="$2"; D="$(dirname "$0")"
if [ "$3" = final ]; then SKY="2048 48"; SUN="1024 ${4:-72}"; LAMP="1024 160"; else SKY="1024 16"; SUN="512 24"; LAMP="512 48"; fi
mkdir -p "$W/lm"; b(){ [ -s "$W/lm/$1.npy" ] && return; "$PY" "$D/bake.py" "$W/ready.blend" "$W/lm/$1.npy" $1 $2 2>&1 | grep -E "bake|Error|Traceback"; }
b sky "$SKY"; b lamps "$LAMP"; for t in 6.4 8 9.5 11 12.5 14 15.5 17 18.6; do b $t "$SUN"; done; echo BAKES DONE
