-- Babychain on Redis: the hot path's reference shape. Not deployed from this repository.
--
-- Keys (one Babychain per Redis database; in a cluster, wrap the chain's name in a hash tag so all its keys share
-- a slot, e.g. "bc:{adelante}:head:order/0142"):
--   bc:head:<stream>   "<seq>:<fingerprint hex>"   the stream's last event
--   bc:open            list of packed events        the open block, in append order
--   bc:idem:<key>      "<draft hash>:<fingerprint>" idempotency keys, 24-hour TTL
--   bc:print           2048 bytes                   the running state print (LtHash lanes)
--   bc:block           "<height>:<fingerprint hex>" the last sealed block
--
-- APPEND: called by the service after it has checked the Entra session, the device signature over the
-- fingerprint and the event's encoding. The fingerprint already commits to seq and prev, so the script only has
-- to check that the stream's head is still where the writer saw it.
--
--   KEYS[1] bc:head:<stream>   KEYS[2] bc:open   KEYS[3] bc:idem:<key> (or a dummy key when there is none)
--   ARGV[1] expected seq       ARGV[2] prev fingerprint hex (empty for seq 0)
--   ARGV[3] fingerprint hex    ARGV[4] the packed event   ARGV[5] draft hash ("" when no idempotency key)
--
-- Returns the seq on success, the original fingerprint for a repeated idempotency key, or an error:
--   "CONFLICT <head seq>"  someone appended first: re-read and retry
--   "IDEMPOTENCY"          the key was used for a different draft

if ARGV[5] ~= "" then
  local seen = redis.call("GET", KEYS[3])
  if seen then
    local hash, fp = string.match(seen, "^([^:]+):(.+)$")
    if hash == ARGV[5] then return fp end
    return redis.error_reply("IDEMPOTENCY")
  end
end

local head = redis.call("GET", KEYS[1])
local seq, prev = -1, ""
if head then
  local s, f = string.match(head, "^(%d+):(%x+)$")
  seq, prev = tonumber(s), f
end
local expected = tonumber(ARGV[1])
if expected ~= seq + 1 or ARGV[2] ~= prev then
  return redis.error_reply("CONFLICT " .. tostring(seq))
end

redis.call("SET", KEYS[1], ARGV[1] .. ":" .. ARGV[3])
redis.call("RPUSH", KEYS[2], ARGV[4])
if ARGV[5] ~= "" then
  redis.call("SET", KEYS[3], ARGV[5] .. ":" .. ARGV[3], "EX", 86400)
end
return expected

-- SEAL (the sealer, every ~100 ms), outside this script:
--   1. MULTI; LRANGE bc:open 0 -1; DEL bc:open; EXEC                  take the open block atomically
--   2. build the Merkle root, apply the moves, ask the HSM to sign the header's fingerprint
--   3. write the block to Postgres in one transaction (postgres.sql)
--   4. SET bc:block; update balances and bc:print; resolve the block's receipts
-- If the sealer dies between 1 and 3, those events were never confirmed to anyone: their writers time out and
-- retry with the same idempotency key. On restart, before taking any append, the sealer rebuilds every bc:head and
-- bc:print from Postgres and deletes every bc:idem key whose fingerprint isn't there, so the retries append again
-- instead of being told their lost event already exists.
