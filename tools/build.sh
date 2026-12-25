#!/bin/bash
# Everything the site needs, in order: tables and pages, guides, then the front page again with the list of guides.
cd "$(dirname "$0")/.." && node tools/build-site.js && node tools/build-guides.js && node tools/build-site.js
