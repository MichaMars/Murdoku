#!/bin/sh
# Erzeugt die Fälle neu (js/puzzles.js). Braucht nur macOS – JavaScriptCore ist an Bord.
JSC=/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc
cd "$(dirname "$0")/.." && exec "$JSC" -m tools/generate.js
