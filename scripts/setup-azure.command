#!/bin/zsh
set -e
cd "${0:A:h}/.."
read 'AZURE_SPEECH_REGION?Azure Speech 區域（例如 eastasia）：'
read -s 'AZURE_SPEECH_KEY?Azure Speech 金鑰（輸入時不顯示）：'
echo
export AZURE_SPEECH_REGION AZURE_SPEECH_KEY
python3 scripts/synthesize.py
unset AZURE_SPEECH_KEY
read 'done?按 Enter 結束。'
