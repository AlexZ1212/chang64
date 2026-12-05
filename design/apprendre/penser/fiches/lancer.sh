#!/bin/bash
# Lance fiche.js pour chaque ligne de liste.txt, 5 a la fois.
cd "$(dirname "$0")/.."
while IFS='|' read -r ref fen a b; do
  while [ $(jobs -r | wc -l) -ge 5 ]; do sleep 2; done
  args=(); [ -n "$a" ] && args+=("$a"); [ -n "$b" ] && args+=("$b")
  node fiche.js "$fen" "${args[@]}" > "fiches/$ref.txt" 2>&1 &
done < fiches/liste.txt
wait; echo fini
