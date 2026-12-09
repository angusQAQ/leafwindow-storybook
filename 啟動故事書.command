#!/bin/zsh
cd "${0:A:h}"
open 'http://localhost:4173'
python3 -m http.server 4173 --bind 0.0.0.0
