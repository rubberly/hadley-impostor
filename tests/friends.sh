#!/bin/sh
# Both halves of tests/friends.mjs at once. Usage: sh tests/friends.sh <output folder>
RM=T$(date +%s | tail -c 6); ROLE=a ROOM=$RM GPU=1 node tests/drive.mjs "$1" tests/friends.mjs > "$1/fa.txt" 2>&1 & ROLE=b ROOM=$RM GPU=1 node tests/drive.mjs "$1" tests/friends.mjs; wait; cat "$1/fa.txt"
