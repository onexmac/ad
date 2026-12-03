#!/bin/bash
# Vercel's "Ignored Build Step" (vercel.json, ignoreCommand), run before each
# build: exit 0 skips the build, exit 1 builds.
#
# A commit that only touches data/noticss is a Noticss edition, which the
# workflow has already sent to the store (Upstash), so it is live without a
# build (Noticss 1.2.8). The editions in git are the archive. When the store
# did not take an edition, the workflow writes [deploy] in the commit message,
# and it builds as before. Anything else builds; so does any doubt (no parent
# commit in the clone, a git error).

if git log -1 --pretty=%B | grep -qF "[deploy]"; then exit 1; fi
git rev-parse -q --verify HEAD^ >/dev/null || exit 1
changed=$(git diff --name-only HEAD^ HEAD) || exit 1
[ -n "$changed" ] || exit 1
if echo "$changed" | grep -qv '^data/noticss/'; then exit 1; fi
echo "Only Noticss editions changed: they are live from the store; no build."
exit 0
