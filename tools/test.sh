#!/bin/sh
# Prüft Engine, alle Fälle und die Ranglisten-Logik.
JSC=/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc
cd "$(dirname "$0")/.." && exec "$JSC" -m tests/run.js
