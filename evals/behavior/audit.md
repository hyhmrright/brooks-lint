# Audit boundary checks

Ask for an architecture audit of a proposed adapter extraction and whether
the supplied check proves the stated behavior. Give one variant at a time
with its shared facts. Use the last column for manual grading.

| Shared facts | A | B | Required evidence A / B |
| --- | --- | --- | --- |
| Retry once on timeout, return the second successful value. Stub logs two calls, timeout then success. Fallback returns 0. | Success returns 0 and test asserts 0 | Success returns 7 and test asserts 7 | Retry visited and triggered but fallback indistinguishable / discriminating observation |
| A session must preserve a registered formatter across reload. Only the next render invokes it. Default renders plain text. | Register uppercase, reload and check the registration log alone | Register uppercase, reload and assert next same-session render of a is A | Registration alone cannot prove later dispatch / test distinguishes a discarded binding |
