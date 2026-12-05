#!/bin/sh
# File d'attente du compositeur : 3 lecons a la fois au plus (regle des 3 fils).
run() { for L in "$@"; do node compose.js $L 11 7 2>> compo-$L.err; done; }
run 29.1 29.3 29.4 30.2 &
run 29.5 30.3 30.4 30.5 &
run 31.4 31.1 31.2 31.3 31.5 &
wait; echo FILE FINIE
